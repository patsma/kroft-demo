# KROFT - a scroll-driven 3D demo

A self-made demo by Patryk Smakosz. KROFT is not a real company.

Two moves, both driven by scroll:

1. A tower crane swings a concrete ring over the wordmark and lowers it into place. The ring is the O.
2. The camera drops to a shipping container, flies through it and comes out in a yard, where the lead form is.

## How it is built

- **One fixed canvas, one scene, scroll as the only clock.** GSAP ScrollTrigger scrubs one timeline. `stage.update(p)` poses everything for a progress `p` between 0 and 1.
- **Drawn on demand.** A frame is rendered when scroll or a resize asks for one. There is no idle render loop.
- **The wordmark is real HTML text.** The camera is fitted so the 3D ring covers the gap in it (`src/scene/fit.js`), on any screen size.
- **The crane move is a glTF clip.** Scroll sets the clip time, so it is exact in both directions.
- **The camera rides a keyed spline** (`src/scene/cameraPath.js`). The fog closes in at the container doors, the yard is switched on while the camera is inside, and the crane is switched off.
- **The yard stacks are one mesh, instanced.**
- **No real-time shadows and no textures.** Colour and ambient occlusion are baked into vertex colours.
- **Pixel ratio is capped at 2.**
- **Reduced motion gets a still.** No WebGL is started and the 3D code is never downloaded.
- **A lost WebGL context is restored** and the scene redraws where the scroll is.

## Models

The models are generated, not downloaded. `assets-src/*.py` are Blender scripts: they build the crane, the ring and the container, key the crane move, bake occlusion with Cycles and export GLB. glTF-Transform then compresses with meshopt.

    npm run assets      # needs Blender 5.x

Both files together are about 92 KB.

## Run and test

    npm install
    npm run dev
    npm test            # unit tests: scroll maths, camera fit, camera path, model budget
    npm run test:e2e    # Playwright, desktop and phone: both moves, resize, context loss, reduced motion

## Stack

Vite, plain three.js, GSAP ScrollTrigger, Lenis (pointer devices only), Blender, glTF-Transform. Deployed on Netlify from this repo.
