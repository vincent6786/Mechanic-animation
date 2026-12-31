"""Second half of overlap.cjs: measures how deep the parts of a scene sit in each other.

    blender -b --factory-startup -P tools/overlap.py -- [--least 2] [--only regex] out/*.scene

One line per pair: depth of the deepest point, share of the smaller part inside the other, number of triangles that
cut the other surface with the middle of the cuts, place of the deepest point, names. No cuts: one part encloses the
other, as a cowling does with an engine.
Lengths in millimetres (scenes in metres are converted). A bolt in its flange is an overlap too, so read the
list with the part names in mind. A point is inside when rays in three directions agree.
"""
import json
import re
import struct
import sys
from os.path import basename

import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

args = sys.argv[sys.argv.index("--") + 1 :]
least, only = 2.0, None
while args and args[0].startswith("--"):
    if args[0] == "--least":
        least = float(args[1])
    else:
        only = re.compile(args[1])
    args = args[2:]
WAYS = [Vector(v).normalized() for v in [(0.31, 0.83, 0.47), (-0.72, 0.18, -0.67), (0.55, -0.6, 0.58)]]


def owner(chain):
    named = [c for c in chain if "(" in c]
    if not named:
        return "/".join(re.sub(r"_\d+$", "", c) for c in chain[-2:]) or "?"
    name, key = named[-1][:-1].split("(", 1)
    return key if not name or re.fullmatch(re.escape(key) + r"_\d+", name) else name + "(" + key + ")"


def load(file):
    d = open(file, "rb").read()
    k = struct.unpack("<I", d[:4])[0]
    head = json.loads(d[4 : 4 + k])
    d = d[4 + k :]
    parts = {}
    for m in head["parts"]:
        p = np.frombuffer(d, "<f4", m["np"], m["p"]).reshape(-1, 3).astype(float)
        i = np.frombuffer(d, "<u4", m["ni"], m["i"]).reshape(-1, 3).astype(int)
        parts.setdefault(owner(m["chain"]), []).append((p, i))
    out = {}
    for name, list_ in parts.items():
        n, v, t = 0, [], []
        for p, i in list_:
            v.append(p)
            t.append(i + n)
            n += len(p)
        out[name] = [np.concatenate(v), np.concatenate(t)]
    size = np.max([np.ptp(v, axis=0).max() for v, _ in out.values()])
    if size < 60:
        for p in out.values():
            p[0] = p[0] * 1000
    return head["name"], out


def inside(tree, p, reach):
    votes = 0
    for way in WAYS:
        o, n = Vector(p), 0
        for _ in range(60):
            hit, normal, _, _ = tree.ray_cast(o, way, reach)
            if hit is None:
                break
            n += 1 if normal.dot(way) > 0 else -1
            o = hit + way * 0.002
        votes += n > 0
    return votes == 3


def samples(v, t, hits):
    """Corners and a grid of inner points of the triangles that cut the other part."""
    c = v[t[hits]]
    pts = [c.reshape(-1, 3)]
    for a, b in [(1 / 3, 1 / 3), (0.6, 0.2), (0.2, 0.6), (0.2, 0.2), (0.5, 0.5), (0, 0.5), (0.5, 0)]:
        pts.append(c[:, 0] + a * (c[:, 1] - c[:, 0]) + b * (c[:, 2] - c[:, 0]))
    return np.unique(np.round(np.concatenate(pts), 3), axis=0)


def deepest(a, b, hits, low, high):
    """Points of a in b."""
    v, t, _ = a
    near = v[((v > low - 0.01) & (v < high + 0.01)).all(axis=1)]
    pts = np.concatenate([near, samples(v, t, hits)])
    pts = np.unique(np.round(pts, 2), axis=0)
    if len(pts) > 1500:
        pts = pts[np.random.default_rng(1).choice(len(pts), 1500, replace=False)]
    best, place, n = 0, None, 0
    reach = float(np.ptp(b[0], axis=0).sum()) + 10
    for p in pts:
        _, _, _, d = b[2].find_nearest(p)
        if d is None or d < 0.05:
            continue
        if inside(b[2], p, reach):
            n += 1
            if d > best:
                best, place = d, p
    return best, place, n / max(1, len(np.unique(np.round(v, 2), axis=0)))


for file in args:
    name, parts = load(file)
    for p in parts.values():
        area = np.linalg.norm(np.cross(p[0][p[1][:, 1]] - p[0][p[1][:, 0]], p[0][p[1][:, 2]] - p[0][p[1][:, 0]]), axis=1)
        p[1] = p[1][area > 1e-7]
        p.append(BVHTree.FromPolygons(p[0].tolist(), p[1].tolist(), all_triangles=True))
    names, rows = sorted(parts), []
    for i, x in enumerate(names):
        for y in names[i + 1 :]:
            if only and not (only.search(x) or only.search(y)):
                continue
            a, b = parts[x], parts[y]
            low = np.maximum(a[0].min(axis=0), b[0].min(axis=0))
            high = np.minimum(a[0].max(axis=0), b[0].max(axis=0))
            if (high - low < 0.2).any():
                continue
            pairs = a[2].overlap(b[2])
            hits = np.array(pairs, int).reshape(-1, 2)
            one = deepest(a, b, np.unique(hits[:, 0]), low, high)
            two = deepest(b, a, np.unique(hits[:, 1]), low, high)
            depth, place, _ = max(one, two, key=lambda r: r[0])
            if depth >= least:
                cut = np.unique(hits[:, 0]) if len(hits) else []
                spot = a[0][a[1][cut]].mean(axis=(0, 1)) if len(cut) else place
                rows.append((depth, max(one[2], two[2]), place, x, y, len(cut), spot))
    print("==", name, len(parts), "parts", len(rows), "pairs deeper than", least)
    say = lambda p: ", ".join("%.0f" % c for c in p)
    for depth, share, place, x, y, cuts, spot in sorted(rows, key=lambda r: -r[0]):
        print("%6.1f mm %4.0f%% %5d cuts [%s]  (%s)  %s × %s" % (depth, 100 * share, cuts, say(spot), say(place), x, y))
