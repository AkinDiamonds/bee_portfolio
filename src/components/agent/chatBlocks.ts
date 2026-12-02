import type { ProjectDoc } from "@/lib/types";
import { getYouTubeVideoId } from "@/lib/youtube";

export interface ChatProject {
  slug: string;
  title: string;
  summary: string;
  links: string[];
  demo?: { kind: "youtube"; videoId: string } | { kind: "upload"; url: string };
}

export type ChatBlock =
  | { kind: "project"; project: ChatProject; demoUnavailable: boolean }
  | { kind: "demo"; project: ChatProject; demo: NonNullable<ChatProject["demo"]> };

export function getChatProjects(projects: ProjectDoc[]): ChatProject[] {
  return projects.filter((project) => project.visibility).map((project) => {
    const youtubeId = getYouTubeVideoId(project.youtubeDemoUrl ?? "")
      ?? (project.demoType === "video" ? getYouTubeVideoId(project.demoUrl ?? "") : null);
    const uploadedVideo = project.demoType === "video" ? secureUrl(project.demoUrl ?? "") : null;

    return {
      slug: project.slug,
      title: project.title,
      summary: project.summary,
      links: [project.liveUrl, project.docsUrl, project.workplace ? undefined : project.githubUrl]
        .filter((link): link is string => Boolean(link)),
      demo: youtubeId ? { kind: "youtube", videoId: youtubeId }
        : uploadedVideo ? { kind: "upload", url: uploadedVideo.href }
        : undefined,
    };
  });
}

export function caseStudyPath(slug: string): string {
  return `/projects/${encodeURIComponent(slug)}`;
}

const DEMO = /\b(?:demos?|demonstrations?|walkthroughs?|videos?|recordings?)\b/i;
const FOLLOW_UP = /\b(?:it|its|that|this|those|them|their|same)\b/i;
const WATCH_REQUEST = /^(?:(?:can|could|would|will|may|do) (?:i|we|you) )?(?:show|see|watch|play|open|send|share|have|want|looking for|where)\b/i;
const SHORT_DEMO = /^(?:(?:(?:can|could|would|will|may|do) (?:i|we|you) )?(?:show|see|watch|play|open|send|share|have) (?:me )?)?(?:(?:a|the|any) )?(?:demos?|demonstrations?|walkthroughs?|videos?|demo videos?|recordings?)(?: please)?$/i;
const PROJECT = /\bprojects?\b|\b(?:portfolio work|case stud(?:y|ies)|what (?:has|have|did) .{0,40}\b(?:built|build|shipped|made|make|worked on))\b/i;
const EXPLORE = /^(?:please\s+)?(?:(?:can|could|would|will) you\s+)?(?:show|tell|list|describe|explain|compare|explore|open|what|how|which)\b/i;
const LINKS = /https?:\/\/[^\s<>()[\]"']+|(?<![\w/])\/projects\/[\w%-]+/gi;

function secureUrl(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

function normalize(value: string): string {
  return value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

function urlKey(value: string): string | null {
  const url = secureUrl(value);
  if (!url) return null;
  return `${url.origin}${url.pathname.replace(/\/$/, "")}${url.search}`;
}

function matchingProjects(text: string, projects: ChatProject[]): ChatProject[] {
  const links = Array.from(text.matchAll(LINKS), (match) => match[0].replace(/[.,!?;:]+$/, ""));
  const words = ` ${normalize(text.replace(LINKS, " "))} `;
  return projects.filter((project) => {
    const path = caseStudyPath(project.slug);
    if (links.some((link) => {
      if (link === path) return true;
      const url = secureUrl(link);
      if (url && ["simeonakin.me", "www.simeonakin.me"].includes(url.hostname)
        && url.pathname.replace(/\/$/, "") === path) return true;
      const key = urlKey(link);
      return key !== null && project.links.some((knownLink) => urlKey(knownLink) === key);
    })) return true;

    return [project.title, project.slug].some((name) => {
      const phrase = normalize(name);
      return phrase && words.includes(` ${phrase} `);
    });
  });
}

export function resolveChatBlocks(
  question: string,
  reply: string,
  projects: ChatProject[],
  previousSlugs: readonly string[],
): { blocks: ChatBlock[]; projectSlugs: string[] } {
  const explicitlyNamed = matchingProjects(question, projects);
  const request = normalize(question);
  const briefDemo = SHORT_DEMO.test(request);
  const wantsDemo = DEMO.test(question) && (briefDemo || WATCH_REQUEST.test(request) || explicitlyNamed.length > 0);
  const explore = PROJECT.test(request.replace(/\b(?:my|our) projects?\b/g, ""))
    || explicitlyNamed.length > 0 && EXPLORE.test(question.trim());
  if (!reply.trim() || !wantsDemo && !explore) return { blocks: [], projectSlugs: [] };

  const previous = projects.filter((project) => previousSlugs.includes(project.slug));
  // A pronoun or a short request can carry context. A new named request cannot.
  const followUp = wantsDemo && (FOLLOW_UP.test(question) || briefDemo);
  const matched = explicitlyNamed.length ? explicitlyNamed
    : followUp && previous.length ? previous
    : matchingProjects(reply, projects);

  const wantsSingleDemo = wantsDemo && matched.length === 1;
  const blocks: ChatBlock[] = matched.slice(0, 3).map((project) => ({
    kind: "project", project, demoUnavailable: wantsSingleDemo && !project.demo,
  }));
  const project = matched[0];
  if (wantsSingleDemo && project.demo) blocks.push({ kind: "demo", project, demo: project.demo });
  return { blocks, projectSlugs: matched.map(({ slug }) => slug) };
}
