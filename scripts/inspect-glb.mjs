// Print what a GLB holds: nodes, clips, triangles and the spread of its vertex colours.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
for (const path of process.argv.slice(2)) {
  const doc = await io.read(path);
  const root = doc.getRoot();
  console.log(path);
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    let info = "";
    if (mesh) {
      const prims = mesh.listPrimitives();
      const tris = prims.reduce((s, p) => s + p.getIndices().getCount() / 3, 0);
      const col = prims[0].getAttribute("COLOR_0");
      const spread = col ? `colour ${col.getMin([]).map((v) => v.toFixed(2))} to ${col.getMax([]).map((v) => v.toFixed(2))} (${col.getType()}, ${col.getArray().constructor.name})` : "NO COLOUR";
      info = `${tris} tris, ${prims.length} prims, ${spread}`;
    }
    console.log(`  ${node.getName().padEnd(10)} t=${node.getTranslation().map((v) => v.toFixed(2))} parent=${node.getParentNode()?.getName() ?? "-"} ${info}`);
  }
  for (const clip of root.listAnimations()) {
    console.log(`  clip ${clip.getName()}: ${clip.listChannels().map((c) => `${c.getTargetNode().getName()}.${c.getTargetPath()}(${c.getSampler().getInput().getCount()})`).join(" ")}`);
  }
  console.log(`  materials: ${root.listMaterials().map((m) => `${m.getName()} doubleSided=${m.getDoubleSided()}`).join(", ")}`);
}
