"""Draws the landscapes that sit along the bottom of the screens:

    python3 scripts/make-land.py      writes src/assets/land-kids.svg and src/assets/land-bible.svg

Both are 1200 x 520, held to the bottom middle of the screen, so a phone sees roughly the middle
650 units and a tablet sees all of it. Tones stay close together so words on top stay readable.
"""
import math
import random
from pathlib import Path

W, H = 1200, 520
out = Path(__file__).resolve().parent.parent / "src" / "assets"


def f(v):
    return f"{v:.1f}".rstrip("0").rstrip(".")


def ridge(points, close=H):
    """A smooth hill line through the points, filled to the bottom."""
    d = f"M{f(points[0][0])} {f(points[0][1])}"
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        m = (x0 + x1) / 2
        d += f"C{f(m)} {f(y0)} {f(m)} {f(y1)} {f(x1)} {f(y1)}"
    return d + f"V{close}H{f(points[0][0])}Z"


def height(points, x):
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        if x0 <= x <= x1:
            t = (x - x0) / (x1 - x0)
            # Close enough to the curve above to stand a tree on.
            s = t * t * (3 - 2 * t)
            return y0 + (y1 - y0) * s
    return points[-1][1]


def grad(id_, top, bottom):
    return f'<linearGradient id="{id_}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="{top}"/><stop offset="1" stop-color="{bottom}"/></linearGradient>'


