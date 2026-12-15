"""Build the coffee study in Blender and export its ray-tracing meshes.

blender --background --factory-startup --python-exit-code 1 --python tools/coffee.py

All measurements use the same scale as the orthographic drawing. Profiles
run from the underside out and up, then down the inside of each vessel.
"""
import json
from math import cos, sin, radians, pi, hypot, tau, copysign
from pathlib import Path

import bpy
import bmesh

bpy.ops.wm.read_factory_settings(use_empty=True)
objects = []


def make(name, material, center, rings, loop=False):
    """Stitch lathe or swept rings, collapsing the two poles to triangles."""
    points, rows, faces = [], [], []
    for ring in rings:
        rows.append(list(range(len(points), len(points) + len(ring))))
        points.extend(ring)
    for a, b in zip(rows, rows[1:] + (rows[:1] if loop else [])):
        for i in range(max(len(a), len(b))):
            quad = (a[i % len(a)], a[(i + 1) % len(a)],
                    b[(i + 1) % len(b)], b[i % len(b)])
            faces.append(tuple(dict.fromkeys(quad)))

    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    for p in mesh.polygons:
        p.use_smooth = True
    mesh.set_sharp_from_angle(angle=radians(55))
    check = bmesh.new()
    check.from_mesh(mesh)
    assert all(e.is_contiguous for e in check.edges), name
    assert check.calc_volume(signed=True) > 0, name
    check.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(obj)
    obj.location = (center[0], -center[1], 0)
    obj.data.materials.append(bpy.data.materials.get(material) or bpy.data.materials.new(material))
    objects.append(obj)
    return mesh


def spin(name, material, center, profile, steps=64, warp=None):
    rings = []
    for i, (radius, height) in enumerate(profile):
        ring = []
        for j in range(steps if radius else 1):
            t = j * tau / steps
            r, h = warp(i, radius, height, t) if warp else (radius, height)
            ring.append((r * cos(t), r * sin(t), h))
        rings.append(ring)
    return make(name, material, center, rings, loop=profile[0][0] != 0)


def handle(name, material, center, yaw, path, ribbon=False):
    # A round ceramic grip and a flatter ribbon of glass share the sweep.
    # The broad faces of the ribbon meet on softly rolled long edges.
    def section(t):
        def curve(x):
            return copysign(abs(x) ** .43, x) if ribbon else x
        return curve(cos(t)), curve(sin(t))

    sides = 20 if ribbon else 14
    contour = [section(j * tau / sides) for j in range(sides)]
    rings = []
    smooth = [path[0]]
    for i in range(1, len(path) - 2):
        a, b, c, d = path[max(1, i-1)], path[i], path[i+1], path[min(len(path)-2, i+2)]
        smooth.extend((b, tuple((-w + 9*x + 9*y - z) / 16 for w, x, y, z in zip(a, b, c, d))))
    path = smooth + path[-2:]
    for i, (x, h, depth, width) in enumerate(path):
        x0, h0 = path[max(i - 1, 0)][:2]
        x1, h1 = path[min(i + 1, len(path) - 1)][:2]
        dx, dh = x1 - x0, h1 - h0
        length = hypot(dx, dh)
        ring = []
        for lateral, across in contour if depth else [(0, 0)]:
            u = x + depth * lateral * dh / length
            v = width * across
            ring.append((u * cos(yaw) - v * sin(yaw), u * sin(yaw) + v * cos(yaw),
                         h - depth * lateral * dx / length))
        rings.append(ring)
    make(name, material, center, rings)


pot = (-383, 66)
bottle = (-112, -24)
cup = (-117, 270)
glass = (247, 204)


def pouring_pot():
    # Each row gives the radius, height and reach of the pouring channel.
    # Roll the outside over the lip, then return along the inside of the
    # trough. The tip turns up just enough to clear the brass collar.
    profile = [
        (0, 1.5, 0), (92, 1.5, 0), (99, 0, 0), (115, 0, 0), (128, 5, 0),
        (134, 12, 0), (135, 21, 0), (111, 140, 0), (94, 158, 0), (90, 170, 0),
        (90, 202, 0), (90, 206, 7), (90.6, 209, 17), (91, 212, 28),
        (92, 214, 35), (93.5, 216, 39), (94, 218, 40.5), (94, 220, 40.5),
        (93, 221.6, 40), (91.4, 222.6, 39.5), (89.4, 222.6, 39),
        (87.7, 221.6, 38.5), (87, 220, 38), (86.7, 218, 36),
        (86.4, 216, 31), (86.2, 213, 22), (86, 210, 11), (86, 206, 0),
        (86, 168, 0), (90, 156, 0), (107, 138, 0), (130, 21, 0),
        (129, 14, 0), (121, 9, 0), (107, 7, 0), (0, 7, 0)
    ]
    # Concentrate extra angular samples along the spout. The round
    # body stays aligned with the 64-sided liquid volume.
    angles = []
    for j in range(64):
        count = 4 if 30 <= j < 42 else 1
        angles.extend((j + i/count) * tau/64 for i in range(count))
    rings = []
    for radius, height, reach in profile:
        ring = []
        for t in angles if radius else [0]:
            a = min(1, abs(t - 36*tau/64) / .54)
            flare = (1-a)**2 * (1+2*a)
            r = radius + reach * flare
            ring.append((r*cos(t), r*sin(t), height + .12*reach*flare))
        rings.append(ring)
    make('Pouring pot', 'glass', pot, rings)


