"""Title, live readouts, world-projected callouts, schematic blade section and chapter captions."""

import sys, json, io, argparse
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image, ImageDraw, ImageFont
from pathlib import Path
from functools import lru_cache
from math import cos, sin, pi, radians

sys.path.insert(0, "propeller/model")
from program import program

back = (11, 26, 38)
color = {
    "white": "#f1f5f8",
    "gray": "#9eb6c7",
    "mint": "#6ae5d4",
    "amber": "#ffb047",
    "cyan": "#61d9ff",
    "blue": "#84aafa",
    "edge": "#314655",
}


@lru_cache(None)
def font_data(typ):
    filename = (
        "@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-500-normal.woff2"
        if typ == "mono"
        else "@fontsource-variable/inter/files/inter-latin-wght-normal.woff2"
    )
    face = TTFont(Path("node_modules") / filename)
    if typ != "mono":
        face = instantiateVariableFont(face, {"wght": 700 if typ == "bold" else 400}, inplace=True)
    buf = io.BytesIO()
    face.flavor = None
    face.save(buf)
    return buf.getvalue()


@lru_cache(None)
def font(size, typ):
    return ImageFont.truetype(io.BytesIO(font_data(typ)), size)


def render(i, source, denoise):
    t = max(0, (i - 60) / 24)
    pitch, err, cmd, rpm = program(t)
    scene = Image.open(source / ("%04d.png" % i)).convert("RGB")
    if denoise:
        import numpy as np
        import pyoidn

        raw = np.asarray(scene, dtype=np.float32) / 255
        clean = pyoidn.denoise(raw, quality="balanced")
        scene = Image.fromarray(np.uint8(np.clip(np.rint((clean * 0.975 + 0.025 * raw) * 255), 0, 255)))
    im = Image.new("RGB", (1440, 900), back)
    im.paste(scene, (168 if i >= 60 else -161, 92 if i >= 60 else 141))
    d = ImageDraw.Draw(im)

    def txt(x, y, s, size, col="white", typ="regular", anchor="lm"):
        d.text((x, y), s, font=font(size, typ), fill=color.get(col, col), anchor=anchor)

    def line(points, col="edge", w=2):
        d.line(points, fill=color.get(col, col), width=w, joint="curve")

    def dot(x, y, r, col):
        d.ellipse((x - r, y - r, x + r, y + r), fill=color.get(col, col))

    def header(topic):
        txt(42, 43, "DA40-180", 29, "white", "bold")
        line([(215, 27), (215, 60)], "edge", 2)
        txt(242, 44, topic, 18, "mint", "mono")
        line([(42, 88), (1398, 88)], "edge", 1)

    if i < 60:
        header("LYCOMING IO-360-M1A")
        txt(1398, 43, "AIRCRAFT SYSTEMS   /   01", 16, "gray", "mono", "rm")
        txt(772, 224, "MTV-12-B     /     3 BLADES", 20, "mint", "mono")
        txt(770, 313, "Constant-speed", 65, "white", "bold")
        txt(770, 387, "propeller", 65, "white", "bold")
        txt(772, 511, "The blue lever selects RPM.", 31)
        txt(772, 562, "The governor changes blade pitch", 31)
        txt(772, 609, "to hold that speed.", 31)
        line([(772, 690), (1308, 690)])
        txt(772, 735, "SLOW MOTION   /   ILLUSTRATIVE CUTAWAY", 17, "gray", "mono")
        return im
    header("CONSTANT-SPEED PROPELLER")
    c = "amber" if err > 0.015 else "cyan" if err < -0.015 else "mint"
    name = "ABOVE TARGET" if c == "amber" else "BELOW TARGET" if c == "cyan" else "ON SPEED"
    txt(806, 44, name, 18, c, "mono", "rm")
    for x, label, val, col in [(871, "SELECTED", cmd, "blue"), (1156, "ACTUAL", rpm, c)]:
        txt(x, 27, label + " RPM", 14, "gray", "mono")
        txt(x, 59, f"{val:,.0f}", 33, col, "bold")
    marks = json.loads((source / ("%04d.json" % i)).read_text())

    def call(k, name, side, y, accent):
        x1, y1 = marks[k]
        x1 += 168
        y1 += 92
        x0 = 38 if side == 1 else 1402
        anchor = "lm" if side == 1 else "rm"
        txt(x0, y, name, 20, accent, "bold", anchor)
        bend = x0 + side * min(195, abs(x1 - x0) - 62)
        line([(x0, y + 20), (bend, y + 20), (x1 - side * 18, y1), (x1, y1)], "#678295", 2)
        dot(x1, y1, 7, "#0c1a28")
        dot(x1, y1, 4, accent)

    call("Lever", "RPM lever", 1, 122, "blue")
    call("Spring", "Speeder spring", 1, 192, "white")
    call("Weights", "Flyweights", 1, 274, c)
    call("Valve", "Pilot valve", 1, 435, c)
    call("Pump", "Oil pump", 1, 529, "white")
    call("Sump", "Sump", 1, 633, "white")
    call("Blade", "Blade root", -1, 131, "white")
    call("Fork", "Pitch-change pin", -1, 236, "white")
    call("Piston", "Hub piston", -1, 330, c)
    call("Return", "Return spring", -1, 435, "white")
    call("Bore", "Hollow shaft", -1, 608, "gray") if False else None
    label = "OIL TO HUB" if c == "amber" else "OIL TO SUMP" if c == "cyan" else "OIL HELD"
    txt(637, 559, label, 20, c, "mono", "mm")
    x, y = marks["Line"]
    line([(637, 538), (x + 168, y + 92 + 21)], c, 2)
    txt(1399, 663, "SHAFT ROTATION HELD", 15, "gray", "mono", "rm")
    line([(42, 710), (1398, 710)])
    if t < 2:
        title, desc = "On speed", "The flyweights balance the speeder spring. The valve holds the oil."
    elif t < 5.87:
        title, desc = (
            "More power raises RPM",
            "Flyweights move out. The valve rises and oil drives the blades coarser.",
        )
    elif t < 8:
        title, desc = (
            "Same RPM, coarser pitch",
            "The blades absorb more power. The governor closes the hub port.",
        )
    elif t < 11.87:
        title, desc = (
            "Less power lowers RPM",
            "Flyweights move in. Oil drains from the hub and the blades turn finer.",
        )
    elif t < 14:
        title, desc = (
            "Back on speed",
            "The blades take a smaller bite of air. The valve holds the new pitch.",
        )
    elif t < 17:
        title, desc = (
            "The pilot selects higher RPM",
            "More spring preload opens the return path. Finer pitch lets RPM rise.",
        )
    else:
        title, desc = (
            "The pilot selects lower RPM",
            "Less spring preload lets the valve rise. Oil drives the blades coarser.",
        )
    txt(42, 754, title, 34, c, "bold")
    txt(43, 811, desc, 24, "white")
    txt(43, 861, "SIMULATED RESPONSE     /     ILLUSTRATIVE ROUTING AND TRAVEL", 14, "gray", "mono")
    line([(975, 740), (975, 866)])
    txt(1009, 757, "BLADE ANGLE AT 75% R", 15, "gray", "mono")
    txt(1008, 818, "%.1f°" % pitch, 41, "white", "bold")

    def coord(x, y):
        return (round(1270 + x * cos(a) + y * sin(a)), round(816 - x * sin(a) + y * cos(a)))

    a = radians(pitch)
    for x in range(1149, 1398, 12):
        line([(x, 816), (x + 6, 816)], "#87a3b3", 2)
    d.arc((1188, 734, 1352, 898), 360 - pitch, 360, fill=color[c], width=3)
    vertices = [
        coord(108 * cos(b), 10 * sin(b) * (1 + 0.57 * cos(b)) - 5 * sin(b) ** 2)
        for b in [j * pi / 40 for j in range(80)]
    ]
    d.polygon(vertices, fill="#dce8ed")
    line([coord(-105, 0), coord(106, 0)], "edge", 2)
    dot(*coord(108, 0), 4, c)
    txt(1386, 872, "Plane of rotation", 14, "gray", "mono", "rm")
    line([(42, 896), (1397, 896)], "edge", 4)
    line([(42, 896), (42 + int(1355 * t / 20), 896)], c, 4)
    return im


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--denoise", action="store_true", help="Use NumPy and pyoidn on Cycles frames")
    p.add_argument("--proof", action="store_true", help="Read proof stills only")
    p.add_argument("frames", type=int, nargs="*")
    args = p.parse_args()
    source = Path("build/stills" if args.proof else "build/render")
    dest = Path("build/proof" if args.proof else "build/film")
    dest.mkdir(exist_ok=True, parents=True)
    for i in args.frames or ([0, 31, 60, 156, 300, 432] if args.proof else range(540)):
        out = dest / ("%04d.png" % i)
        render(i, source, args.denoise).save(out, compress_level=1)
        if i % 24 == 0:
            print("frame", i, flush=True)