def svg(name, defs, body):
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><defs>{defs}</defs>{body}</svg>\n'
    (out / name).write_text(s)
    print(name, len(s) // 1024 + 1, "KB")


def kids():
    rnd = random.Random(7)
    defs = (
        grad("s", "#7fd6f5", "#a9ebf7") + grad("a", "#b6e8c0", "#93d8a4") + grad("b", "#9be0a0", "#74cb85")
        + grad("c", "#83d68c", "#58b974") + grad("m", "#a9c9f2", "#c3e2f7") + grad("n", "#8fb6ea", "#b7dbf5")
    )
    b = ""
    # Mountains with snow on them.
    for x, y, w, g in [(150, 150, 190, "m"), (330, 96, 230, "n"), (520, 168, 170, "m"), (905, 120, 220, "n"), (1080, 160, 190, "m")]:
        b += f'<path d="M{x - w} 330L{x - 14} {y + 8}Q{x} {y - 8} {x + 14} {y + 8}L{x + w} 330Z" fill="url(#{g})"/>'
        s = (330 - y) * 0.3
        k = w * s / (330 - y)
        b += (
            f'<path d="M{x - 14} {y + 8}Q{x} {y - 8} {x + 14} {y + 8}L{f(x + k)} {f(y + s)}l{f(-k * .45)} -9l{f(-k * .4)} 17l{f(-k * .45)} -14l{f(-k * .35)} 9L{f(x - k)} {f(y + s)}Z" fill="#fff" fill-opacity=".85"/>'
        )
    # The sea, with sunlight on it and a sailing boat.
    b += f'<path d="M0 292H{W}V420H0Z" fill="url(#s)"/>'
    for x, y, w in [(420, 306, 60), (560, 318, 90), (690, 304, 46), (760, 326, 70), (480, 334, 50), (840, 310, 40)]:
        b += f'<path d="M{x} {y}h{w}" stroke="#fff" stroke-opacity=".6" stroke-width="3" stroke-linecap="round"/>'
    b += '<g transform="translate(640 246)"><path d="M0 0v50" stroke="#8a5a34" stroke-width="3"/><path d="M3 2C24 14 30 32 30 44H3Z" fill="#fff"/><path d="M-3 10C-16 22-20 34-20 44H-3Z" fill="#ff8fab"/><path d="M-28 50H36C32 64 22 68 4 68S-24 64-28 50Z" fill="#e8743b"/></g>'
    far = [(0, 318), (170, 288), (380, 340), (560, 352), (760, 336), (960, 296), (1200, 322)]
    mid = [(0, 352), (240, 384), (470, 350), (700, 396), (930, 358), (1200, 392)]
    near = [(0, 440), (220, 410), (470, 446), (720, 424), (960, 450), (1200, 416)]

    def fir(x, y, s, c):
        return f'<path d="M{f(x)} {f(y - 62 * s)}l{f(15 * s)} {f(24 * s)}h{f(-7 * s)}l{f(13 * s)} {f(20 * s)}h{f(-42 * s)}l{f(13 * s)} {f(-20 * s)}h{f(-7 * s)}Z" fill="{c}"/><path d="M{f(x - 3 * s)} {f(y - 19 * s)}h{f(6 * s)}v{f(20 * s)}h{f(-6 * s)}Z" fill="#9a6a43"/>'

    def leafy(x, y, s, c, light):
        return (
            f'<path d="M{f(x - 3.5 * s)} {f(y - 26 * s)}h{f(7 * s)}l{f(2 * s)} {f(28 * s)}h{f(-11 * s)}Z" fill="#a0714a"/>'
            f'<circle cx="{f(x)}" cy="{f(y - 46 * s)}" r="{f(23 * s)}" fill="{c}"/><circle cx="{f(x - 15 * s)}" cy="{f(y - 35 * s)}" r="{f(15 * s)}" fill="{c}"/><circle cx="{f(x + 16 * s)}" cy="{f(y - 35 * s)}" r="{f(14 * s)}" fill="{c}"/>'
            f'<circle cx="{f(x - 6 * s)}" cy="{f(y - 53 * s)}" r="{f(11 * s)}" fill="{light}"/>'
        )

    b += f'<path d="{ridge(far)}" fill="url(#a)"/>'
    for x in (30, 60, 96, 250, 282, 905, 940, 1000, 1034, 1130):
        b += fir(x, height(far, x) + 4, rnd.uniform(0.55, 0.8), "#7cc795")
    b += f'<path d="{ridge(mid)}" fill="url(#b)"/>'
    # A little town on the middle hill.
    for x, w, h, wall, roof in [(778, 26, 24, "#fff3dc", "#f0805f"), (808, 22, 34, "#ffffff", "#5b8def"), (833, 28, 22, "#ffe9ef", "#e8637f")]:
        y = height(mid, x + w / 2) + 5
        b += f'<path d="M{x} {f(y - h)}h{w}v{h}h{-w}Z" fill="{wall}"/><path d="M{x - 4} {f(y - h)}L{x + w / 2} {f(y - h - 17)}L{x + w + 4} {f(y - h)}Z" fill="{roof}"/><path d="M{f(x + w / 2 - 3.5)} {f(y - 12)}h7v12h-7Z" fill="#8f7ab8"/>'
    for x, s in [(150, .8), (196, .95), (396, .8), (440, 1), (880, .75), (1060, .95), (1106, .8)]:
        b += leafy(x, height(mid, x) + 5, s, "#5dbb78", "#7fd293")
    b += f'<path d="{ridge(near)}" fill="url(#c)"/>'
    for x, s in [(60, 1.15), (310, .9), (985, 1.1), (1150, 1.2)]:
        b += leafy(x, height(near, x) + 7, s, "#3fa565", "#62c180")
    # Flowers in the grass.
    for _ in range(46):
        x = rnd.uniform(10, W - 10)
        y = rnd.uniform(height(near, x) + 18, H - 8)
        c = rnd.choice(["#fff", "#ffd84f", "#ff9dbb", "#fff"])
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rnd.uniform(2, 3.6))}" fill="{c}" fill-opacity=".9"/>'
    svg("land-kids.svg", defs, b)