pouring_pot()
spin('Brew', 'coffee', pot, [
    (0, 6.4), (107, 6.4), (121.5, 8.4), (129.6, 13.8), (130.7, 21),
    (118.1, 86), (114, 85), (0, 85)
])
spin('Brass collar', 'brass', pot, [
    (89, 166), (94.5, 166), (94.5, 210), (89, 210)
])
spin('Copper lid', 'copper', pot, [
    (0, 209), (92, 209), (95, 212), (95, 230), (92, 233), (0, 234)
])
spin('Finial stem', 'brass', pot, [
    (0, 233), (11, 233), (14, 273), (0, 273)
], steps=32)
spin('Finial', 'brass', pot, [
    (0, 271), (39, 271), (43, 273), (43, 278), (39, 281), (0, 281)
], steps=48)
# The grip rises from a flared weld on the glass, flattens through
# the long outside curve and returns in a short shelf under the lid.
handle('Pot handle', 'glass', pot, radians(6), [
    (117.5, 68, 0, 0), (120, 68.5, 10.8, 19.5), (125.5, 70, 11.5, 20),
    (132, 73, 10, 18), (142, 81, 8.5, 16.5), (151.5, 93, 8, 16.5),
    (158, 108, 8, 17), (162, 126, 8.3, 18), (162.8, 143, 8.6, 18.7),
    (160.4, 161, 8.7, 19), (155, 179, 8.3, 19.5), (148, 194, 7.5, 20),
    (140.5, 204.5, 6.4, 20.5), (133, 210, 5.6, 21), (125, 212, 5.2, 21.5),
    (114, 212.5, 5, 22), (100, 212.5, 5.3, 23), (90, 212.5, 6.5, 24),
    (87, 212.5, 0, 0)
], ribbon=True)

spin('Bottle', 'glass', bottle, [
    (0, 3), (44, 3), (54, 0), (62, 0), (68, 4), (70, 13), (70, 143),
    (68, 161), (62, 175), (43, 203), (34, 219), (30, 240), (30, 267),
    (34, 272), (34, 277), (30, 282), (30, 297), (33, 303), (32, 309),
    (26, 311), (23, 308), (24, 297), (25, 242), (29, 218), (39, 200),
    (58, 172), (64, 157), (66, 141), (66, 16), (62, 10), (43, 9), (0, 15)
], steps=56)
spin('Stopper', 'cork', bottle, [
    (0, 289), (20, 289), (23, 292), (24, 307), (34, 337), (32, 342), (0, 342)
], steps=40)

# Thin paper wraps part of the bottle's cylindrical body.
def bottle_label():
    start, end = radians(226), radians(286)
    steps = 16
    def point(r, h, t):
        return (r*cos(t), r*sin(t), h)

    rings = [[point(70.3, 58, start)]]
    for step in range(steps + 1):
        u = step / steps
        t = start + (end - start) * u
        low = 23 + 2*sin(pi*u)
        high = 94 + 1.8*sin(pi*u)
        rings.append([point(r, h, t) for r, h in [
            (70.13, low), (70.13, high), (70.48, high), (70.48, low)
        ]])
    rings.append([point(70.3, 58, end)])
    make('Bottle label', 'label', bottle, rings)


