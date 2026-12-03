/**
 * Where the hero camera must sit, looking straight down -Z, so that the ring at the origin
 * covers the gap in the HTML wordmark: same centre, same width.
 * @param {{ gap: {cx: number, cy: number, size: number}, viewport: {w: number, h: number}, fovDeg: number, ringDiameter: number }} o
 *   gap and viewport in CSS pixels, gap.cx / gap.cy from the viewport's top left
 * @returns {{ x: number, y: number, z: number }}
 */
export function fitCameraToGap({ gap, viewport, fovDeg, ringDiameter }) {
  const worldPerPx = ringDiameter / gap.size;
  const z = (worldPerPx * viewport.h) / (2 * Math.tan((fovDeg * Math.PI) / 360));
  // The camera moves the opposite way to where the origin should appear; screen y points down.
  const x = -(gap.cx - viewport.w / 2) * worldPerPx;
  const y = (gap.cy - viewport.h / 2) * worldPerPx;
  return { x, y, z };
}
