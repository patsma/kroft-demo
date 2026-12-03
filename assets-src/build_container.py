"""The shipping container the camera flies through, its ceiling lights, and a plain closed
box that the page instances into the yard stacks."""
import math
import os
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, os.path.dirname(__file__))
from common import (GROUND_Y, OXIDE, OXIDE_DARK, STEEL, WHITE, WOOD, Kit, bake_ao, export_glb,  # noqa: E402
                    lin, paint_material, reset_scene, to_blender)

OUT = os.path.join(os.path.dirname(__file__), "out", "container.glb")
W, H, L = 2.44, 2.6, 12.2
HX, HY, HZ = W / 2, H / 2, L / 2
CENTRE = (0, GROUND_Y + HY, -26)
WAVE, DEPTH = 0.3, 0.045
WOOD_DARK = lin("#5f4e3c")
SHELL = lin("#e9e6df")

scene = reset_scene("Container")


def facing(kit, a, b, c, d, want, colour):
    """Add a quad, wound so its normal points along `want`."""
    a, b, c, d = (Vector(p) for p in (a, b, c, d))
    if (b - a).cross(c - b).dot(Vector(want)) < 0:
        a, b, c, d = d, c, b, a
    kit.quad(a, b, c, d, colour)


def profile(z0, z1):
    """Corrugation as (z, inset) points: flat, slope in, flat, slope out."""
    points, z = [], z0
    while z < z1 - 1e-6:
        for dz, inset in ((0, 0), (0.09, 0), (0.15, DEPTH), (0.24, DEPTH)):
            if z + dz < z1:
                points.append((z + dz, inset))
        z += WAVE
    points.append((z1, 0))
    return points


def corrugated(kit, place, normal, z0, z1, lo, hi, colour):
    """A corrugated sheet. `place(z, across, inset)` puts a point on it."""
    points = profile(z0, z1)
    for (za, ia), (zb, ib) in zip(points, points[1:]):
        facing(kit, place(za, lo, ia), place(zb, lo, ib), place(zb, hi, ib), place(za, hi, ia), normal, colour)


def shell(kit, colour, liner=None):
    """Two sides and a roof. With `liner`, a second skin facing inwards."""
    for sx in (-1, 1):
        corrugated(kit, lambda z, y, i, sx=sx: (sx * (HX - i), y, z), (sx, 0, 0), -HZ, HZ, -HY + 0.16, HY - 0.1, colour)
        if liner:
            corrugated(kit, lambda z, y, i, sx=sx: (sx * (HX - 0.02 - i), y, z), (-sx, 0, 0), -HZ, HZ, -HY + 0.16, HY - 0.1, liner)
    corrugated(kit, lambda z, x, i: (x, HY - i, z), (0, 1, 0), -HZ, HZ, -HX, HX, colour)
    if liner:
        corrugated(kit, lambda z, x, i: (x, HY - 0.02 - i, z), (0, -1, 0), -HZ, HZ, -HX, HX, liner)


def frame(kit, colour):
    for sx in (-1, 1):
        for sy in (-1, 1):
            kit.beam((sx * HX, sy * (HY - 0.06), -HZ), (sx * HX, sy * (HY - 0.06), HZ), 0.12, colour)
        for sz in (-1, 1):
            kit.beam((sx * HX, -HY, sz * HZ), (sx * HX, HY, sz * HZ), 0.14, colour)
    for sz in (-1, 1):
        for sy in (-1, 1):
            kit.beam((-HX, sy * (HY - 0.06), sz * HZ), (HX, sy * (HY - 0.06), sz * HZ), 0.12, colour)


# The open container.
box = Kit()
shell(box, OXIDE, liner=OXIDE_DARK)
frame(box, OXIDE)
box.box((-HX, -HY, -HZ), (HX, -HY + 0.12, HZ), OXIDE_DARK, skip=(3,))
planks = round(L / 0.3)
for i in range(planks):
    z0, z1 = -HZ + i * L / planks, -HZ + (i + 1) * L / planks
    facing(box, (-HX, -HY + 0.12, z0), (HX, -HY + 0.12, z0), (HX, -HY + 0.12, z1), (-HX, -HY + 0.12, z1), (0, 1, 0), WOOD if i % 2 else WOOD_DARK)
# Four door leaves, swung open past ninety degrees at both ends.
OPEN = math.radians(105)
for sz in (-1, 1):
    for sx in (-1, 1):
        along = Vector((-sx * math.cos(OPEN), 0, sz * math.sin(OPEN)))
        up = Vector((0, H - 0.3, 0))
        box.frame_box((sx * HX, -HY + 0.15, sz * HZ), along * (HX - 0.04), up, along.cross(up).normalized() * 0.05, OXIDE)
        for step in (0.3, 0.75):
            bar = Vector((sx * HX, -HY + 0.15, sz * HZ)) + along * (HX * step) + along.cross(up).normalized() * 0.07
            box.beam(bar, bar + up, 0.035, STEEL, caps=False)
container = box.build("Container", origin=CENTRE)

# Ceiling light bars. The page draws these unlit, so they stay bright in the dark.
lights_kit = Kit()
for i in range(8):
    z = -HZ + 0.9 + i * (L - 1.8) / 7
    lights_kit.box((-0.5, HY - 0.13, z - 0.05), (0.5, HY - 0.09, z + 0.05), WHITE)
lights = lights_kit.build("Lights", parent=container)

# A closed, plain shell for the yard. Near-white, so the instance colour tints it.
plain = Kit()
shell(plain, SHELL)
frame(plain, SHELL)
for sz in (-1, 1):
    facing(plain, (-HX, -HY, sz * HZ), (HX, -HY, sz * HZ), (HX, HY, sz * HZ), (-HX, HY, sz * HZ), (0, 0, sz), SHELL)
facing(plain, (-HX, -HY, -HZ), (HX, -HY, -HZ), (HX, -HY, HZ), (-HX, -HY, HZ), (0, -1, 0), SHELL)
plain_obj = plain.build("Box", origin=(80, 0, 0))

paint_material([container, lights, plain_obj])

ground = Kit()
ground.quad((-40, GROUND_Y, 20), (40, GROUND_Y, 20), (40, GROUND_Y, -70), (-40, GROUND_Y, -70), SHELL)
ground_obj = ground.build("BakeGround")
bake_ao([container], floor=0.22, distance=3.0)
bake_ao([plain_obj], floor=0.5, distance=1.0)
bpy.data.objects.remove(ground_obj)
plain_obj.location = to_blender((0, 0, 0))

os.makedirs(os.path.dirname(OUT), exist_ok=True)
export_glb(OUT)
print("wrote", OUT)
