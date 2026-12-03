import { expect, test } from "@playwright/test";
import { open3D } from "./helpers.js";

test("on a phone the crane, the jib and the wordmark all fit the screen", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone only");
  await open3D(page);
  const mark = await page.locator(".wordmark").boundingBox();
  expect(mark.x).toBeGreaterThanOrEqual(0);
  expect(mark.x + mark.width).toBeLessThanOrEqual(390);
  // The mast's centre line and the jib's underside, projected by the same fit the scene uses.
  const fit = await page.evaluate(() => window.__kroft.landmarks());
  expect(fit.mast.x).toBeGreaterThan(6);
  expect(fit.jib.y).toBeGreaterThan(60);
});

test("the address bar hiding does not resize the canvas", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone only");
  await open3D(page);
  const before = await page.evaluate(() => [document.getElementById("scene").width, document.getElementById("scene").height]);
  await page.setViewportSize({ width: 390, height: 780 });
  await page.waitForTimeout(400);
  const after = await page.evaluate(() => [document.getElementById("scene").width, document.getElementById("scene").height]);
  expect(after).toEqual(before);
});

const INK = "rgb(22, 24, 29)";
const PAGE = "rgb(242, 239, 232)";
const toEnd = (page) => page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

// Found on an iPhone 12 Pro Max: at the page's end the brand sat on top of the "48 h" line.
test("over the dark section the header has its own ground, so no text shows through the brand", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone only");
  await open3D(page);
  await expect(page.locator(".bar")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await toEnd(page);
  await expect(page.locator(".bar")).toHaveClass(/on-dark/);
  await expect(page.locator(".bar")).toHaveCSS("background-color", INK);
});

// Safari 26 and later paints the band under its toolbar, past the page's end, in the page's
// colour: cream under the dark footer. It takes ink only from a real fixed element of 24 px.
test("at the page's end a fixed ink band lies on the footer, and nowhere else", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone only");
  await open3D(page);
  const band = page.locator("body > .foot-band");
  await expect(band).toHaveCSS("position", "fixed");
  await expect(band).toHaveCSS("visibility", "hidden");
  await toEnd(page);
  await expect(band).toHaveCSS("visibility", "visible");
  await expect(band).toHaveCSS("background-color", INK);
  const box = await band.boundingBox();
  expect(box.height).toBe(24);
  expect(Math.round(box.y + box.height)).toBe(page.viewportSize().height);
  // It only ever covers the footer's own bottom padding, never a line of text.
  const lastLine = await page.locator(".foot .numbers").boundingBox();
  expect(lastLine.y + lastLine.height).toBeLessThanOrEqual(box.y);
});

// A finger again: with the body ink the pull was still cream. What the pull uncovers is the
// fixed canvas, which paints the page colour. An ink sheet lies over it while the footer shows.
test("an ink sheet covers the canvas while the footer is on screen, and only then", async ({ page }) => {
  await open3D(page);
  const sheet = () => page.evaluate(() => {
    const s = getComputedStyle(document.body, "::after");
    return { visibility: s.visibility, position: s.position, color: s.backgroundColor, height: parseFloat(s.height) };
  });
  expect((await sheet()).visibility).toBe("hidden");
  await toEnd(page);
  await expect.poll(async () => (await sheet()).visibility).toBe("visible");
  const shown = await sheet();
  expect(shown).toMatchObject({ position: "fixed", color: INK });
  expect(shown.height).toBeGreaterThanOrEqual(page.viewportSize().height);
  // Under the page, over the canvas: the footer is still what a tap at the foot hits.
  const top = await page.evaluate(() => document.elementFromPoint(innerWidth / 2, innerHeight - 40)?.closest(".foot, .foot-band") !== null);
  expect(top).toBe(true);
});

// Found by a finger on an iPhone 12 Pro Max: a pull past the page's end showed cream under the
// dark footer. That surface is the body's colour, and the fixed band does not reach it.
test("the body is ink while the footer is on screen, and clear everywhere else", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "phone", "phone only");
  await open3D(page);
  const body = page.locator("body");
  // The ground is the body's and html has none, or the body's colour never reaches the pull.
  await expect(page.locator("html")).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await expect(body).toHaveCSS("background-color", PAGE);
  await toEnd(page);
  await expect(body).toHaveCSS("background-color", INK);
  // One screen above the footer the page has its own ground again.
  await page.evaluate(() => window.scrollBy(0, -(document.querySelector(".foot").offsetHeight + window.innerHeight)));
  await expect(body).toHaveCSS("background-color", PAGE);
});
