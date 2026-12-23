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
    """Morning over a land of milk and honey: terraced hills, olive trees, goats, clay beehives, a stream."""
    rnd = random.Random(3)
    defs = (
        '<radialGradient id="g" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="194" gradientTransform="translate(792 196) scale(2.4 1)"><stop offset="0" stop-color="#fff6cf"/><stop offset=".3" stop-color="#ffe08a" stop-opacity=".75"/><stop offset="1" stop-color="#ffd36a" stop-opacity="0"/></radialGradient>'
        + grad("z", "#efe0a6", "#e3d293") + grad("a", "#dccf8a", "#c6bf74") + grad("b", "#bdbd6b", "#a0a651") + grad("c", "#9aa552", "#7d8d40")
        + grad("d", "#7a8b3f", "#5f7230") + grad("w", "#ffffff", "#e7efe6") + grad("t", "#fbe6bd", "#e0bd84")
    )
    b = f'<path d="M0 0H{W}V{H}H0Z" fill="url(#g)"/><circle cx="792" cy="196" r="46" fill="#fff9e0"/>'
    back = [(0, 236), (170, 196), (350, 244), (540, 204), (730, 250), (930, 190), (1200, 232)]
    far = [(0, 288), (150, 250), (330, 296), (520, 262), (690, 300), (880, 252), (1050, 292), (1200, 262)]
    mid = [(0, 346), (220, 316), (450, 350), (650, 304), (850, 342), (1020, 316), (1200, 350)]
    low = [(0, 408), (260, 428), (520, 398), (800, 432), (1040, 396), (1200, 416)]
    near = [(0, 474), (300, 450), (620, 486), (900, 458), (1200, 478)]
    b += f'<path d="{ridge(back)}" fill="url(#z)"/><path d="{ridge(far)}" fill="url(#a)"/>'
    # Terraces on the far hills: low stone walls that follow the slope.
    for k in (14, 28, 44):
        for x0, x1 in ((40, 250), (430, 640), (770, 1000)):
            pts = [(x, height(far, x) + k + (x - x0) * 0.02) for x in range(x0 + k, x1 - k, 24)]
            b += "<path d=\"M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts) + '" fill="none" stroke="#a9a55c" stroke-opacity=".5" stroke-width="2.5" stroke-linejoin="round"/>'

    def olive(x, y, s, dark=False):
        c, light = ("#6d7c3c", "#8c9a55") if not dark else ("#4d5f2a", "#6c7e3e")
        p = f'<path d="M{f(x - 4 * s)} {f(y)}q{f(5 * s)} {f(-10 * s)} {f(-1 * s)} {f(-24 * s)}h{f(6 * s)}q{f(-2 * s)} {f(12 * s)} {f(5 * s)} {f(24 * s)}Z" fill="#7b5c3a"/>'
        for dx, dy, r in ((-14, -30, 13), (0, -38, 16), (14, -29, 13), (2, -26, 14)):
            p += f'<circle cx="{f(x + dx * s)}" cy="{f(y + dy * s)}" r="{f(r * s)}" fill="{c}"/>'
        for dx, dy, r in ((-14, -35, 7), (0, -45, 8), (12, -34, 6)):
            p += f'<circle cx="{f(x + dx * s)}" cy="{f(y + dy * s)}" r="{f(r * s)}" fill="{light}"/>'
        return p

    for x in (70, 104, 300, 336, 470, 900, 1084, 1120):
        b += olive(x, height(far, x) + 5, 0.55)
    b += f'<path d="{ridge(mid)}" fill="url(#b)"/>'
    # The walled town on its hill, in pale stone with the sun on it.
    base = 312
    town, shade, dark = "", "", ""
    for x, w, h in [(536, 34, 30), (566, 26, 44), (590, 40, 36), (628, 22, 62), (650, 36, 46), (684, 28, 34), (708, 34, 26)]:
        town += f"M{x} {base + 14}v{-(h + 14)}h{w}v{h + 14}Z"
        shade += f"M{x} {base + 14}v{-(h + 14)}h{f(w * 0.3)}v{h + 14}Z"
        for _ in range(2):
            dark += f"M{f(rnd.uniform(x + 6, x + w - 8))} {f(rnd.uniform(base - h + 8, base - 10))}h3.4v5.4h-3.4Z"
    town += f"M596 {base - 34}a15 13 0 0 1 30 0ZM656 {base - 44}a13 12 0 0 1 26 0Z"
    wall = f"M516 {base + 36}V{base - 2}"
    x = 516
    while x < 762:
        wall += "h7v-6h7v6"
        x += 14
    wall += f"V{base + 36}Z"
    b += f'<path d="{town}" fill="url(#t)"/><path d="{shade}" fill="#b98a4e" fill-opacity=".4"/><path d="{dark}" fill="#8a5c2e"/><path d="{wall}" fill="#ebcb94"/><path d="M516 {base + 6}h252" stroke="#c79a5c" stroke-width="2"/><path d="M632 {base + 36}v-19a9 9 0 0 1 18 0v19Z" fill="#a5703a"/>'
    # Ripe barley on the slope beside it.
    for i in range(9):
        y = 356 + i * 7
        b += f'<path d="M{f(800 + i * 5)} {y}q70 {f(-9 + i * .6)} 170 {f(4 + i)}" fill="none" stroke="#edc355" stroke-width="5" stroke-linecap="round" stroke-dasharray="3 4.500"/>'
    for x, s in [(60, .8), (118, .95), (210, .75), (410, .85), (466, .7), (1070, .9), (1128, .75)]:
        b += olive(x, height(mid, x) + 6, s)
    b += f'<path d="{ridge(low)}" fill="url(#c)"/>'
    # The stream, white as milk, winding down from the town.
    b += '<path d="M640 348C650 372 588 382 596 402S690 424 664 446 520 470 566 520H748C760 486 742 470 760 446S660 408 640 394 668 366 647 348Z" fill="url(#w)"/>'
    b += '<path d="M612 402c18 14 70 20 78 34M640 470c-20 14-22 30-10 50M700 456c14 16 8 40 6 60" fill="none" stroke="#bcd3c6" stroke-width="3" stroke-linecap="round"/>'

    def goat(x, y, s, flip=1, coat="#fffaf0", spot=""):
        g = f'<g transform="translate({f(x)} {f(y)}) scale({f(s * flip)} {f(s)})">'
        g += '<path d="M-13-13v13M-8-12v12M8-12v12M13-13v13" stroke="#8a6a48" stroke-width="3" stroke-linecap="round"/>'
        g += f'<path d="M-19-22C-20-31-12-33-2-32S14-34 19-30L24-40C28-44 35-42 38-36L40-31C37-28 32-29 29-27L22-14C16-9-14-9-18-13Z" fill="{coat}"/>{spot}'
        g += f'<path d="M-19-24l-5-5" stroke="{coat}" stroke-width="4" stroke-linecap="round"/><path d="M27-41c-1-9-7-13-13-12" fill="none" stroke="#a88455" stroke-width="3" stroke-linecap="round"/><path d="M25-37l-8 1 6 4Z" fill="#e2cfae"/><circle cx="32" cy="-36" r="1.500" fill="#4a3018"/><path d="M35-29l1 6-4-5Z" fill="#e8dcc4"/></g>'
        return g

    brown = '<path d="M-6-32c8-2 14 0 14 5s-6 7-12 5-8-8-2-10Z" fill="#c08a52"/>'
    b += goat(424, height(low, 424) + 10, .8) + goat(518, height(low, 518) + 26, .72, -1, "#fffaf0", brown) + goat(866, height(low, 866) + 14, .82, -1)
    for x, s in [(120, 1.1), (190, .95), (330, 1.05), (965, 1.05), (1040, 1.2), (1150, 1)]:
        b += olive(x, height(low, x) + 8, s, True)
    # The nearest ground leaves room for the stream.
    b += '<path d="M0 474C150 474 150 450 300 450S480 462 540 520H0ZM1200 478C1050 478 1050 458 900 458S780 476 752 520H1200Z" fill="url(#d)"/>'

    def hives(x, y, s):
        """Beehives as they were made there: clay cylinders, stacked in rows."""
        g = f'<g transform="translate({f(x)} {f(y)}) scale({f(s)})"><path d="M-46 2h92l4 7h-100Z" fill="#8c6a42"/>'
        for row, n in enumerate((3, 2)):
            for i in range(n):
                cx, cy = (i - (n - 1) / 2) * 29, -13 - row * 25
                g += f'<circle cx="{f(cx)}" cy="{cy}" r="14" fill="#c98544"/><circle cx="{f(cx)}" cy="{cy}" r="10.500" fill="#e9b26c"/><circle cx="{f(cx)}" cy="{cy}" r="3" fill="#5d3a18"/>'
        return g + "</g>"

    b += hives(438, 494, .92) + hives(842, 498, .92)

    def bee(x, y, s, a):
        return f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><ellipse cx="-1" cy="-6" rx="4" ry="6" fill="#fff" fill-opacity=".85"/><ellipse cx="4" cy="-6" rx="3.500" ry="5" fill="#fff" fill-opacity=".85"/><ellipse rx="8" ry="5.200" fill="#f4b52e"/><path d="M-3-4.800v9.600M1.500-5v10" stroke="#4a2c0c" stroke-width="2.200"/></g>'

    for x, y, s, a in [(484, 440, .8, -14), (404, 432, .65, 12), (800, 436, .75, 10), (898, 444, .7, -16), (500, 474, .55, 20)]:
        b += bee(x, y, s, a)
    # Poppies, daisies and golden flowers for the bees.
    for _ in range(64):
        x = rnd.uniform(8, W - 8)
        if 520 < x < 775:
            continue
        y = rnd.uniform(height(near, x) + 16, H - 6)
        b += f'<circle cx="{f(x)}" cy="{f(y)}" r="{f(rnd.uniform(2, 3.8))}" fill="{rnd.choice(["#fff8e8", "#f7c544", "#d9512c", "#f7c544"])}"/>'
    svg("land-bible.svg", defs, b)


out.mkdir(exist_ok=True)
kids()
bible()
