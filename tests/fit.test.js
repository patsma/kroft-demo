import { describe, expect, test } from "vitest";
import { PerspectiveCamera, Vector3 } from "three";
import { fitCameraToGap } from "../src/scene/fit.js";
import { FOV, RING_DIAMETER } from "../src/scene/layout.js";

// Where a world point lands on screen, in CSS pixels, for a camera looking straight down -Z.
function toScreen(point, cam, viewport) {
  const camera = new PerspectiveCamera(FOV, viewport.w / viewport.h, 0.1, 500);
  camera.position.set(cam.x, cam.y, cam.z);
  camera.updateMatrixWorld();
  const v = new Vector3(...point).project(camera);
  return { x: (v.x + 1) * 0.5 * viewport.w, y: (1 - v.y) * 0.5 * viewport.h };
}

describe("fitCameraToGap", () => {
  const cases = [
    ["desktop, gap off centre", { w: 1440, h: 900 }, { cx: 760, cy: 410, size: 180 }],
    ["phone portrait", { w: 390, h: 844 }, { cx: 195, cy: 300, size: 48 }],
  ];
  for (const [name, viewport, gap] of cases) {
    test(`puts the ring centre on the gap centre: ${name}`, () => {
      const cam = fitCameraToGap({ gap, viewport, fovDeg: FOV, ringDiameter: RING_DIAMETER });
      const s = toScreen([0, 0, 0], cam, viewport);
      expect(s.x).toBeCloseTo(gap.cx, 3);
      expect(s.y).toBeCloseTo(gap.cy, 3);
    });
    test(`makes the ring as wide as the gap: ${name}`, () => {
      const cam = fitCameraToGap({ gap, viewport, fovDeg: FOV, ringDiameter: RING_DIAMETER });
      const left = toScreen([-RING_DIAMETER / 2, 0, 0], cam, viewport);
      const right = toScreen([RING_DIAMETER / 2, 0, 0], cam, viewport);
      expect(right.x - left.x).toBeCloseTo(gap.size, 3);
    });
  }
  test("a centred gap needs no sideways offset", () => {
    const cam = fitCameraToGap({ gap: { cx: 500, cy: 400, size: 100 }, viewport: { w: 1000, h: 800 }, fovDeg: FOV, ringDiameter: RING_DIAMETER });
    expect(cam.x).toBeCloseTo(0, 9);
    expect(cam.y).toBeCloseTo(0, 9);
  });
});