bottle_label()
spin('Saucer', 'ceramic', cup, [
    (0, 4), (123, 4), (126, 0), (135, 0), (137, 4), (151, 6),
    (173, 15), (185, 25), (185, 30), (181, 32), (167, 26), (147, 20),
    (101, 14), (72, 14), (61, 11), (0, 11)
], steps=72)
spin('Cup', 'ceramic', cup, [
    (0, 6), (41, 6), (43, 0), (50, 0), (53, 3), (51, 12),
    # Carry the taper from the foot right up to the rolled rim.
    (60, 18), (68, 27), (74, 38), (78, 50), (82, 66),
    (86, 85), (90.5, 109), (95.6, 137),
    (96, 140), (95.5, 142.7), (94, 144.8), (91.5, 145.9),
    (87, 146), (84, 146), (82.5, 145), (81.5, 142),
    (76, 110), (71.5, 85), (67.5, 65), (63.5, 51),
    (59, 40), (52, 31), (42, 25), (32, 22), (0, 22)
], steps=72)
handle('Cup handle', 'ceramic', cup, radians(6), [
    (64, 29, 0, 0), (67, 30, 9, 12), (85, 36, 8, 10), (106, 43, 8, 11),
    (124, 53, 9, 12), (139, 67, 10, 13), (145, 83, 11, 13), (143, 100, 11, 13),
    (135, 112, 11, 14), (123, 118, 10, 13), (111, 118, 10, 13),
    (98, 114, 11, 14), (87, 108, 11, 15), (85, 108, 0, 0)
])
spin('Espresso', 'coffee', cup, [
    (0, 20), (33, 20), (43, 24), (53, 30), (60, 39), (64.5, 51),
    (68.5, 65), (72.5, 85), (77, 110), (77.5, 115), (73, 113), (0, 113)
])

# Each flute runs from one rounded point to the next. At the contact
# edge the middle of a flute sits well inside the chord joining the tips.
# The scoops get shallower as the wall meets the round water chamber.
facets, glass_steps = 6, 120
# (tip radius, height, radius at the middle of the scoop, arch rise)
foot = [
    (0, 1, 0, 0), (59, 0, 45, 0), (67, 0, 50, 0),
    (69, 1, 51.5, 0), (70, 4, 52.5, 0),
    (74, 26, 60.5, 5.5), (75.5, 34, 64, 2),
]
arch_ring = len(foot)


def flutes(i, r, h, t):
    if i == 0 or i > arch_ring + 2:
        return r, h
    half = pi / facets
    a = t % (2 * half) - half
    arch = max(0, cos(a * facets / 2)) ** .7
    cut = (1 - cos(half) / cos(a)) / (1 - cos(half))
    # Round the points with a short parabolic blend tangent to each
    # adjacent scoop. Leave the central portion of the cut hollow.
    blend = .25
    weight = (cut**2 / (2*blend) if cut < blend else cut - blend/2) / (1 - blend/2)
    if i < arch_ring:
        # The top of the heavy foot follows the curve of its contact
        # edge. This small change of slope catches a line of light.
        _, _, middle, rise = foot[i]
        return r + (middle - r) * weight, h + rise * arch
    # Lift the crease at the centre of the panel, then blend it out.
    depth = (8.3, 3.7, .7)[i - arch_ring]
    return r + 3.7 * arch - depth * weight, h + 22 * arch


tumbler = spin('Tumbler', 'glass', glass, [
    *(ring[:2] for ring in foot),
    (87.5, 100), (88.5, 106), (89.7, 113), (94, 139),
    # A rounded nine-unit lip, adding glass only on the outside.
    (105, 205), (105, 207), (104.6, 208.7), (103.5, 210),
    (101.8, 210.8), (100.5, 211), (99, 211), (97, 210),
    (96, 207), (60, 34), (56, 28), (48, 25), (0, 25)
], steps=glass_steps, warp=flutes)
# Both arches catch the pen. The vertical ridges stay softly rounded.
for edge in tumbler.edges:
    a, b = sorted(edge.vertices)
    ring = (a - 1) // glass_steps + 1
    if ring in (arch_ring - 2, arch_ring) and b <= ring * glass_steps:
        edge.use_edge_sharp = True

spin('Water', 'water', glass, [
    (0, 24.4), (48, 24.4), (56.6, 27.6), (60.6, 34), (90.2, 176), (85, 174), (0, 174)
], steps=60)


def export(obj):
    # Blender Z-up to Three Y-up. Duplicate vertices only at sharp edges.
    def xyz(v):
        return tuple(round(x, 3) or 0 for x in (v.x, v.z, -v.y))

    mesh = obj.data
    indices, positions, normals, seen = [], [], [], {}
    mesh.calc_loop_triangles()
    for tri in mesh.loop_triangles:
        for vertex, loop in zip(tri.vertices, tri.loops):
            n = xyz(mesh.corner_normals[loop].vector)
            key = vertex, n
            if key not in seen:
                seen[key] = len(seen)
                positions.extend(xyz(mesh.vertices[vertex].co + obj.location))
                normals.extend(n)
            indices.append(seen[key])
    return dict(name=obj.name, material=obj.data.materials[0].name, pivot=xyz(obj.location),
                positions=positions, normals=normals, indices=indices)


output = Path(__file__).resolve().parents[1] / 'src' / 'coffee-model.json'
meshes = [export(obj) for obj in objects]
output.write_text(json.dumps(meshes, separators=(',', ':')) + '\n')
print(len(objects), 'meshes,', sum(len(m['indices']) // 3 for m in meshes), 'triangles')
