import { CONTAINER } from "./layout.js";

const [cx, cy, cz] = CONTAINER.centre;
const half = CONTAINER.size[2] / 2;
const eye = cy - 0.1; // just under the middle of the box, so the floor reads

/** The point of the fly segment where the camera is in the dark and the scenes swap. */
export const SWAP_T = 0.62;

// Keyed by time, not by distance: the hero camera sits 14 m away on a desktop and over 50 m
// away on a phone, and the swap has to land inside the container on both.
const POS = [
  [0.2, [cx, -6, 2]], // dive under the wordmark
  [0.4, [cx, eye + 0.3, cz + half + 6]], // level out in front of the doors
  [0.5, [cx, eye, cz + half]], // through the near doors
  [SWAP_T, [cx, eye, cz]], // the middle, in the dark
  [0.74, [cx, eye, cz - half]], // out of the far doors
  [1, [cx, eye + 0.5, cz - half - 9]], // into the yard
];
const LOOK = [
  [0.2, [cx, -8.5, -10]],
  [0.4, [cx, eye, cz]],
  [0.5, [cx, eye, cz - half]],
  [SWAP_T, [cx, eye, cz - half - 8]],
  [0.74, [cx, eye + 0.4, cz - half - 20]],
  [1, [cx, eye + 1.5, cz - half - 34]],
];

// Uniform Catmull-Rom through keyed points; the end tangents repeat the end points.
function sample(keys, t) {
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1][0]) i++;
  const [t1, p1] = keys[i];
  const [t2, p2] = keys[i + 1];
  const p0 = (keys[i - 1] ?? keys[i])[1];
  const p3 = (keys[i + 2] ?? keys[i + 1])[1];
  const u = Math.min(1, Math.max(0, (t - t1) / (t2 - t1)));
  return p1.map((_, k) => {
    const a = 2 * p1[k];
    const b = p2[k] - p0[k];
    const c = 2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k];
    const d = -p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k];
    return 0.5 * (a + b * u + c * u * u + d * u * u * u);
  });
}

/**
 * The camera for a point t (0..1) of the fly segment.
 * @param {number} t
 * @param {{x: number, y: number, z: number}} hero  the fitted hero camera, where the flight starts
 * @returns {{ pos: number[], look: number[] }}
 */
export function cameraAt(t, hero) {
  const start = [hero.x, hero.y, hero.z];
  return {
    pos: sample([[0, start], ...POS], t),
    look: sample([[0, [hero.x, hero.y, 0]], ...LOOK], t),
  };
}
