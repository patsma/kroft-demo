import { initForm } from "./ui/form.js";

initForm(document.querySelector(".lead"));

const root = document.documentElement;
// Two frames in, the first paint is on screen: the 3D download never competes with it.
const afterFirstFrame = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

if (root.classList.contains("has-scroll")) {
  if (hasWebGL()) start3D().catch(fallBack);
  else fallBack();
}

/** No 3D after all: drop the tall scroll track and show the still. */
function fallBack(error) {
  if (error) console.error(error);
  root.classList.remove("has-scroll", "is-3d");
  root.classList.add("is-still");
}

function hasWebGL() {
  try {
    return Boolean(window.WebGL2RenderingContext || window.WebGLRenderingContext);
  } catch {
    return false;
  }
}

async function start3D() {
  await afterFirstFrame();
  // The 3D code is its own chunk: a reduced-motion visitor never downloads it.
  const [{ createRenderer }, { loadAssets }, { createStage }, { initScroll }, { showNumbers }] = await Promise.all([
    import("./scene/renderer.js"),
    import("./scene/assets.js"),
    import("./scene/stage.js"),
    import("./ui/scroll.js"),
    import("./ui/stats.js"),
  ]);
  const canvas = document.getElementById("scene");
  const probe = document.querySelector(".lvh-probe");
  const gapEl = document.querySelector(".gap");
  const stageEl = document.querySelector(".stage");
  const numbers = document.getElementById("numbers");
  let stage;
  let viewport = { w: 0, h: 0 };
  let progress = 0;

  // The footer's numbers are written once the scroll rests: no DOM writes while frames are drawn.
  let numbersTimer = 0;
  const view = createRenderer(canvas, () => {
    stage.update(progress);
    view.renderer.render(stage.scene, stage.camera);
    clearTimeout(numbersTimer);
    numbersTimer = setTimeout(() => showNumbers(numbers, view.renderer), 400);
  });

  const assets = await loadAssets();
  stage = createStage(assets);
  await document.fonts.ready;

  function fit() {
    viewport = { w: window.innerWidth, h: probe.offsetHeight };
    view.resize(viewport.w, viewport.h);
    // Measured against the sticky stage, so the answer is the same at any scroll position.
    const gap = gapEl.getBoundingClientRect();
    const frame = stageEl.getBoundingClientRect();
    stage.fit({ cx: gap.left - frame.left + gap.width / 2, cy: gap.top - frame.top + gap.height / 2, size: gap.width }, viewport);
    view.requestDraw();
  }

  let lastWidth = window.innerWidth;
  window.addEventListener("resize", () => {
    // On a phone the address bar hiding fires a height-only resize. The canvas is sized in lvh, so skip it.
    const touch = window.matchMedia("(pointer: coarse)").matches;
    if (touch && window.innerWidth === lastWidth) return;
    lastWidth = window.innerWidth;
    fit();
  });

  fit();
  root.classList.add("is-3d");
  const scroll = initScroll({
    onProgress(p) {
      progress = p;
      view.requestDraw();
    },
  });
  window.__kroft = {
    progress: () => scroll.progress(),
    ringScreen: () => stage.ringScreen(viewport),
    landmarks: () => stage.landmarks(viewport),
    info: () => ({ ...view.renderer.info.render }),
  };
}
