"""Draws the mountains and valleys of the Bible edition's map from heights of the ground:

    python3 scripts/make-relief.py [folder for the height tiles]

writes public/data/relief.webp (the whole sheet), public/data/relief-paul.webp (Greece, Asia Minor and Cyprus,
four times finer) and public/data/relief-near.webp (the Holy Land, Sinai and the Nile Delta, eight times finer), and src/bible/data/relief.ts (those corners, and rivers of the Holy Land that Natural Earth
leaves out, traced down their valleys). Needs numpy and Pillow; run scripts/build-bible-map.mjs first.

Heights: Terrain Tiles (registry.opendata.aws/terrain-tiles), made from SRTM and GMTED2010 (U.S. Geological
Survey), ETOPO1 (NOAA) and EU-DEM (produced using Copernicus data and information funded by the European
Union). Missing tiles are downloaded into the folder first (about 40 MB).

The pictures carry the paper's own colour and are clear over the sea; the finer ones fade out at their edges, so
they lie on the first without a seam. They are in web Mercator, like the map, so each is simply stretched
between its corners (written into relief.ts).
"""
import heapq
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
PAPER = (250, 239, 207)  # LOOK.land in src/bible/map.ts
SHEET = (-12, 8, 62, 52)  # west, south, east, north
PAUL = (19.2, 33.9, 37.4, 41.6)
NEAR = (30.2, 27.9, 37.0, 34.8)


def px(lon, z):
    return (lon + 180) / 360 * 2**z * 256


def py(lat, z):
    return (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * 2**z * 256


def lonlat(x, y, z):
    n = 2**z * 256
    return x / n * 360 - 180, math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / n))))


