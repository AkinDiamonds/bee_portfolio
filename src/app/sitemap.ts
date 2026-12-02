import type { MetadataRoute } from "next";
import { getProjects, getBlogPosts } from "@/lib/firestore";
import { siteUrl } from "@/lib/site-metadata";

export const revalidate = 3600;

function lastModified(value?: string): Date | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [projects, posts] = await Promise.all([
    getProjects(true),
    getBlogPosts(undefined, true),
  ]);

  return [
    ...["/", "/about", "/blog"].map((path) => ({ url: siteUrl(path) })),
    ...projects.map((project) => ({
      url: siteUrl("/projects/" + encodeURIComponent(project.slug)),
      lastModified: lastModified(project.updatedAt),
    })),
    ...posts.map((post) => ({
      url: siteUrl("/blog/" + encodeURIComponent(post.slug)),
      lastModified: lastModified(post.updatedAt) ?? lastModified(post.publishedAt),
    })),
  ];
}
