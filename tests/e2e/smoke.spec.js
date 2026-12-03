import { expect, test } from "@playwright/test";
import { gapCentre, open3D, scrollToProgress } from "./helpers.js";

const PLACED = 0.4; // the lift is over, the camera has not left yet

test("loads clean and draws the scene", async ({ page }) => {
  const errors = await open3D(page);
  const info = await page.evaluate(() => window.__kroft.info());
  expect(info.triangles).toBeGreaterThan(1000);
  expect(errors).toEqual([]);
});

test("the ring lands in the wordmark's gap", async ({ page }) => {
  await open3D(page);
  await scrollToProgress(page, PLACED);
  const [ring, gap] = [await page.evaluate(() => window.__kroft.ringScreen()), await gapCentre(page)];
  expect(Math.abs(ring.x - gap.x)).toBeLessThan(3);
  expect(Math.abs(ring.y - gap.y)).toBeLessThan(3);
});

test("the ring is still in the gap after the window changes width mid-scroll", async ({ page }) => {
  await open3D(page);
  await scrollToProgress(page, PLACED);
  const size = page.viewportSize();
  await page.setViewportSize({ width: size.width - 90, height: size.height });
  await page.waitForTimeout(400);
  const [ring, gap] = [await page.evaluate(() => window.__kroft.ringScreen()), await gapCentre(page)];
  expect(Math.abs(ring.x - gap.x)).toBeLessThan(3);
  expect(Math.abs(ring.y - gap.y)).toBeLessThan(3);
});

test("both moves play to the end without an error", async ({ page }) => {
  const errors = await open3D(page);
  for (const p of [0.2, 0.5, 0.62, 0.68, 0.75, 0.9, 1]) await scrollToProgress(page, p);
  await expect(page.locator(".arrival h2")).toBeVisible();
  await expect(page.locator(".hero")).toBeHidden();
  expect(errors).toEqual([]);
});

test("a lost WebGL context comes back and draws again", async ({ page }) => {
  const errors = await open3D(page);
  await page.evaluate(async () => {
    const gl = document.getElementById("scene").getContext("webgl2");
    const lose = gl.getExtension("WEBGL_lose_context");
    lose.loseContext();
    await new Promise((done) => setTimeout(done, 100));
    lose.restoreContext();
    await new Promise((done) => setTimeout(done, 300));
  });
  await scrollToProgress(page, 0.3);
  const info = await page.evaluate(() => window.__kroft.info());
  expect(info.triangles).toBeGreaterThan(1000);
  expect(errors.filter((text) => !/context lost|CONTEXT_LOST/i.test(text))).toEqual([]);
});

test("with reduced motion there is no WebGL, just a still of the finished hero", async ({ browser }, testInfo) => {
  const context = await browser.newContext({ ...testInfo.project.use, reducedMotion: "reduce" });
  const page = await context.newPage();
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(await page.evaluate(() => document.documentElement.classList.contains("is-3d"))).toBe(false);
  expect(await page.evaluate(() => typeof window.__kroft)).toBe("undefined");
  await expect(page.locator("#scene")).toBeHidden();
  expect(requests.filter((url) => url.endsWith(".glb"))).toEqual([]);
  // The still carries the wordmark; the text one is still there for a screen reader.
  await expect(page.getByRole("heading", { level: 1, name: "Kroft" })).toHaveCount(1);
  const still = await page.evaluate(() => getComputedStyle(document.querySelector(".hero")).backgroundImage.match(/poster-(wide|tall)\.jpg/)?.[0]);
  expect(still).toBe(testInfo.project.name === "phone" ? "poster-tall.jpg" : "poster-wide.jpg");
  // The dev server answers any path with the page itself, so check it really is an image.
  expect((await page.request.get(`/${still}`)).headers()["content-type"]).toContain("image/jpeg");
  await context.close();
});

test("the lead form sends nothing and says so", async ({ page }) => {
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const requests = [];
  page.on("request", (request) => requests.push(request.url()));
  const before = page.url();
  await page.fill('input[name="name"]', "Test Person");
  await page.fill('input[name="email"]', "test@example.com");
  await page.click('.lead button[type="submit"]');
  await expect(page.locator(".lead .note")).toHaveText("Demo form. Nothing was sent.");
  expect(page.url()).toBe(before);
  expect(requests).toEqual([]);
});

test("the honest footer line is on the page", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".honest")).toHaveText("Self-made demo by Patryk Smakosz. Not a real company.");
});

test("if the models cannot load, the page falls back to the still", async ({ page }) => {
  await page.route("**/*.glb", (route) => route.abort());
  await page.goto("/");
  await expect(page.locator("html")).toHaveClass(/is-still/);
  await expect(page.locator("html")).not.toHaveClass(/has-scroll|is-3d/);
  await expect(page.locator("#scene")).toBeHidden();
  await expect(page.locator("#contact")).toBeVisible();
});