def fetch(z, x, y):
    f = TILES / f"{z}_{x}_{y}.png"
    if not f.exists():
        subprocess.run(["curl", "-sf", "--retry", "3", "-o", str(f), f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png"], check=True)
    a = np.asarray(Image.open(f).convert("RGB")).astype(np.float32)
    return a[..., 0] * 256 + a[..., 1] + a[..., 2] / 256 - 32768


def heights(box, z):
    """Heights in metres for a box, and the pixel of the world its corner stands on."""
    w, s, e, n = box
    x0, x1, y0, y1 = round(px(w, z)), round(px(e, z)), round(py(n, z)), round(py(s, z))
    tiles = [(x, y) for x in range(x0 // 256, (x1 - 1) // 256 + 1) for y in range(y0 // 256, (y1 - 1) // 256 + 1)]
    with ThreadPoolExecutor(12) as pool:
        got = dict(zip(tiles, pool.map(lambda t: fetch(z, *t), tiles)))
    tx, ty = x0 // 256, y0 // 256
    full = np.vstack([np.hstack([got[x, y] for x in range(tx, (x1 - 1) // 256 + 1)]) for y in range(ty, (y1 - 1) // 256 + 1)])
    e = full[y0 - ty * 256 : y1 - ty * 256, x0 - tx * 256 : x1 - tx * 256].copy()
    # Along one parallel the source has a few rows sunk below the ground on both sides: a straight line on the
    # map. Drawn across from the good rows above and below.
    bad = round(py(29.0334, z) - y0)
    if z == 9 and 5 < bad < e.shape[0] - 5:
        for r in range(bad - 3, bad + 4):
            e[r] = ((bad + 4 - r) * e[bad - 4] + (r - bad + 4) * e[bad + 4]) / 8
    return e, x0, y0


def land_mask(shape, x0, y0, z):
    """How much of each pixel is land, 0 to 1."""
    topo = json.loads((ROOT / "public/data/bible-map.json").read_text())
    kx, ky = topo["transform"]["scale"]
    tx, ty = topo["transform"]["translate"]
    arcs = []
    for arc in topo["arcs"]:
        x = y = 0
        pts = []
        for dx, dy in arc:
            x, y = x + dx, y + dy
            pts.append((px(x * kx + tx, z) - x0, py(y * ky + ty, z) - y0))
        arcs.append(pts)
    pts4 = lambda pts: [(x * 4, y * 4) for x, y in pts]
    img = Image.new("1", (shape[1] * 4, shape[0] * 4), 0)
    draw = ImageDraw.Draw(img)
    for g in topo["objects"]["land"]["geometries"]:
        for poly in [g["arcs"]] if g["type"] == "Polygon" else g["arcs"]:
            for i, ring in enumerate(poly):
                pts = []
                for a in ring:
                    pts += arcs[a] if a >= 0 else arcs[~a][::-1]
                if len(pts) > 2:
                    draw.polygon(pts4(pts), fill=0 if i else 1)
    return np.asarray(img.convert("L").resize((shape[1], shape[0]), Image.BOX)) / 255


# How much of the paper's red, green and blue is kept, by height in metres: green valleys, tawny hills, brown peaks.
TINT = [
    (-430, 0.86, 0.95, 0.80), (-100, 0.90, 0.97, 0.84), (0, 0.955, 0.985, 0.915), (150, 0.985, 0.992, 0.95), (400, 0.985, 0.962, 0.885),
    (800, 0.96, 0.905, 0.79), (1500, 0.915, 0.83, 0.695), (2500, 0.865, 0.775, 0.655), (3500, 0.86, 0.80, 0.72), (5000, 0.95, 0.94, 0.93),
]  # fmt: skip


def relief(box, z, stretch, soften, fade):
    e, x0, y0 = heights(box, z)
    land = land_mask(e.shape, x0, y0, z)
    near_land = np.asarray(Image.fromarray((land > 0).astype(np.uint8) * 255).filter(ImageFilter.MaxFilter(5))) > 0
    e = np.where(near_land, e, 0)
    # The light comes from the north-west, as on printed maps.
    lat = np.array([lonlat(0, y0 + i, z)[1] for i in range(e.shape[0])])
    metres = (40075016.7 * np.cos(np.radians(lat)) / (2**z * 256))[:, None]
    gy, gx = np.gradient(e)
    gx, gy = gx / metres * stretch, gy / metres * stretch
    norm = np.sqrt(gx**2 + gy**2 + 1)
    up = math.sin(math.radians(45))
    side = math.cos(math.radians(45)) / math.sqrt(2)
    light = (side * gx + side * gy + up) / norm / up
    light = np.where(light > 1, 1 + (light - 1) * 0.35, light)
    light = np.maximum(1 - (1 - light) * 0.62, 0.05)
    levels = np.array([t[0] for t in TINT], float)
    rgb = np.stack([np.interp(e, levels, [t[c] for t in TINT]) for c in (1, 2, 3)], -1)
    # Shadows are a warm brown, not grey.
    shade = np.stack([light ** p for p in (0.85, 1.0, 1.15)], -1)
    out = np.clip(rgb * np.clip(shade, 0.42, 1.12), 0, 1)
    out[~near_land] = 1
    img = Image.fromarray((out * np.array(PAPER) + 0.5).astype(np.uint8)).filter(ImageFilter.GaussianBlur(soften))
    alpha = land
    if fade:
        h, w = land.shape
        y, x = np.mgrid[0:h, 0:w]
        alpha = land * np.clip(np.minimum(np.minimum(x, w - 1 - x), np.minimum(y, h - 1 - y)) / fade, 0, 1)
    img.putalpha(Image.fromarray((alpha * 255 + 0.5).astype(np.uint8)))
    corners = [*lonlat(x0, y0, z), *lonlat(x0 + e.shape[1], y0 + e.shape[0], z)]
    return img, corners


# Rivers of the Holy Land that the base map leaves out: from high in their valley to where they end.
STREAMS = {
    "Jabbok": [(35.93, 32.00), (36.08, 32.09), (35.545, 32.105)],
    "Yarmuk": [(36.0, 32.73), (35.565, 32.645)],
    "Arnon": [(36.02, 31.33), (35.575, 31.465)],
    "Zered": [(35.95, 30.87), (35.53, 31.02)],
    "Kishon": [(35.31, 32.53), (35.035, 32.815)],
}


def trace(e, x0, y0, z, a, b):
    """The way water would find from a to b: always the lowest ground, going as little uphill as it can."""
    h, w = e.shape
    start = (round(py(a[1], z) - y0), round(px(a[0], z) - x0))
    goal = (round(py(b[1], z) - y0), round(px(b[0], z) - x0))
    low = e[goal]
    best, came, heap = {start: 0.0}, {}, [(0.0, start)]
    while heap:
        c, p = heapq.heappop(heap)
        if p == goal:
            break
        if c > best[p]:
            continue
        for di in (-1, 0, 1):
            for dj in (-1, 0, 1):
                q = (p[0] + di, p[1] + dj)
                if q == p or not (0 <= q[0] < h and 0 <= q[1] < w):
                    continue
                step = math.hypot(di, dj)
                n = c + step * (4 + max(0, e[q] - low) * 0.12) + max(0, e[q] - e[p]) * 3
                if n < best.get(q, math.inf):
                    best[q], came[q] = n, p
                    heapq.heappush(heap, (n, q))
    path = [goal]
    while path[-1] != start:
        path.append(came[path[-1]])
    pts = np.array([(j + 0.5, i + 0.5) for i, j in path[::-1]], float)
    # The steps from cell to cell are smoothed away.
    for _ in range(3):
        pts[1:-1] = (pts[:-2] + 2 * pts[1:-1] + pts[2:]) / 4
    keep = [pts[0], *pts[3:-3:3], pts[-1]]
    return [lonlat(x + x0, y + y0, z) for x, y in keep]


def main():
    far, far_at = relief(SHEET, 6, 7, 0.4, 0)
    far.save(ROOT / "public/data/relief.webp", quality=62, method=6)
    paul, paul_at = relief(PAUL, 8, 3.4, 0.45, 70)
    paul.save(ROOT / "public/data/relief-paul.webp", quality=56, method=6)
    near, near_at = relief(NEAR, 9, 2.6, 0.5, 90)
    near.save(ROOT / "public/data/relief-near.webp", quality=58, method=6)
    e, x0, y0 = heights(NEAR, 9)
    lines = []
    for name, way in STREAMS.items():
        pts = [p for a, b in zip(way, way[1:]) for p in trace(e, x0, y0, 9, a, b)]
        lines.append(f"  {name}: [{', '.join(f'[{x:.3f}, {y:.3f}]' for x, y in pts)}],")
    (ROOT / "src/bible/data/relief.ts").write_text(
        "// Made by scripts/make-relief.py: do not edit.\n"
        "/** The corners of the pictures of the ground: west, north, east, south. */\n"
        "export const RELIEF: { src: string; box: [number, number, number, number] }[] = [\n"
        + "".join(f"  {{ src: 'data/{n}.webp', box: [{', '.join(f'{v:.6f}' for v in at)}] }},\n" for n, at in (("relief", far_at), ("relief-paul", paul_at), ("relief-near", near_at)))
        + "];\n\n// Rivers of the Holy Land too small for the base map, traced down their valleys.\n"
        "export const STREAMS: Record<string, [number, number][]> = {\n" + "\n".join(lines) + "\n};\n"
    )
    for name, img in (("relief", far), ("relief-paul", paul), ("relief-near", near)):
        print(name, img.size, (ROOT / f"public/data/{name}.webp").stat().st_size // 1024, "KB")


main()
