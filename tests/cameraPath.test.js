import { describe, expect, test } from "vitest";
import { cameraAt, SWAP_T } from "../src/scene/cameraPath.js";
import { CONTAINER } from "../src/scene/layout.js";

const desktopHero = { x: 0.4, y: -0.3, z: 14.3 };
const phoneHero = { x: 0, y: 2.1, z: 53.5 };
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

describe("cameraAt", () => {
  test("starts at the hero camera, looking at the wordmark plane", () => {
    const { pos, look } = cameraAt(0, desktopHero);
    expect(pos).toEqual([0.4, -0.3, 14.3]);
    expect(look).toEqual([0.4, -0.3, 0]);
  });

  for (const [name, hero] of [["desktop", desktopHero], ["phone", phoneHero]]) {
    test(`is inside the container at the swap point: ${name}`, () => {
      const [x, y, z] = cameraAt(SWAP_T, hero).pos;
      const { centre, size } = CONTAINER;
      expect(Math.abs(x - centre[0])).toBeLessThan(size[0] / 2);
      expect(Math.abs(y - centre[1])).toBeLessThan(size[1] / 2);
      expect(Math.abs(z - centre[2])).toBeLessThan(size[2] / 2 - 1);
    });
    test(`ends beyond the far doors: ${name}`, () => {
      const z = cameraAt(1, hero).pos[2];
      expect(z).toBeLessThan(CONTAINER.centre[2] - CONTAINER.size[2] / 2);
    });
  }

  test("moves without jumps", () => {
    let prev = cameraAt(0, desktopHero).pos;
    for (let i = 1; i <= 100; i++) {
      const next = cameraAt(i / 100, desktopHero).pos;
      expect(dist(prev, next)).toBeLessThan(2);
      prev = next;
    }
  });

  test("stays level and centred through the container", () => {
    for (const t of [SWAP_T - 0.08, SWAP_T, SWAP_T + 0.08]) {
      const { pos, look } = cameraAt(t, desktopHero);
      expect(Math.abs(pos[0])).toBeLessThan(0.05);
      expect(look[2]).toBeLessThan(pos[2]);
    }
  });
});
