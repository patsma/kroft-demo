import { CircleGeometry, Color, Float32BufferAttribute, Group, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial, PlaneGeometry, Quaternion, Vector3 } from "three";
import { CONTAINER, GROUND_Y, MAST_X } from "./layout.js";

const GROUND = new Color("#e4e0d6");
const SHADE = new Color("#c2bdb0");
const [, , cz] = CONTAINER.centre;
const [W, H, L] = CONTAINER.size;
const EXIT_Z = cz - L / 2;

// Stacks beyond the way out. [x, z, turned across the path, how many high, colours]
// The near ones frame a wide screen; the far pair sits close to the axis, where a phone still sees it.
const STACKS = [
  [-9, EXIT_Z - 30, false, 3, ["#8c3b2a", "#3d4f5c", "#f2b705"]],
  [-11.6, EXIT_Z - 30, false, 2, ["#d9d5cb", "#8c3b2a"]],
  [11.2, EXIT_Z - 34, true, 2, ["#3d4f5c", "#d9d5cb"]],
  [11.2, EXIT_Z - 37, true, 3, ["#f2b705", "#8c3b2a", "#3d4f5c"]],
  [-3.4, EXIT_Z - 58, false, 2, ["#3d4f5c", "#8c3b2a"]],
  [4.6, EXIT_Z - 66, false, 3, ["#8c3b2a", "#d9d5cb", "#f2b705"]],
];

function patches(list) {
  const group = new Group();
  const material = new MeshBasicMaterial({ vertexColors: true });
  list.forEach(([x, z, rx, rz], i) => {
    const geometry = new CircleGeometry(1, 40);
    const colours = [];
    for (let v = 0; v < geometry.attributes.position.count; v++) colours.push(...(v === 0 ? SHADE : GROUND).toArray());
    geometry.setAttribute("color", new Float32BufferAttribute(colours, 3));
    const patch = new Mesh(geometry, material);
    patch.rotation.x = -Math.PI / 2;
    patch.scale.set(rx, rz, 1);
    patch.position.set(x, GROUND_Y + 0.01 + i * 0.001, z);
    group.add(patch);
  });
  return group;
}

/** The ground, with a soft dark patch under the mast and the container. No shadows are computed. */
export function createGround() {
  const plane = new Mesh(new PlaneGeometry(600, 600), new MeshBasicMaterial({ color: GROUND }));
  plane.rotation.x = -Math.PI / 2;
  plane.position.y = GROUND_Y;
  return new Group().add(plane, patches([[MAST_X, 0, 3.4, 3.4], [0, cz, 3.2, 8.5]]));
}

/** The yard beyond the container: one box mesh, instanced into stacks, plus a second crane. */
export function createYard(containerScene, craneScene, paint) {
  const group = new Group().add(patches(STACKS.map(([x, z, across]) => [x, z, across ? 8.5 : 3.2, across ? 3.2 : 8.5])));
  const box = containerScene.getObjectByName("Box");
  box.updateWorldMatrix(true, true);
  let source = null;
  box.traverse((node) => (source ??= node.isMesh ? node : null));
  box.removeFromParent();

  const count = STACKS.reduce((sum, stack) => sum + stack[3], 0);
  const stacks = new InstancedMesh(source.geometry, paint, count);
  const place = new Matrix4();
  const turn = new Quaternion();
  let i = 0;
  for (const [x, z, across, high, colours] of STACKS) {
    turn.setFromAxisAngle(new Vector3(0, 1, 0), across ? Math.PI / 2 : 0);
    for (let level = 0; level < high; level++) {
      place.compose(new Vector3(x, GROUND_Y + H / 2 + level * H, z), turn, new Vector3(1, 1, 1));
      // The compressed mesh keeps its real size in its own matrix, so that goes in first.
      stacks.setMatrixAt(i, place.multiply(source.matrixWorld));
      stacks.setColorAt(i, new Color(colours[level]));
      i++;
    }
  }
  stacks.frustumCulled = false;
  group.add(stacks);

  const far = craneScene.clone();
  far.position.set(7, 0, EXIT_Z - 92);
  group.add(far);
  return group;
}
