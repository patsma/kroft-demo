import { MeshBasicMaterial, MeshLambertMaterial } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

const base = import.meta.env.BASE_URL;

/** Load both models and swap their materials for the two cheap ones the page uses. */
export async function loadAssets() {
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const [crane, container] = await Promise.all([
    loader.loadAsync(`${base}models/crane.glb`),
    loader.loadAsync(`${base}models/container.glb`),
  ]);

  // Colour and occlusion are baked into the vertices, so one unshadowed Lambert covers everything.
  const paint = new MeshLambertMaterial({ vertexColors: true });
  const glow = new MeshBasicMaterial({ color: 0xfff3d6, fog: false });
  for (const gltf of [crane, container]) {
    gltf.scene.traverse((node) => {
      if (!node.isMesh) return;
      node.material.dispose();
      node.material = hasAncestor(node, "Lights") ? glow : paint;
    });
  }
  return { crane: crane.scene, clip: crane.animations[0], container: container.scene, paint };
}

function hasAncestor(node, name) {
  for (let n = node; n; n = n.parent) if (n.name === name) return true;
  return false;
}
