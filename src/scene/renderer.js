import { WebGLRenderer } from "three";

const MAX_PIXEL_RATIO = 2;

/**
 * A renderer that only draws when asked: no idle loop.
 * @param {HTMLCanvasElement} canvas
 * @param {() => void} draw  renders one frame
 */
export function createRenderer(canvas, draw) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, MAX_PIXEL_RATIO));

  let queued = false;
  let lost = false;
  function requestDraw() {
    if (queued || lost) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (!lost) draw();
    });
  }

  // iOS Safari drops the context of a tab that uses too much memory. Keep the page, redraw on return.
  canvas.addEventListener("webglcontextlost", (event) => {
    event.preventDefault();
    lost = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    lost = false;
    requestDraw();
  });

  return {
    renderer,
    requestDraw,
    resize(width, height) {
      renderer.setSize(width, height, false);
    },
  };
}
