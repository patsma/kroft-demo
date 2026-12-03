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
