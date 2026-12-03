// The two stills a reduced-motion visitor gets instead of the 3D: the hero with the ring placed.
// Needs the dev server:  npx vite --port 5311   then   node scripts/poster.mjs
import { chromium } from "@playwright/test";

const url = process.argv[2] || "http://localhost:5311/";
const SHOTS = [
  { file: "public/poster-wide.jpg", viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 },
  { file: "public/poster-tall.jpg", viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true },
];

const browser = await chromium.launch({ args: ["--mute-audio", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
for (const { file, ...context } of SHOTS) {
  const page = await browser.newPage(context);
  await page.goto(url);
  await page.waitForFunction(() => window.__kroft && window.__kroft.info().frame > 0);
  await page.evaluate(() => {
    const track = document.querySelector(".track");
    window.scrollTo(0, 0.4 * (track.offsetHeight - document.querySelector(".stage").offsetHeight));
  });
  await page.waitForFunction(() => Math.abs(window.__kroft.progress() - 0.4) < 0.004);
  await page.addStyleTag({ content: ".bar, .hint { visibility: hidden !important; }" });
  await page.waitForTimeout(300);
  await page.screenshot({ path: file, type: "jpeg", quality: 70 });
  await page.close();
  console.log("wrote", file);
}
await browser.close();
