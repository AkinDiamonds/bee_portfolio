import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Cat Portfolio Agent', () => {
  test('renders global cat agent with accessible trigger', async ({ page }) => {
    await page.goto('/');

    const agent = page.locator('aside[aria-label="Cat portfolio agent"]');
    await expect(agent).toBeVisible();

    const catButton = agent.locator('div[role="button"]');
    await expect(catButton).toBeVisible();
    await expect(catButton).toHaveAttribute('aria-label', /portfolio agent cat/i);
  });

  test('sends a starter prompt, shows the streamed reply, and resets on confirmation', async ({ page }) => {
    const prompt = "What is Simeon's latest project?";
    const reply = 'The latest project is Tourist AI.';
    await page.route('**/chat', async (route) => {
      await route.fulfill({
        headers: { 'content-type': 'text/event-stream', 'access-control-allow-origin': '*' },
        body: `event: token\ndata: ${JSON.stringify({ text: reply })}\n\nevent: done\ndata: {}\n\n`,
      });
    });
    await page.goto('/');

    const catButton = page.locator('aside[aria-label="Cat portfolio agent"] div[role="button"]');
    await catButton.click();

    const modal = page.getByRole('dialog', { name: 'Portfolio agent' });
    await expect(modal).toBeVisible();
    await expect(modal).toHaveAttribute('aria-modal', 'true');
    await expect(modal.getByRole('heading')).toHaveText("I have live access to Simeon's Github, ask me anything!");

    const newChat = modal.getByRole('button', { name: 'Start new conversation' });
    await expect(newChat).toBeVisible();
    const starter = modal.getByRole('button', { name: prompt, exact: true });
    const sent = page.waitForRequest((request) => request.method() === 'POST' && new URL(request.url()).pathname.endsWith('/chat'));
    await starter.click();
    expect((await sent).postDataJSON()).toEqual({ message: prompt, history: [] });
    await expect(modal.getByText(reply, { exact: true })).toBeVisible();

    const input = modal.getByRole('textbox', { name: 'Message for Simeon' });
    await input.fill('A follow-up draft');
    await newChat.click();
    await modal.getByRole('button', { name: 'Cancel', exact: true }).click();
    await expect(input).toHaveValue('A follow-up draft');
    await expect(modal.getByText(reply, { exact: true })).toBeVisible();

    await newChat.click();
    await modal.getByRole('button', { name: 'Start new', exact: true }).click();
    await expect(input).toHaveValue('');
    await expect(modal.getByText(reply, { exact: true })).toHaveCount(0);
    await expect(starter).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(modal).toHaveCount(0);
    await expect(catButton).toBeFocused();
  });

  test('keeps the global cat available when the footer is in view', async ({ page }) => {
    await page.goto('/');

    // Global agent initially attached
    const globalAgent = page.locator('aside[aria-label="Cat portfolio agent"]');
    await expect(globalAgent).toBeVisible();

    // Scroll directly to footer
    const footer = page.locator('footer');
    await footer.scrollIntoViewIfNeeded();

    await expect(globalAgent).toBeVisible();
  });

  test('renders cleanly on mobile viewport (375px) without horizontal scroll', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');

    const globalAgent = page.locator('aside[aria-label="Cat portfolio agent"]');
    await expect(globalAgent).toBeVisible();

    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  });

  test('keeps the portrait chat header anchored and composer visible at reduced height', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.goto('/');
    await page.getByRole('button', { name: /portfolio agent cat/i }).click();

    const modal = page.getByRole('dialog', { name: 'Portfolio agent' });
    const heading = modal.getByRole('heading');
    const input = modal.getByRole('textbox', { name: 'Message for Simeon' });
    await expect(modal.getByRole('button', { name: 'Close agent' })).toBeFocused();
    await expect(modal).toHaveCSS('border-top-left-radius', '20px');
    await expect(modal).toHaveCSS('border-top-right-radius', '20px');
    const headerTop = (await heading.boundingBox())?.y;

    await input.fill('A draft');
    await page.setViewportSize({ width: 375, height: 480 });
    await expect.poll(async () => (await modal.boundingBox())?.height).toBeCloseTo(480, 0);
    expect((await heading.boundingBox())?.y).toBe(headerTop);
    const composer = (await input.boundingBox())!;
    expect(composer.y + composer.height).toBeLessThanOrEqual(480);
    await expect(input).toHaveValue('A draft');
  });

  test('passes axe accessibility checks on agent and modal', async ({ page }) => {
    await page.goto('/');

    // Check with global agent visible
    let axe = await new AxeBuilder({ page }).analyze();
    expect(axe.violations).toEqual([]);

    // Open chat modal and check again
    const catButton = page.locator('aside[aria-label="Cat portfolio agent"] div[role="button"]');
    await catButton.click();
    await expect(page.locator('div[role="dialog"]')).toBeVisible();

    axe = await new AxeBuilder({ page }).include('div[role="dialog"]').analyze();
    expect(axe.violations).toEqual([]);
  });
});
