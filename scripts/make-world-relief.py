"""Draws the mountains and valleys Atlas wraps round its globe (src/ui/relief.ts) from heights of the ground:

    python3 scripts/make-world-relief.py [folder for the height tiles]

writes into public/relief: world.webp, the light and shade of the whole Earth, 2048 pixels round; heights.webp,
how high the land is, for the brown of the mountains; and 0-0.webp to 3-1.webp, the light and shade four times
finer in eight squares of 90 degrees, each with a border of its neighbours. They are plain grey pictures in
which 128 is flat ground and the sea. Needs numpy and Pillow.

Heights: Terrain Tiles (registry.opendata.aws/terrain-tiles), made from GMTED2010 and SRTM (U.S. Geological
Survey) and ETOPO1 (NOAA). Missing tiles are downloaded into the folder first (about 64 MB).
"""
import json
import math
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
TILES = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "scripts/out/heights"
TILES.mkdir(parents=True, exist_ok=True)
OUT = ROOT / "public/relief"
OUT.mkdir(parents=True, exist_ok=True)
Z = 5
N = 2**Z
TILE = 2040  # pixels in 90 degrees; with a border of 4 on each side a square is 2048
EDGE = 4
ICE = {"010", "304"}  # Antarctica and Greenland: high, but white rather than brown


def fetch(at):
    x, y = at
    f = TILES / f"{Z}_{x}_{y}.png"
    if not f.exists():
        subprocess.run(["curl", "-sf", "--retry", "3", "-o", str(f), f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{Z}/{x}/{y}.png"], check=True)
    a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def land(width):
    """The countries of the app's own map, as two masks (all land; only the ice) on a flat map of the world."""
    topo = json.loads((ROOT / "public/data/world.json").read_text())
    (kx, ky), (tx, ty) = topo["transform"]["scale"], topo["transform"]["translate"]
    s = width / 360
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            pts.append(((x * kx + tx + 180) * s, (90 - (y * ky + ty)) * s))
        arcs.append(pts)
    masks = [Image.new("L", (width, width // 2), 0) for _ in range(2)]
    for g in topo["objects"]["countries"]["geometries"]:
        polys = [g["arcs"]] if g["type"] == "Polygon" else g.get("arcs", [])
        for m in masks if str(g.get("id")) in ICE else masks[:1]:
            draw = ImageDraw.Draw(m)
            for poly in polys:
                rings = [[p for a in ring for p in (arcs[a] if a >= 0 else arcs[~a][::-1])] for ring in poly]
                # (Antarctica's first "ring" is only the pole.)
                for i, pts in enumerate(r for r in rings if len(r) > 2):
                    # An outline that leaves the map on one side and comes back on the other is drawn on past the
                    # edge, once from each side. One that goes right round the Earth is closed by way of the pole.
                    line = [pts[0]]
                    for x, y in pts[1:]:
                        while x - line[-1][0] > width / 2:
                            x -= width
                        while x - line[-1][0] < -width / 2:
                            x += width
                        line.append((x, y))
                    if abs(line[-1][0] - line[0][0]) > width / 2:
                        line += [(line[-1][0], width // 2), (line[0][0], width // 2)]
                    for shift in (-width, 0, width):
                        draw.polygon([(x + shift, y) for x, y in line], fill=0 if i else 255)
    return masks


def flat(mercator, width):
    """From the square world of the tiles to a flat map with even degrees."""
    img = Image.fromarray(mercator)
    size = img.width
    height = width // 2
    out = np.zeros((height, width), np.float32)
    squeezed = np.asarray(img.resize((width, size), Image.BOX if width <= size else Image.BICUBIC))
    lat = np.radians(np.clip(90 - (np.arange(height) + 0.5) * 180 / height, -85.05, 85.05))
    y = np.clip((1 - np.arcsinh(np.tan(lat)) / math.pi) / 2 * size - 0.5, 0, size - 1.001)
    top = y.astype(int)
    part = (y - top)[:, None]
    out[:] = squeezed[top] * (1 - part) + squeezed[top + 1] * part
    return out


def grey(a):
    return Image.fromarray(np.clip(np.rint(a), 0, 255).astype(np.uint8))


def main():
    at = [(x, y) for y in range(N) for x in range(N)]
    with ThreadPoolExecutor(12) as pool:
        got = list(pool.map(fetch, at))
    e = np.vstack([np.hstack(got[y * N : (y + 1) * N]) for y in range(N)])
    e = np.maximum(e, -100)
    size = e.shape[0]
    lat = np.arctan(np.sinh(math.pi * (1 - 2 * (np.arange(size) + 0.5) / size)))
    metres = (40075016.7 * np.cos(lat) / size)[:, None]
    # The light comes from the north-west, as on printed maps, and the heights are drawn out so that they show.
    west, east = np.roll(e, 1, 1), np.roll(e, -1, 1)
    gx = (east - west) / 2 / metres * 11
    gy = np.gradient(e, axis=0) / metres * 11
    up, side = math.sin(math.radians(45)), 0.5
    light = (side * gx + side * gy + up) / np.sqrt(gx**2 + gy**2 + 1) / up
    # 0 is the deepest shade, 1 flat ground, 2 the brightest slope.
    tone = np.where(light < 1, np.clip(1 - (1 - light) / 0.85, 0, 1), 1 + np.clip((light - 1) / 0.42, 0, 1))
    # The tiles end at 85 degrees; the ground is let down to flat before that.
    tone = 1 + (tone - 1) * np.clip((84.5 - np.abs(np.degrees(lat))) / 5, 0, 1)[:, None]
    wide = TILE * 4
    mask, ice = land(wide)
    mask = np.asarray(mask.filter(ImageFilter.GaussianBlur(0.7))).astype(np.float32) / 255
    shade = 128 + (flat(tone.astype(np.float32), wide) - 1) * 127 * mask
    grey(shade).resize((2048, 1024), Image.LANCZOS).save(OUT / "world.webp", quality=70, method=6)
    high = flat(np.maximum(e, 0).astype(np.float32), 2048)
    small = np.asarray(mask * (1 - np.asarray(ice).astype(np.float32) / 255))
    small = np.asarray(Image.fromarray(small).resize((2048, 1024), Image.BOX))
    # Finer steps for the hills than for the peaks.
    grey(np.sqrt(np.clip(high / 6000, 0, 1)) * 255 * small).resize((1024, 512), Image.BOX).save(OUT / "heights.webp", quality=70, method=6)
    ringed = np.pad(np.pad(shade, ((0, 0), (EDGE, EDGE)), mode="wrap"), ((EDGE, EDGE), (0, 0)), mode="edge")
    for i in range(4):
        for j in range(2):
            part = ringed[j * TILE : (j + 1) * TILE + 2 * EDGE, i * TILE : (i + 1) * TILE + 2 * EDGE]
            grey(part).save(OUT / f"{i}-{j}.webp", quality=52, method=6)
    for f in sorted(OUT.iterdir()):
        print(f.name, Image.open(f).size, f.stat().st_size // 1024, "KB")


main()
