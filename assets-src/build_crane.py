"""The tower crane, its hook and the concrete ring it lowers. One clip, CraneLift, 4 s.

The origin is where the ring ends up. The mast stands at x = -6.2 and the jib's turning
point (Slew) is 3.6 m above the origin.
"""
import math
import os
import sys

import bpy

sys.path.insert(0, os.path.dirname(__file__))
from common import (CONCRETE, GLASS, GROUND_Y, INK, STEEL, YELLOW, Kit, bake_ao, empty, export_glb,  # noqa: E402
                    paint_material, reset_scene, to_blender)

OUT = os.path.join(os.path.dirname(__file__), "out", "crane.glb")
MAST_X, SLEW_Y = -6.2, 3.6  # MAST_X is also in src/scene/layout.js
RING_R, RING_INNER, RING_DEPTH = 1.0, 0.56, 0.6
# Everything below is in Slew space unless it says otherwise.
TROLLEY_Y = 0.45
REACH_START, REACH_END = 4.2, -MAST_X
HOOK_HIGH, HOOK_LOW, HOOK_AFTER = -0.2, -1.3, -0.45
HOOK_TO_RING = 2.3  # hook origin down to the ring's centre while it is slung
CABLE_TOP = 0.3 - TROLLEY_Y  # in Trolley space
FRAMES = {"start": 0, "hoist": 24, "over": 56, "placed": 80, "end": 96}

scene = reset_scene("CraneLift")
scene.frame_start, scene.frame_end = FRAMES["start"], FRAMES["end"]
root = empty("Crane")


def lattice(kit, base, top, half, leg, brace):
    """A square lattice tower between two heights, centred on the Y axis of its origin."""
    corners = [(-half, -half), (half, -half), (half, half), (-half, half)]
    for x, z in corners:
        kit.beam((x, base, z), (x, top, z), leg, YELLOW)
    bays = round((top - base) / (half * 2))
    step = (top - base) / bays
    for bay in range(bays):
        y0, y1 = base + bay * step, base + (bay + 1) * step
        for side in range(4):
            a, b = corners[side], corners[(side + 1) % 4]
            kit.beam((a[0], y1, a[1]), (b[0], y1, b[1]), brace, YELLOW, caps=False)
            lo, hi = (a, b) if (bay + side) % 2 == 0 else (b, a)
            kit.beam((lo[0], y0, lo[1]), (hi[0], y1, hi[1]), brace, YELLOW, caps=False)


# Mast: fixed, from a concrete footing on the ground up to the slewing ring.
mast = Kit()
mast.box((-1.6, GROUND_Y, -1.6), (1.6, GROUND_Y + 0.5, 1.6), CONCRETE)
lattice(mast, GROUND_Y + 0.5, SLEW_Y - 0.25, 0.6, 0.13, 0.07)
mast.box((-0.8, SLEW_Y - 0.25, -0.8), (0.8, SLEW_Y, 0.8), INK)
mast_obj = mast.build("Mast", origin=(MAST_X, 0, 0), parent=root)

slew = empty("Slew", origin=(MAST_X, SLEW_Y, 0), parent=root)

# Jib: everything that turns. Triangular truss forward, a deck with counterweights behind.
jib = Kit()
jib.box((-0.75, 0, -0.75), (0.75, 0.45, 0.75), YELLOW)
BOTTOM, TOP, HALF = 0.6, 1.5, 0.45
TIP, TAIL = 10.5, -3.8
for z in (-HALF, HALF):
    jib.beam((0, BOTTOM, z), (TIP, BOTTOM, z), 0.12, YELLOW)
    jib.beam((TAIL, BOTTOM, z), (0, BOTTOM, z), 0.12, YELLOW)
jib.beam((0.4, TOP, 0), (TIP - 0.6, TOP, 0), 0.12, YELLOW)
jib.beam((TIP - 0.6, TOP, 0), (TIP, BOTTOM, -HALF), 0.07, YELLOW, caps=False)
jib.beam((TIP - 0.6, TOP, 0), (TIP, BOTTOM, HALF), 0.07, YELLOW, caps=False)
BAYS = 10
BAY = (TIP - 0.8) / BAYS
for bay in range(BAYS):
    x0, x1 = bay * BAY + 0.2, (bay + 1) * BAY + 0.2
    mid = (x0 + x1) / 2
    jib.beam((x0, BOTTOM, -HALF), (x0, BOTTOM, HALF), 0.06, YELLOW, caps=False)
    for z in (-HALF, HALF):
        jib.beam((x0, BOTTOM, z), (mid, TOP, 0), 0.06, YELLOW, caps=False)
        jib.beam((mid, TOP, 0), (x1, BOTTOM, z), 0.06, YELLOW, caps=False)
jib.box((TAIL, BOTTOM - 0.06, -HALF), (-0.75, BOTTOM + 0.02, HALF), STEEL)
for x in (-3.7, -3.0, -2.3):
    jib.box((x, BOTTOM - 0.95, -0.5), (x + 0.6, BOTTOM - 0.06, 0.5), CONCRETE)
# Tower head with the two pendant ties.
HEAD = 3.3
for z in (-0.3, 0.3):
    jib.beam((-0.35, 0.45, z), (0, HEAD, 0), 0.1, YELLOW)
    jib.beam((0.35, 0.45, z), (0, HEAD, 0), 0.1, YELLOW)
