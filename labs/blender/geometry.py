"""Small mesh builder. Drawing coordinates are mm. Each part has its own local origin.
All output is ordinary editable Blender mesh data, with no external dependencies.
"""

import bpy
from math import sin, cos, pi
from mathutils import Vector

TAU = 2 * pi
U = 0.001
X, Y, Z = (Vector(p) for p in [(1, 0, 0), (0, 1, 0), (0, 0, 1)])

# sRGB paint chips, metalness, roughness
FINISH = {
    "Cast alloy": ("8c99a4", 0.56, 0.43),
    "Aluminum": ("c2cbd0", 0.74, 0.31),
    "Fin edge": ("dce3e5", 0.73, 0.29),
    "Steel": ("64717f", 0.78, 0.33),
    "Chromium": ("e3e8ed", 0.92, 0.185),
    "Nickel": ("a5abb0", 0.89, 0.25),
    "Forged steel": ("43505c", 0.82, 0.335),
    "Nitrided steel": ("303d4b", 0.74, 0.36),
    "Graphite": ("202832", 0.48, 0.4),
    "Hose": ("141921", 0.09, 0.55),
    "Vermilion": ("ca3023", 0.35, 0.285),
    "Red edge": ("f15332", 0.43, 0.255),
    "Oxide": ("831f16", 0.42, 0.325),
    "Section orange": ("ff692e", 0.32, 0.3),
    "Bronze": ("db974c", 0.74, 0.25),
    "Brass": ("f1bf66", 0.75, 0.24),
    "Exhaust": ("90735d", 0.78, 0.32),
    "Ceramic": ("efe8d6", 0.04, 0.27),
    "Cobalt": ("184b94", 0.43, 0.32),
    "Amber": ("ffb014", 0.24, 0.3),
    "Oil filter": ("f4f1e7", 0.24, 0.36),
    # Colours after Lycoming's product photo: dark grey castings, bright covers and tubes
    "Case grey": ("6b757e", 0.5, 0.42),
    "Barrel fin": ("4a545e", 0.7, 0.36),
    "Cover": ("d3d9dd", 0.85, 0.24),
    "Magneto": ("262d36", 0.4, 0.42),
    "Servo": ("a08f63", 0.62, 0.38),
}
MATS = {}
LAYERS = {}


def init_materials():
    for name, (hexval, m, r) in FINISH.items():
        col = [int(hexval[i : i + 2], 16) / 255 for i in range(0, 6, 2)]
        rgba = tuple(x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in col) + (1,)
        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        node = mat.node_tree.nodes.get("Principled BSDF")
        node.inputs["Base Color"].default_value = rgba
        node.inputs["Metallic"].default_value = m
        node.inputs["Roughness"].default_value = r
        mat.diffuse_color = rgba
        mat.metallic = m
        mat.roughness = r
        MATS[name] = mat


def layer(key):
    if key not in LAYERS:
        col = bpy.data.collections.new(key)
        bpy.context.scene.collection.children.link(col)
        LAYERS[key] = col
    return LAYERS[key]


def basis(axis):
    if isinstance(axis, str):
        return {"x": (X, Y, Z), "y": (Y, Z, X), "z": (Z, X, Y)}[axis]
    a = Vector(axis).normalized()
    b = Y if abs(a.y) < 0.85 else Z
    b = (b - a * b.dot(a)).normalized()
    return a, b, a.cross(b)


def circle(n):
    return [(cos(i * TAU / n), sin(i * TAU / n)) for i in range(n)]


def rounded(w, h, r, n=5):
    r = min(r, w * 0.499, h * 0.499)
    return [
        (
            sx * (w / 2 - r) + r * cos((k + j / n) * pi / 2),
            sy * (h / 2 - r) + r * sin((k + j / n) * pi / 2),
        )
        for k, (sx, sy) in enumerate(((1, 1), (-1, 1), (-1, -1), (1, -1)))
        for j in range(n + 1)
    ]


