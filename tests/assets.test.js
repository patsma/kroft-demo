import { beforeAll, describe, expect, test } from "vitest";
import { statSync } from "node:fs";
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { MeshoptDecoder } from "meshoptimizer";

const FILES = { crane: "public/models/crane.glb", container: "public/models/container.glb" };
const docs = {};

beforeAll(async () => {
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ "meshopt.decoder": MeshoptDecoder });
  for (const [key, path] of Object.entries(FILES)) docs[key] = await io.read(path);
});

const nodeNames = (doc) => doc.getRoot().listNodes().map((n) => n.getName());
const node = (doc, name) => doc.getRoot().listNodes().find((n) => n.getName() === name);
// Compression moves a mesh onto an unnamed child of its node and stores positions as scaled integers.
const meshNode = (n) => (n.getMesh() ? n : n.listChildren().find((c) => c.getMesh()));
const triangles = (doc) =>
  doc.getRoot().listMeshes().flatMap((m) => m.listPrimitives()).reduce((sum, p) => sum + p.getIndices().getCount() / 3, 0);

describe("crane.glb", () => {
  test("has the nodes the stage drives", () => {
    expect(nodeNames(docs.crane)).toEqual(expect.arrayContaining(["Mast", "Slew", "Jib", "Trolley", "Cable", "Hook", "Ring"]));
  });

  test("has one clip, CraneLift, 4 s long", () => {
    const clips = docs.crane.getRoot().listAnimations();
    expect(clips.map((c) => c.getName())).toEqual(["CraneLift"]);
    const end = Math.max(...clips[0].listSamplers().map((s) => s.getInput().getMax([])[0]));
    expect(end).toBeCloseTo(4, 1);
  });

  test("ends with the ring centred on the origin", () => {
    const clip = docs.crane.getRoot().listAnimations()[0];
    const channel = clip.listChannels().find((c) => c.getTargetNode().getName() === "Ring" && c.getTargetPath() === "translation");
    const out = channel.getSampler().getOutput();
    const last = out.getElement(out.getCount() - 1, []);
    const slew = node(docs.crane, "Slew").getTranslation();
    // Within 5 mm: the compressor resamples the keys.
    last.forEach((v, i) => expect(v + slew[i]).toBeCloseTo(0, 2));
  });

  test("the ring is 2 m across and faces down the Z axis", () => {
    const holder = meshNode(node(docs.crane, "Ring"));
    const pos = holder.getMesh().listPrimitives()[0].getAttribute("POSITION");
    const [min, max, scale] = [pos.getMinNormalized([]), pos.getMaxNormalized([]), holder.getScale()];
    const size = [0, 1, 2].map((i) => (max[i] - min[i]) * scale[i]);
    expect(size[0]).toBeCloseTo(2, 2);
    expect(size[1]).toBeCloseTo(2, 2);
    expect(size[2]).toBeLessThan(1);
  });
});

describe("container.glb", () => {
  test("has the open container and the plain box for the yard stacks", () => {
    expect(nodeNames(docs.container)).toEqual(expect.arrayContaining(["Container", "Box"]));
  });
});

describe("both models", () => {
  test("carry vertex colours on every primitive", () => {
    for (const doc of Object.values(docs)) {
      for (const mesh of doc.getRoot().listMeshes()) {
        for (const prim of mesh.listPrimitives()) expect(prim.getAttribute("COLOR_0"), mesh.getName()).not.toBeNull();
      }
    }
  });

  test("stay inside the triangle and byte budget", () => {
    const tris = triangles(docs.crane) + triangles(docs.container);
    const bytes = Object.values(FILES).reduce((sum, path) => sum + statSync(path).size, 0);
    expect(tris).toBeLessThan(60000);
    expect(bytes).toBeLessThan(400000);
  });
});