jib.beam((0, HEAD, 0), (7.3, TOP, 0), 0.045, INK, caps=False)
jib.beam((0, HEAD, 0), (TAIL + 0.3, BOTTOM, 0), 0.045, INK, caps=False)
# Cab on the viewer's side, glass to the front.
jib.box((0.25, -0.75, 0.8), (1.45, 0.35, 1.75), YELLOW)
jib.box((0.6, -0.45, 1.75), (1.47, 0.25, 1.77), GLASS)
jib.box((1.45, -0.45, 0.95), (1.47, 0.25, 1.6), GLASS)
jib_obj = jib.build("Jib", parent=slew)

trolley_kit = Kit()
trolley_kit.box((-0.35, -0.12, -0.5), (0.35, 0.06, 0.5), INK)
trolley = trolley_kit.build("Trolley", origin=(REACH_START, TROLLEY_Y, 0), parent=slew)

# One metre of twin cable hanging from the trolley; the clip scales it to reach the hook.
cable_kit = Kit()
for z in (-0.07, 0.07):
    cable_kit.beam((0, 0, z), (0, -1, z), 0.03, INK, caps=False)
cable = cable_kit.build("Cable", origin=(0, CABLE_TOP, 0), parent=trolley)

hook_kit = Kit()
hook_kit.box((-0.2, -0.42, -0.13), (0.2, 0, 0.13), YELLOW)
hook_kit.box((-0.2, -0.3, -0.135), (0.2, -0.2, 0.135), INK)
hook_kit.box((-0.06, -0.62, -0.06), (0.06, -0.42, 0.06), INK)
LUG_X = 0.5
LUG_Y = -HOOK_TO_RING + math.sqrt(RING_R**2 - LUG_X**2)
for x in (-LUG_X, LUG_X):
    hook_kit.beam((0, -0.6, 0), (x, LUG_Y + 0.08, 0), 0.04, INK, caps=False)
hook = hook_kit.build("Hook", origin=(0, HOOK_HIGH - TROLLEY_Y, 0), parent=trolley)

# The ring: the O of the wordmark. Its axis points at the viewer.
ring_kit = Kit()
SEGMENTS = 64
front, back = RING_DEPTH / 2, -RING_DEPTH / 2
for i in range(SEGMENTS):
    a0, a1 = (math.tau * i / SEGMENTS, math.tau * (i + 1) / SEGMENTS)
    c0, s0, c1, s1 = math.cos(a0), math.sin(a0), math.cos(a1), math.sin(a1)
    R, r = RING_R, RING_INNER
    ring_kit.quad((R * c0, R * s0, back), (R * c1, R * s1, back), (R * c1, R * s1, front), (R * c0, R * s0, front), CONCRETE, True)
    ring_kit.quad((r * c1, r * s1, back), (r * c0, r * s0, back), (r * c0, r * s0, front), (r * c1, r * s1, front), CONCRETE, True)
    ring_kit.quad((r * c0, r * s0, front), (R * c0, R * s0, front), (R * c1, R * s1, front), (r * c1, r * s1, front), CONCRETE)
    ring_kit.quad((r * c1, r * s1, back), (R * c1, R * s1, back), (R * c0, R * s0, back), (r * c0, r * s0, back), CONCRETE)
ring = ring_kit.build("Ring", origin=(REACH_START, HOOK_HIGH - HOOK_TO_RING, 0), parent=slew, smooth_angle=40)


def key(obj, path, index, frames_values):
    for frame, value in frames_values:
        target = getattr(obj, path)
        target[index] = value
        obj.keyframe_insert(data_path=path, index=index, frame=frame)


F = FRAMES
# Blender axes: x along the jib, z up. The jib starts swung away from the viewer, behind the
# wordmark, and comes round to the right.
slew.rotation_mode = "XYZ"
key(slew, "rotation_euler", 2, [(F["start"], math.radians(60)), (F["over"], 0.0)])
key(trolley, "location", 0, [(F["start"], REACH_START), (F["over"], REACH_END)])
key(ring, "location", 0, [(F["start"], REACH_START), (F["over"], REACH_END)])
hook_keys = [(F["start"], HOOK_HIGH), (F["hoist"], HOOK_HIGH), (F["placed"], HOOK_LOW), (F["end"], HOOK_AFTER)]
key(hook, "location", 2, [(f, y - TROLLEY_Y) for f, y in hook_keys])
key(cable, "scale", 2, [(f, (CABLE_TOP + TROLLEY_Y) - y) for f, y in hook_keys])
ring_keys = [(F["start"], HOOK_HIGH), (F["hoist"], HOOK_HIGH), (F["placed"], HOOK_LOW), (F["end"], HOOK_LOW)]
key(ring, "location", 2, [(f, y - HOOK_TO_RING) for f, y in ring_keys])

meshes = [mast_obj, jib_obj, trolley, cable, hook, ring]
paint_material(meshes)

# Occlusion is baked in the placed pose, with a throwaway ground under the footing.
scene.frame_set(F["placed"])
ground = Kit()
ground.quad((-40, GROUND_Y, 40), (40, GROUND_Y, 40), (40, GROUND_Y, -40), (-40, GROUND_Y, -40), CONCRETE)
ground_obj = ground.build("BakeGround")
bake_ao(meshes)
bpy.data.objects.remove(ground_obj)
scene.frame_set(F["start"])

os.makedirs(os.path.dirname(OUT), exist_ok=True)
export_glb(OUT, animated=True)
print("wrote", OUT, "ring ends at", tuple(round(v, 3) for v in to_blender((MAST_X + REACH_END, SLEW_Y + HOOK_LOW - HOOK_TO_RING, 0))))
