import { expect, test } from "@playwright/test";

const publicOrigin = "https://simeonakin.me";

test("public pages advertise their own canonical URLs and the AI-readable index", async ({ page }) => {
  for (const path of ["/", "/about", "/blog"]) {
    const response = await page.goto(path);
    expect(response?.ok()).toBe(true);
    const canonical = new URL(path, publicOrigin).href;
    const canonicalHref = await page.locator('link[rel="canonical"]').getAttribute("href");
    const shareUrl = await page.locator('meta[property="og:url"]').getAttribute("content");
    expect(new URL(canonicalHref ?? "").href).toBe(canonical);
    expect(new URL(shareUrl ?? "").href).toBe(canonical);
    await expect(page.locator('link[rel="alternate"][type="text/markdown"]')).toHaveAttribute("href", `${publicOrigin}/llms.txt`);
    await expect(page.locator('meta[name="robots"]')).not.toHaveAttribute("content", /noindex/);
  }

  await page.goto("/");
  await page.getByRole("link", { name: "About Simeon", exact: true }).click();
  const heading = page.getByRole("heading", { name: /Simeon Akinrinola.*Software Engineer/ });
  await expect(heading).toBeVisible();
  expect((await heading.boundingBox())?.width ?? 0).toBeGreaterThan(20);
});

test("crawler files point to the production domain without advertising administrative pages", async ({ request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain(`Sitemap: ${publicOrigin}/sitemap.xml`);
  expect(robots).toContain("User-Agent: OAI-SearchBot");
  expect(robots).toContain("User-Agent: Claude-SearchBot");
  expect(robots).toContain("Disallow: /admin");

  const sitemap = await (await request.get("/sitemap.xml")).text();
  const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]));
  expect(urls.map((url) => url.pathname)).toEqual(expect.arrayContaining(["/", "/about", "/blog"]));
  expect(urls.every((url) => url.origin === publicOrigin && !url.pathname.startsWith("/admin"))).toBe(true);

  const llms = await (await request.get("/llms.txt")).text();
  expect(llms).toContain(`${publicOrigin}/about`);
  expect(llms).toContain(`${publicOrigin}/blog`);
  expect(llms).not.toContain("simeonakinrinola.com");
});
