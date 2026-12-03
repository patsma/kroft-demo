import { AnimationMixer, Color, DirectionalLight, Fog, Group, HemisphereLight, LoopOnce, PerspectiveCamera, Scene, Vector3 } from "three";
import { SEGMENTS, seg } from "../timeline/segments.js";
import { cameraAt, SWAP_T } from "./cameraPath.js";
import { fitCameraToGap } from "./fit.js";
import { FOV, JIB_TOP_Y, MAST_X, RING_DIAMETER } from "./layout.js";
import { createGround, createYard } from "./yard.js";

const PAGE = new Color("#f2efe8");
// The crane finishes a little before the camera leaves, so the placed ring gets a beat.
const LIFT = [0.02, 0.36];
const easeInOut = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

/**
 * The whole scene. `update(p)` poses it for scroll progress p; it never animates on its own.
 * @param {{ crane: import("three").Object3D, clip: import("three").AnimationClip, container: import("three").Object3D, paint: import("three").Material }} assets
 */
export function createStage(assets) {
  const scene = new Scene();
  scene.background = PAGE;
  scene.fog = new Fog(PAGE, 30, 90);
  const camera = new PerspectiveCamera(FOV, 1, 0.3, 400);

  scene.add(new HemisphereLight(0xffffff, 0xb9b4aa, 1.5));
  const sun = new DirectionalLight(0xfff1dc, 1.9);
  sun.position.set(6, 12, 9);
  scene.add(sun);

  const yard = createYard(assets.container, assets.crane, assets.paint);
  const hero = new Group().add(assets.crane);
  scene.add(createGround(), assets.container, hero, yard);

  const mixer = new AnimationMixer(assets.crane);
  const action = mixer.clipAction(assets.clip);
  action.setLoop(LoopOnce);
  action.play();
  const ring = assets.crane.getObjectByName("Ring");
  const lookAt = new Vector3();
  let heroCam = { x: 0, y: 0, z: 20 };

  // `box` is the canvas as it is laid out on the page, so the answer is where the point really shows.
  function toScreen(point, box) {
    camera.updateMatrixWorld();
    const v = point.project(camera);
    return { x: box.left + (v.x + 1) * 0.5 * box.width, y: box.top + (1 - v.y) * 0.5 * box.height };
  }

  function update(p) {
    // Stop a hair short of the end: a LoopOnce clip that reaches its end is paused by three.js,
    // and scrubbing back would then show its first frame.
    mixer.setTime(easeInOut(seg(p, LIFT)) * (assets.clip.duration - 1e-3));

    const t = seg(p, SEGMENTS.fly);
    const { pos, look } = cameraAt(easeInOut(t), heroCam);
    const flown = easeInOut(t);
    camera.position.fromArray(pos);
    camera.lookAt(lookAt.fromArray(look));

    // Far from the wordmark the fog has to clear the crane. By the doors it has closed in, so the
    // yard is still inside the haze at the moment it is switched on, and it opens again on the way out.
    const closing = Math.min(1, flown / 0.4);
    const opening = easeInOut(seg(flown, [SWAP_T, 0.9]));
    scene.fog.near = mix(heroCam.z + 12, mix(6, 14, opening), closing);
    scene.fog.far = mix(heroCam.z + 80, mix(34, 115, opening), closing);

    const swapped = flown >= SWAP_T;
    hero.visible = !swapped;
    yard.visible = swapped;
  }

  return {
    scene,
    camera,
    update,
    /** Compile the shaders of both halves up front, so the swap inside the container costs nothing. */
    async prewarm(renderer) {
      hero.visible = yard.visible = true;
      await renderer.compileAsync(scene, camera);
      update(0);
    },
    /** Re-aim the hero camera at the wordmark's gap. CSS pixels. */
    fit(gap, viewport) {
      camera.aspect = viewport.w / viewport.h;
      camera.updateProjectionMatrix();
      heroCam = fitCameraToGap({ gap, viewport, fovDeg: FOV, ringDiameter: RING_DIAMETER });
    },
    /** Where the ring's centre is on screen, in CSS pixels. */
    ringScreen(box) {
      scene.updateMatrixWorld();
      return toScreen(ring.getWorldPosition(new Vector3()), box);
    },
    /** Where the mast's outer edge and the top of the jib are on screen: what a small screen can crop. */
    landmarks(box) {
      return {
        mast: toScreen(new Vector3(MAST_X - 0.6, 0, 0), box),
        jib: toScreen(new Vector3(0, JIB_TOP_Y, 0), box),
      };
    },
  };
}
