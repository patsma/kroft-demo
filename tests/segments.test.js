import { describe, expect, test } from "vitest";
import { SEGMENTS, seg } from "../src/timeline/segments.js";

describe("seg", () => {
  test("is 0.5 halfway through the lift segment", () => {
    expect(seg(0.21, SEGMENTS.lift)).toBeCloseTo(0.5, 6);
  });
  test("clamps to 0 before the range and 1 after it", () => {
    expect(seg(-1, SEGMENTS.fly)).toBe(0);
    expect(seg(2, SEGMENTS.fly)).toBe(1);
  });
});

test("the three segments tile 0..1 with no gap", () => {
  const { lift, fly, settle } = SEGMENTS;
  expect(lift[0]).toBe(0);
  expect(lift[1]).toBe(fly[0]);
  expect(fly[1]).toBe(settle[0]);
  expect(settle[1]).toBe(1);
});
