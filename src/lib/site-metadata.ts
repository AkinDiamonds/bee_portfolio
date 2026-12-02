import type { Metadata } from "next";

export const SITE_URL = "https://simeonakin.me";
export const SITE_NAME = "Simeon Akinrinola Portfolio";
export const PERSON_ID = `${SITE_URL}/#person`;
export const PROFILE_TITLE = "Simeon Akinrinola — Software Engineer & AI Architect";
export const PROFILE_DESCRIPTION = "Simeon Akinrinola is a software engineer and full-stack developer working across frontend, backend, and AI engineering. Explore project case studies and technical writing.";

export function siteUrl(path = "/"): string {
  return new URL(path, SITE_URL).href;
}

export function publicPageMetadata(
  path: string,
  title: NonNullable<Metadata["title"]>,
  description: string,
  type: "website" | "article" = "website",
): Metadata {
  const url = siteUrl(path);
  const shareTitle = typeof title === "string" ? `${title} | Simeon Akinrinola` : PROFILE_TITLE;
  return {
    title,
    description,
    alternates: { canonical: url, types: { "text/markdown": siteUrl("/llms.txt") } },
    openGraph: { type, url, title: shareTitle, description, siteName: SITE_NAME, locale: "en_US" },
    twitter: { card: "summary", title: shareTitle, description },
  };
}

export function serializeJsonLd(data: object): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
