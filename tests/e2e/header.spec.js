import { expect, test } from "@playwright/test";
import { open3D, scrollToProgress } from "./helpers.js";

const top = (page, selector) => page.evaluate((s) => Math.round(document.querySelector(s).getBoundingClientRect().top), selector);
const settle = (page) => page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

// Found on an iPhone 12 Pro Max: once the track ended the stage scrolled away, and its headline
// went up through the clear header, between the brand and the button.
test("past the track's end the headline stays put and the dark section rises over it", async ({ page }) => {
  await open3D(page);
  await scrollToProgress(page, 1);
  const end = await page.evaluate(() => window.scrollY);
  const rest = await top(page, ".arrival h2");
  const screen = await page.evaluate(() => document.querySelector(".stage").offsetHeight);
  for (let past = 40; past < screen; past += 80) {
    await page.evaluate((y) => window.scrollTo(0, y), end + past);
    await settle(page);
    expect(await top(page, ".arrival h2"), `${past}px past the track's end`).toBe(rest);
    expect(await top(page, ".pitch")).toBe(screen - past);
  }
});

test("at the page's end the dark section covers the whole stage", async ({ page }) => {
  await open3D(page);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await settle(page);
  expect(await top(page, ".pitch")).toBeLessThanOrEqual(0);
  await expect(page.locator(".bar")).toHaveClass(/on-dark/);
});
