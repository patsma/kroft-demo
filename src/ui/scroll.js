import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { SEGMENTS } from "../timeline/segments.js";

gsap.registerPlugin(ScrollTrigger);

/**
 * One scrubbed timeline for the whole page. It carries the scroll progress to the 3D scene and
 * fades the HTML that shares the screen with it.
 * @param {{ onProgress(p: number): void }} options
 */
export function initScroll({ onProgress }) {
  const finePointer = window.matchMedia("(pointer: fine)").matches;
  if (finePointer) {
    // Wheel scrolling comes in steps; Lenis smooths it. Touch scrolling is already smooth and stays native.
    const lenis = new Lenis({ anchors: true });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  const state = { p: 0 };
  const [flyStart, flyEnd] = SEGMENTS.fly;
  const [settleStart] = SEGMENTS.settle;
  const timeline = gsap.timeline({
    defaults: { ease: "none" },
    scrollTrigger: { trigger: ".track", start: "top top", end: "bottom bottom", scrub: finePointer ? 0.5 : true },
    onUpdate: () => onProgress(state.p),
  });
  timeline
    .to(state, { p: 1, duration: 1 }, 0)
    .to(".hero", { autoAlpha: 0, duration: (flyEnd - flyStart) * 0.22 }, flyStart)
    .to(".bar .chip", { autoAlpha: 0, duration: 0.04 }, flyStart)
    .fromTo(".arrival", { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: 1 - settleStart - 0.04 }, settleStart);
  return { progress: () => state.p };
}
