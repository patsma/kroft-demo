"""Shared kit for the model scripts. Run through Blender: `Blender -b -P build_crane.py`.

Geometry is written in the page's own space (metres, Y up, the same numbers as
src/scene/layout.js) and turned into Blender's Z-up space when a mesh is built.
"""
import math

import bpy
import numpy as np
from mathutils import Vector

GROUND_Y = -12.0


def lin(hex_colour):
    """sRGB hex to the linear RGBA that glTF vertex colours hold."""
    h = hex_colour.lstrip("#")

    def channel(i):
        v = int(h[i : i + 2], 16) / 255
        return v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4

    return (channel(0), channel(2), channel(4), 1.0)


YELLOW = lin("#f2b705")
INK = lin("#16181d")
CONCRETE = lin("#b9b4aa")
OXIDE = lin("#8c3b2a")
OXIDE_DARK = lin("#5e2a20")
WOOD = lin("#7a6650")
GLASS = lin("#2b3440")
STEEL = lin("#8d9299")
WHITE = (1.0, 1.0, 1.0, 1.0)


def to_blender(p):
    """Page space (x, y up, z to the viewer) to Blender space (x, y away, z up)."""
    return Vector((p[0], -p[2], p[1]))


def reset_scene(name):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.name = name
    scene.render.fps = 24
    return scene


class Kit:
    """Collects quads with a colour each, then builds one flat-shaded mesh object."""

    # Corner i sits at origin + (bit 0) X + (bit 1) Y + (bit 2) Z. Faces wind outwards.
    BOX_FACES = ((0, 4, 6, 2), (1, 3, 7, 5), (0, 1, 5, 4), (2, 6, 7, 3), (0, 2, 3, 1), (4, 5, 7, 6))

    def __init__(self):
        self.verts, self.faces, self.colours, self.smooth = [], [], [], []

    def quad(self, a, b, c, d, colour, smooth=False):
        n = len(self.verts)
        self.verts += [Vector(a), Vector(b), Vector(c), Vector(d)]
        self.faces.append((n, n + 1, n + 2, n + 3))
        self.colours.append(colour)
        self.smooth.append(smooth)

    def frame_box(self, origin, x, y, z, colour, skip=()):
        """A box from a corner and three edge vectors (x cross y must point along z)."""
        o = Vector(origin)
        x, y, z = Vector(x), Vector(y), Vector(z)
        corners = [o + (i & 1) * x + ((i >> 1) & 1) * y + ((i >> 2) & 1) * z for i in range(8)]
        for index, face in enumerate(self.BOX_FACES):
            if index not in skip:
                self.quad(*(corners[i] for i in face), colour)

    def box(self, lo, hi, colour, skip=()):
        size = Vector(hi) - Vector(lo)
        self.frame_box(lo, (size.x, 0, 0), (0, size.y, 0), (0, 0, size.z), colour, skip)

    def beam(self, a, b, width, colour, height=None, caps=True):
        """A square bar from a to b."""
        a, b = Vector(a), Vector(b)
        d = b - a
        axis = d.normalized()
        ref = Vector((0, 1, 0)) if abs(axis.y) < 0.9 else Vector((1, 0, 0))
        u = axis.cross(ref).normalized()
        v = axis.cross(u).normalized()
        h = height or width
        self.frame_box(a - u * width / 2 - v * h / 2, u * width, v * h, d, colour, skip=() if caps else (4, 5))

    def build(self, name, origin=(0, 0, 0), parent=None, smooth_angle=None):
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata([to_blender(v) for v in self.verts], [], self.faces)
        attr = mesh.color_attributes.new("Col", "FLOAT_COLOR", "CORNER")
        flat = [c for colour in self.colours for _ in range(4) for c in colour]
        attr.data.foreach_set("color", flat)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        if smooth_angle is not None:
            mesh.set_sharp_from_angle(angle=math.radians(smooth_angle))
        mesh.update()
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.scene.collection.objects.link(obj)
        obj.location = to_blender(origin)
        obj.parent = parent
        return obj


def empty(name, origin=(0, 0, 0), parent=None):
    obj = bpy.data.objects.new(name, None)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = to_blender(origin)
    obj.parent = parent
    return obj


def paint_material(objects, name="Paint", double_sided=False):
    """One material for the file: base colour straight from the vertex colours."""
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nodes = mat.node_tree.nodes
    bsdf = next(n for n in nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Roughness"].default_value = 1.0
    bsdf.inputs["Metallic"].default_value = 0.0
    colour = nodes.new("ShaderNodeVertexColor")
    colour.layer_name = "Col"
    mat.node_tree.links.new(colour.outputs["Color"], bsdf.inputs["Base Color"])
    for obj in objects:
        obj.data.materials.append(mat)
    return mat


def bake_ao(objects, floor=0.35, distance=2.5, samples=48):
    """Bake ambient occlusion with Cycles and multiply it into each object's vertex colours."""
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = samples
    scene.render.bake.target = "VERTEX_COLORS"
    if scene.world is None:
        scene.world = bpy.data.worlds.new("World")
    scene.world.light_settings.distance = distance
    for obj in objects:
        mesh = obj.data
        ao = mesh.color_attributes.new("ao", "FLOAT_COLOR", "CORNER")
        mesh.color_attributes.active_color = ao
        for other in scene.objects:
            other.select_set(other is obj)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.bake(type="AO")
        count = len(mesh.loops)
        occlusion = np.empty(count * 4, dtype=np.float32)
        colour = np.empty(count * 4, dtype=np.float32)
        ao.data.foreach_get("color", occlusion)
        base = mesh.color_attributes["Col"]
        base.data.foreach_get("color", colour)
        k = floor + (1 - floor) * occlusion.reshape(-1, 4)[:, 0]
        colour = colour.reshape(-1, 4)
        colour[:, :3] *= k[:, None]
        base.data.foreach_set("color", colour.ravel())
        mesh.color_attributes.remove(mesh.color_attributes["ao"])
        mesh.color_attributes.active_color = mesh.color_attributes["Col"]
        mesh.color_attributes.render_color_index = 0


def export_glb(path, animated=False):
    wanted = dict(
        filepath=path,
        export_format="GLB",
        export_yup=True,
        export_apply=False,
        export_vertex_color="ACTIVE",
        export_all_vertex_colors=False,
        export_materials="EXPORT",
        export_animations=animated,
        export_animation_mode="SCENE",
        export_anim_scene_split_object=False,
        export_force_sampling=True,
        export_frame_range=True,
        export_cameras=False,
        export_lights=False,
    )
    known = bpy.ops.export_scene.gltf.get_rna_type().properties.keys()
    skipped = [k for k in wanted if k not in known]
    if skipped:
        print("export_glb: this Blender has no", skipped)
    bpy.ops.export_scene.gltf(**{k: v for k, v in wanted.items() if k in known})
