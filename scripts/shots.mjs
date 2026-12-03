// A contact sheet of the page at several scroll positions, to look at while tuning.
//   node scripts/shots.mjs <width> <height> <out.png> [url]
import { chromium } from "@playwright/test";

const [width, height, out, url = "http://localhost:5311/"] = process.argv.slice(2);
const viewport = { width: Number(width), height: Number(height) };
const touch = viewport.width < 600;
const STOPS = [0, 0.2, 0.4, 0.52, 0.6, 0.66, 0.74, 1];

const browser = await chromium.launch({ args: ["--mute-audio", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"] });
const page = await browser.newPage({ viewport, isMobile: touch, hasTouch: touch });
page.on("pageerror", (error) => console.log("page error:", String(error)));
page.on("console", (message) => message.type() === "error" && console.log("console error:", message.text()));
await page.goto(url);
await page.waitForFunction(() => window.__kroft && window.__kroft.info().frame > 0);
const frames = [];
for (const p of STOPS) {
  await page.evaluate((target) => {
    const track = document.querySelector(".track");
    window.scrollTo(0, target * (track.offsetHeight - document.querySelector(".stage").offsetHeight));
  }, p);
  await page.waitForFunction((target) => Math.abs(window.__kroft.progress() - target) < 0.004, p);
  await page.waitForTimeout(250);
  frames.push((await page.screenshot({ type: "jpeg", quality: 80 })).toString("base64"));
}
console.log(JSON.stringify(await page.evaluate(() => ({ info: window.__kroft.info(), landmarks: window.__kroft.landmarks() }))));
const sheet = await browser.newPage({ viewport: { width: 1600, height: 900 } });
const cell = touch ? 190 : 396;
await sheet.setContent(`<body style="margin:0;display:flex;flex-wrap:wrap;gap:4px;background:#888">${frames.map((f) => `<img src="data:image/jpeg;base64,${f}" style="width:${cell}px">`).join("")}</body>`);
await sheet.locator("body").screenshot({ path: out });
await browser.close();