class Part:
    def __init__(self, name, layer_name, role, cylinder=0, side=1):
        self.name = name
        self.layer = layer_name
        self.role = role
        self.cyl = cylinder
        self.side = side
        self.verts = []
        self.faces = []
        self.indices = []
        self.smooth = []
        self.mats = []

    def loop(self, coords):
        start = len(self.verts)
        self.verts.extend(coords)
        return list(range(start, len(self.verts)))

    def face(self, indices, mat, smooth=False):
        if mat not in self.mats:
            self.mats.append(mat)
        self.faces.append(indices)
        self.indices.append(self.mats.index(mat))
        self.smooth.append(smooth)

    def link(self, a, b, mat, smooth=True, closed=True):
        for j in range(0 if closed else 1, len(a)):
            self.face((a[j - 1], a[j], b[j], b[j - 1]), mat, smooth)

    def wheel(self, c, axis, profile, mat, n=32, arc=None, cut="Section orange", smooth=True):
        """Revolve a closed profile [(axial, radius)...] CCW as viewed along -tangent.
        Start on the outside at minimum axial, move forward, return on the inside.
        """
        a, b, d = basis(axis)
        c = Vector(c)
        directions = (
            [b * u + d * v for (u, v) in circle(n)]
            if arc is None
            else [
                b * cos(arc[0] + (arc[1] - arc[0]) * i / n) + d * sin(arc[0] + (arc[1] - arc[0]) * i / n)
                for i in range(n + 1)
            ]
        )
        rings = []
        for h, r in profile:
            rings.append(self.loop([c + a * h + rad * r for rad in directions]))
        for k, row in enumerate(rings):
            self.link(
                rings[k - 1],
                row,
                mat,
                smooth and abs(profile[k][0] - profile[k - 1][0]) > 0.0001,
                arc is None,
            )
        if arc is not None:
            self.face([row[0] for row in rings], cut)
            self.face([row[-1] for row in rings][::-1], cut)

    def tube(self, c, axis, r, length, mat, n=32, inner=0, bevel=0, arc=None, cut="Section orange"):
        h = length / 2
        e = min(h * 0.8, (r - inner) * 0.45, bevel)
        if inner > 0 or arc:
            ir = max(0.01, inner)
            prof = (
                [
                    (-h + e, r),
                    (h - e, r),
                    (h, r - e),
                    (h, ir + e),
                    (h - e, ir),
                    (-h + e, ir),
                    (-h, ir + e),
                    (-h, r - e),
                ]
                if e
                else [(-h, r), (h, r), (h, ir), (-h, ir)]
            )
            self.wheel(c, axis, prof, mat, n, arc, cut, n >= 12)
        else:
            self.solid(c, axis, circle(n), length, mat, e, n >= 12, r)

    def solid(self, c, axis, outline, length, mat, e=0, smooth=False, scale=1):
        a, b, d = basis(axis)
        c = Vector(c)
        h = length / 2
        e = min(e, h * 0.95)
        radial = [(b * u + d * v) * scale for u, v in outline]
        # Convex caps are planar. Keep the two end faces flat shaded.
        rows = [(-h, 0), (h, 0)] if not e else [(-h, e), (-h + e, 0), (h - e, 0), (h, e)]
        rings = [
            self.loop([c + a * x + p - p.normalized() * inset for p in radial]) for x, inset in rows
        ]
        self.face(rings[0][::-1], mat)
        for i in range(1, len(rings)):
            self.link(rings[i - 1], rings[i], mat, smooth)
        self.face(rings[-1], mat)

    def block(self, c, size, mat, r=2, e=1, axis="z"):
        w, h, t = {"x": (size[1], size[2], size[0]), "y": (size[2], size[0], size[1]), "z": size}[axis]
        self.solid(c, axis, rounded(w, h, r, 4), t, mat, e)

    def bar(self, p, q, r, mat, n=16, inner=0, e=0):
        p, q = Vector(p), Vector(q)
        self.tube((p + q) * 0.5, q - p, r, (p - q).length, mat, n, inner, e)

    def hose(self, points, r, mat, n=10, steps=5):
        # Catmull-Rom interpolation and parallel-transported cross sections
        p = [Vector(v) for v in points]
        p = [p[0] * 2 - p[1]] + p + [p[-1] * 2 - p[-2]]
        path = []
        for i in range(1, len(p) - 2):
            a, b, c, d = p[i - 1 : i + 3]
            for j in range(steps):
                t = j / steps
                path.append(
                    0.5
                    * (
                        2 * b
                        + (c - a) * t
                        + (2 * a - 5 * b + 4 * c - d) * t * t
                        + (-a + 3 * b - 3 * c + d) * t**3
                    )
                )
        path.append(p[-2])
        prev = None
        for i, center in enumerate(path):
            a = (path[min(i + 1, len(path) - 1)] - path[max(i - 1, 0)]).normalized()
            if i == 0:
                b = basis(a)[1]
            b = (b - a * b.dot(a)).normalized()
            d = a.cross(b)
            row = self.loop([center + (b * u + d * v) * r for u, v in circle(n)])
            if prev is not None:
                self.link(prev, row, mat)
            else:
                self.face(row[::-1], mat)
            prev = row
        self.face(prev, mat)

    def bolt(self, c, axis, r=5, mat="Nickel", sgn=1):
        a = basis(axis)[0] * sgn
        c = Vector(c)
        self.tube(c + a * r * 0.12, axis, r * 1.27, 0.24 * r, "Forged steel", 12)
        self.tube(c + a * r * 0.65, axis, r, 0.92 * r, mat, 6, bevel=r * 0.12)
        self.tube(c + a * r * 1.13, axis, r * 0.48, r * 0.075, "Steel", 10)

    def gear(self, c, axis, r, teeth, t, mat, bore, phase=0):
        a, b, d = basis(axis)
        c = Vector(c)
        pitch = TAU / teeth
        m = 2 * r / teeth
        outline = [
            (phase + pitch * (i + u), r + m * dr)
            for i in range(teeth)
            for u, dr in [(-0.35, -1.2), (-0.15, 0.96), (0.15, 0.96), (0.35, -1.2)]
        ]
        dirs = [b * cos(u) + d * sin(u) for u, rad in outline]
        outer = [v * rr for v, (_, rr) in zip(dirs, outline)]
        inner = [v * bore for v in dirs]
        rings = [
            self.loop([c + a * z + v for v in row])
            for z, row in [(-t / 2, outer), (t / 2, outer), (t / 2, inner), (-t / 2, inner)]
        ]
        for j, row in enumerate(rings):
            self.link(rings[j - 1], row, mat, j == 3)

    def finish(self, location=(0, 0, 0)):
        mesh = bpy.data.meshes.new(self.name)
        mesh.from_pydata(
            [(self.side * x * U, y * U, z * U) for x, y, z in self.verts],
            [],
            self.faces if self.side == 1 else [f[::-1] for f in self.faces],
        )
        for name in self.mats:
            mesh.materials.append(MATS[name])
        mesh.polygons.foreach_set("material_index", self.indices)
        mesh.polygons.foreach_set("use_smooth", self.smooth)
        mesh.update()
        obj = bpy.data.objects.new(self.name, mesh)
        layer(self.layer).objects.link(obj)
        obj.location = Vector(location) * U
        obj["layer"] = self.layer
        obj["role"] = self.role
        obj["cylinder"] = self.cyl
        return obj
