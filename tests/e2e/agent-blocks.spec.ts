import { test, expect } from "@playwright/test";
import { getChatProjects, resolveChatBlocks } from "../../src/components/agent/chatBlocks";
import type { ProjectDoc } from "../../src/lib/types";
import { getYouTubeVideoId } from "../../src/lib/youtube";

const videoId = "aB3_eFg-1Jk";
const upload = "https://media.example.com/harbor.mp4";

function project(slug: string, title: string, overrides: Partial<ProjectDoc> = {}): ProjectDoc {
  return {
    slug, title, summary: `${title} summary`, description: "", tags: [], type: "", metrics: [],
    workplace: false, visibility: true, order: 0, ...overrides,
  };
}

const catalog = getChatProjects([
  project("city-atlas", "City Atlas", {
    youtubeDemoUrl: `https://youtu.be/${videoId}`, demoType: "video", demoUrl: upload,
  }),
  project("harbor", "Harbor", { youtubeDemoUrl: "https://example.com/video", demoType: "video", demoUrl: upload }),
  project("north-star", "North Star", { githubUrl: "https://github.com/example/nstar", demoType: "image", demoUrl: upload }),
  project("orchard", "Orchard"),
  project("private-alpha", "Private Alpha", { visibility: false }),
]);

test("builds compact project cards from published titles and known links for project questions", () => {
  const reply = "[City](https://simeonakin.me/projects/city-atlas), Harbor, https://github.com/example/nstar and Orchard. Private Alpha was also mentioned.";
  const result = resolveChatBlocks("Which projects has Simeon built?", reply, catalog, []);
  expect(result.blocks.map(({ kind, project }) => [kind, project.slug])).toEqual([
    ["project", "city-atlas"], ["project", "harbor"], ["project", "north-star"],
  ]);
  expect(result.projectSlugs).toEqual(["city-atlas", "harbor", "north-star", "orchard"]);
});

test("keeps incidental or unverified project mentions in text", () => {
  for (const [question, reply] of [
    ["How can I reach Simeon?", "You can ask him about City Atlas."],
    ["Why should I hire Simeon for my project?", "He has worked on City Atlas."],
    ["How can I edit video?", "For inspiration, see City Atlas."],
    ["Show me the Private Alpha demo", "Private Alpha is private."],
    ["Which projects?", "https://unrelated.example/projects/city-atlas"],
  ]) {
    expect(resolveChatBlocks(question, reply, catalog, ["harbor"]).blocks).toEqual([]);
  }
});

test("uses a verified YouTube demo first and falls back to the uploaded video", () => {
  const youtube = resolveChatBlocks("Show me the City Atlas demo", "Here is the demo.", catalog, []);
  expect(youtube.blocks).toMatchObject([{ kind: "project" }, { kind: "demo", demo: { kind: "youtube", videoId } }]);

  const uploaded = resolveChatBlocks("Can I see the demo?", "Here it is.", catalog, ["harbor"]);
  expect(uploaded.blocks).toMatchObject([{ kind: "project" }, { kind: "demo", demo: { kind: "upload", url: upload } }]);

  const missing = resolveChatBlocks("Show North Star's demo", "Here is the project.", catalog, []);
  expect(missing.blocks).toMatchObject([{ kind: "project", demoUnavailable: true }]);
});

test("does not pick a video for an ambiguous follow-up or an explicitly different project", () => {
  const ambiguous = resolveChatBlocks("Can I see the demo?", "Here's City Atlas.", catalog, ["city-atlas", "harbor"]);
  expect(ambiguous.blocks.map(({ kind }) => kind)).toEqual(["project", "project"]);
  const unknown = resolveChatBlocks("Can I see the demo of a different app?", "I don't have it.", catalog, ["harbor"]);
  expect(unknown.blocks).toEqual([]);
  expect(resolveChatBlocks("Show the Harbor demo", "", catalog, []).blocks).toEqual([]);
});

test("accepts supported YouTube URL shapes and rejects other hosts and invalid IDs", () => {
  for (const url of [
    `https://www.youtube.com/watch?v=${videoId}&t=10`, `https://youtu.be/${videoId}?si=share`,
    `https://m.youtube.com/shorts/${videoId}`, `https://www.youtube-nocookie.com/embed/${videoId}`,
  ]) expect(getYouTubeVideoId(url)).toBe(videoId);

  for (const url of [
    `https://www.youtube.com.example.com/watch?v=${videoId}`, `https://www.youtube.com@evil.test/${videoId}`,
    `https://youtu.be/${videoId}/unrelated`, "https://youtube.com/watch?v=short", "javascript:alert(1)",
  ]) expect(getYouTubeVideoId(url)).toBeNull();
});