def bible():
    rnd = random.Random(3)
    defs = (
        '<radialGradient id="g" cx="50%" cy="62%" r="60%"><stop offset="0" stop-color="#d98a3a" stop-opacity=".42"/><stop offset=".55" stop-color="#a55b25" stop-opacity=".16"/><stop offset="1" stop-color="#7a4018" stop-opacity="0"/></radialGradient>'
        + grad("a", "#6b4322", "#53331a") + grad("b", "#523218", "#3d2511") + grad("c", "#38220f", "#24160a") + grad("d", "#22140a", "#160d06")
    )
    b = f'<path d="M0 0H{W}V{H}H0Z" fill="url(#g)"/>'
    far = [(0, 268), (150, 218), (320, 276), (500, 232), (690, 284), (880, 226), (1050, 272), (1200, 240)]
    mid = [(0, 330), (220, 300), (450, 336), (640, 292), (840, 326), (1020, 300), (1200, 334)]
    dune = [(0, 396), (260, 420), (520, 384), (800, 424), (1040, 388), (1200, 410)]
    near = [(0, 470), (300, 446), (620, 480), (900, 452), (1200, 474)]
    b += f'<path d="{ridge(far)}" fill="url(#a)"/><path d="{ridge(mid)}" fill="url(#b)"/>'
    # A walled town on its hill, with lamps lit in some windows.
    town, lamps = "", ""
    base = 300
    blocks = [(536, 34, 30), (566, 26, 44), (590, 40, 36), (628, 22, 62), (650, 36, 46), (684, 28, 34), (708, 34, 26)]
    for x, w, h in blocks:
        town += f"M{x} {base + 14}v{-(h + 14)}h{w}v{h + 14}Z"
        for _ in range(2):
            lx, ly = rnd.uniform(x + 5, x + w - 8), rnd.uniform(base - h + 7, base - 12)
            lamps += f"M{f(lx)} {f(ly)}h3.4v5h-3.4Z"
    town += f"M596 {base - 34}a15 13 0 0 1 30 0ZM656 {base - 44}a13 12 0 0 1 26 0Z"
    # The wall, with its battlements and a gate.
    wall = f"M516 {base + 34}V{base - 2}"
    x = 516
    while x < 762:
        wall += f"h7v-6h7v6"
        x += 14
    wall += f"V{base + 34}Z"
    b += f'<path d="{town}" fill="#4a2c15"/><path d="{lamps}" fill="#f6c566"/><path d="{wall}" fill="#3f2512"/><path d="M632 {base + 34}v-18a9 9 0 0 1 18 0v18Z" fill="#d9943f" fill-opacity=".8"/>'
    b += f'<path d="{ridge(dune)}" fill="url(#c)"/>'

    def palm(x, y, s, lean):
        tx, ty = x + lean * 26 * s, y - 92 * s
        p = f'<path d="M{f(x - 4 * s)} {f(y)}Q{f(x + lean * 4 * s)} {f(y - 50 * s)} {f(tx - 1.6 * s)} {f(ty)}h{f(3.2 * s)}Q{f(x + lean * 6 * s + 6 * s)} {f(y - 46 * s)} {f(x + 5 * s)} {f(y)}Z"/>'
        for a, l in [(-172, 40), (-148, 44), (-118, 36), (-62, 36), (-32, 44), (-8, 40), (158, 30), (22, 30)]:
            r = math.radians(a)
            ex, ey = tx + math.cos(r) * l * s, ty + math.sin(r) * l * s * 0.7 + 15 * s
            mx, my = tx + math.cos(r) * l * 0.55 * s, ty + math.sin(r) * l * s * 0.8 - 7 * s
            p += f'<path d="M{f(tx)} {f(ty)}Q{f(mx)} {f(my - 4 * s)} {f(ex)} {f(ey)}Q{f(mx)} {f(my + 7 * s)} {f(tx)} {f(ty)}Z"/>'
        return p

    b += '<g fill="#1f1208">'
    for x, s, lean in [(120, 1.1, -1), (330, .95, 1), (372, 1.2, .6), (408, .8, -1), (846, 1.15, -.7), (884, .85, 1), (1090, 1.2, .8)]:
        b += palm(x, height(dune, x) + 6, s, lean)
    b += "</g>"
    b += f'<path d="{ridge(near)}" fill="url(#d)"/>'
    # Footprints going up towards the town.
    x, y, s = 560.0, 512.0, 1.0
    side = 1
    while y > 396:
        b += f'<ellipse cx="{f(x + side * 9 * s)}" cy="{f(y)}" rx="{f(4.6 * s)}" ry="{f(7.4 * s)}" fill="#e2b65b" fill-opacity="{f(0.34 * s)}" transform="rotate(12 {f(x)} {f(y)})"/>'
        side = -side
        y -= 15 * s
        x += 7 * s
        s *= 0.93
    svg("land-bible.svg", defs, b)


out.mkdir(exist_ok=True)
kids()
bible()
