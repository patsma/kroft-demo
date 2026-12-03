/** Load the page and wait until the 3D scene has drawn its first frame. */
export async function open3D(page) {
  const errors = [];
  page.on("console", (message) => message.type() === "error" && errors.push(message.text()));
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto("/");
  await page.waitForFunction(() => window.__kroft && window.__kroft.info().frame > 0);
  return errors;
}

/** Scroll to progress p of the track and wait for the scrubbed timeline to arrive. */
export async function scrollToProgress(page, p) {
  await page.evaluate((target) => {
    const track = document.querySelector(".track");
    window.scrollTo(0, target * (track.offsetHeight - document.querySelector(".stage").offsetHeight));
  }, p);
  await page.waitForFunction((target) => Math.abs(window.__kroft.progress() - target) < 0.004, p);
  // One more frame, so the draw queued by that progress has landed.
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

export const gapCentre = (page) =>
  page.evaluate(() => {
    const gap = document.querySelector(".gap").getBoundingClientRect();
    return { x: gap.left + gap.width / 2, y: gap.top + gap.height / 2 };
  });
