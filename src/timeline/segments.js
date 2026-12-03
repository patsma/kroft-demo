// Scroll progress p runs 0..1 over the whole track. Each move owns one slice of it.
export const SEGMENTS = {
  lift: [0, 0.42], // the crane lowers the ring into the wordmark
  fly: [0.42, 0.84], // the camera goes down to the container and through it
  settle: [0.84, 1], // the next section fades in
};

/** How far p is through a range: 0 before it, 1 after it, linear inside. */
export function seg(p, [start, end]) {
  return Math.min(1, Math.max(0, (p - start) / (end - start)));
}
