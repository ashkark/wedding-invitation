"""Original painted-look background masters for the core template families.

Each design draws on soft (blurred, watercolour-like) and crisp (line) layers over light paper.
Coordinates are in a 720x960 design space; helpers scale them to the supersampled canvas.
"""

from __future__ import annotations

import math
import random
from contextlib import contextmanager
from typing import Callable, Iterator

from PIL import Image, ImageDraw, ImageFilter

from app.seed.generate_backgrounds import GOLD, GOLD_DEEP, H, PAPER, SCALE, W

Color = tuple[int, int, int]
Pt = tuple[float, float]

LEAF = (126, 152, 118)
LEAF_DEEP = (84, 112, 84)
EUCALYPTUS = (150, 176, 160)
PETAL_WHITE = (255, 254, 249)
PETAL_EDGE = (196, 190, 170)
PINK = (232, 178, 176)
PINK_DEEP = (204, 128, 132)
LOTUS = (236, 160, 176)
POND = (150, 186, 196)
PORCELAIN = (52, 92, 158)
MARIGOLD = (236, 164, 44)
ORANGE = (226, 118, 52)
MAROON = (140, 44, 48)
MURAL_OCHRE = (206, 142, 58)
MURAL_GREEN = (62, 112, 76)
MURAL_RED = (176, 58, 44)
VIOLET = (150, 104, 160)
LACE = (222, 212, 196)


def _s(v: float) -> float:
    return v * SCALE


def _sp(pts: list[Pt]) -> list[Pt]:
    return [(x * SCALE, y * SCALE) for x, y in pts]


def _a(c: Color, alpha: int) -> tuple[int, int, int, int]:
    return (c[0], c[1], c[2], max(0, min(255, alpha)))


def _mix(c1: Color, c2: Color, t: float) -> Color:
    return tuple(int(c1[i] + (c2[i] - c1[i]) * t) for i in range(3))  # type: ignore[return-value]


class Canvas:
    def __init__(self) -> None:
        self.img = Image.new("RGBA", (W, H), (0, 0, 0, 0))

    @contextmanager
    def layer(self, blur: float = 0.0) -> Iterator[ImageDraw.ImageDraw]:
        lay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        yield ImageDraw.Draw(lay, "RGBA")
        if blur:
            lay = lay.filter(ImageFilter.GaussianBlur(blur * SCALE))
        self.img.alpha_composite(lay)


# ------------------------------------------------------------------ geometry helpers
def bez(p0: Pt, p1: Pt, p2: Pt, p3: Pt, n: int = 40) -> list[Pt]:
    out = []
    for i in range(n + 1):
        t = i / n
        u = 1 - t
        out.append((
            u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
            u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1],
        ))
    return out


def leaf_pts(x: float, y: float, ang: float, length: float, width: float, bend: float = 0.0, n: int = 22) -> list[Pt]:
    a = math.radians(ang)
    ca, sa = math.cos(a), math.sin(a)
    left: list[Pt] = []
    right: list[Pt] = []
    for i in range(n + 1):
        t = i / n
        w = width * (math.sin(math.pi * t) ** 0.85) * (1 - 0.2 * t) / 2
        off = bend * length * math.sin(math.pi * t) * 0.5
        px, py = x + ca * t * length - sa * off, y + sa * t * length + ca * off
        left.append((px - sa * w, py + ca * w))
        right.append((px + sa * w, py - ca * w))
    return _sp(left + right[::-1])


def leaf(soft: ImageDraw.ImageDraw, crisp: ImageDraw.ImageDraw, x: float, y: float, ang: float, length: float, width: float,
         color: Color, rnd: random.Random, bend: float = 0.15) -> None:
    shade = _mix(color, LEAF_DEEP, rnd.uniform(0.0, 0.45))
    pts = leaf_pts(x, y, ang, length, width, bend)
    soft.polygon(pts, fill=_a(shade, 175))
    a = math.radians(ang)
    crisp.line(_sp([(x, y), (x + math.cos(a) * length * 0.8, y + math.sin(a) * length * 0.8)]), fill=_a(LEAF_DEEP, 70), width=max(1, int(_s(0.8))))


def sprig(soft: ImageDraw.ImageDraw, crisp: ImageDraw.ImageDraw, x: float, y: float, ang: float, length: float,
          rnd: random.Random, color: Color = LEAF, curve: float = 0.25, leaf_len: float = 30, round_leaf: bool = False) -> None:
    a = math.radians(ang)
    perp = (-math.sin(a), math.cos(a))
    end = (x + math.cos(a) * length, y + math.sin(a) * length)
    c1 = (x + math.cos(a) * length * 0.33 + perp[0] * curve * length, y + math.sin(a) * length * 0.33 + perp[1] * curve * length)
    c2 = (x + math.cos(a) * length * 0.66 + perp[0] * curve * length * 0.6, y + math.sin(a) * length * 0.66 + perp[1] * curve * length * 0.6)
    pts = bez((x, y), c1, c2, end, 50)
    crisp.line(_sp(pts), fill=_a(LEAF_DEEP, 150), width=max(1, int(_s(1.3))))
    count = max(4, int(length / (leaf_len * 0.55)))
    for k in range(1, count + 1):
        t = k / (count + 1)
        i = int(t * 50)
        px, py = pts[i]
        qx, qy = pts[min(i + 1, 50)]
        tang = math.degrees(math.atan2(qy - py, qx - px))
        side = 1 if k % 2 else -1
        ll = leaf_len * (1.05 - 0.45 * t) * rnd.uniform(0.85, 1.1)
        width = ll * (0.85 if round_leaf else 0.42)
        leaf(soft, crisp, px, py, tang + side * rnd.uniform(35, 55), ll, width, color, rnd, bend=side * 0.12)
    tang = math.degrees(math.atan2(pts[-1][1] - pts[-2][1], pts[-1][0] - pts[-2][0]))
    leaf(soft, crisp, end[0], end[1], tang, leaf_len * 0.6, leaf_len * (0.5 if round_leaf else 0.3), color, rnd)


def blossom(soft: ImageDraw.ImageDraw, crisp: ImageDraw.ImageDraw, x: float, y: float, r: float, rnd: random.Random,
            petal: Color = PETAL_WHITE, edge: Color = PETAL_EDGE, center: Color = GOLD, petals: int = 5) -> None:
    rot = rnd.uniform(0, 360)
    for k in range(petals):
        ang = rot + k * 360 / petals
        pts = leaf_pts(x, y, ang, r, r * 0.95)
        soft.polygon(pts, fill=_a(_mix(petal, PINK, 0.08), 250))
        crisp.line(pts + [pts[0]], fill=_a(edge, 120), width=max(1, int(_s(0.9))))
        inner = leaf_pts(x, y, ang, r * 0.45, r * 0.35)
        soft.polygon(inner, fill=_a(_mix(petal, (238, 226, 200), 0.7), 150))
    for _ in range(7):
        a = rnd.uniform(0, 2 * math.pi)
        d = rnd.uniform(0, r * 0.18)
        cx, cy = x + math.cos(a) * d, y + math.sin(a) * d
        crisp.ellipse(_sp([(cx - 1.6, cy - 1.6), (cx + 1.6, cy + 1.6)]), fill=_a(center, 230))


def rose(soft: ImageDraw.ImageDraw, crisp: ImageDraw.ImageDraw, x: float, y: float, r: float, rnd: random.Random,
         color: Color = PINK) -> None:
    for i in range(6):
        rr = r * (1 - i * 0.15)
        c = _mix(color, PINK_DEEP, i * 0.16)
        ox, oy = rnd.uniform(-1, 1) * r * 0.05, rnd.uniform(-1, 1) * r * 0.05
        soft.ellipse(_sp([(x + ox - rr, y + oy - rr * 0.9), (x + ox + rr, y + oy + rr * 0.9)]), fill=_a(c, 200))
    rot = rnd.uniform(0, 360)
    for i in range(5):
        rr = r * (0.85 - i * 0.15)
        crisp.arc(_sp([(x - rr, y - rr * 0.9), (x + rr, y + rr * 0.9)]), rot + i * 75, rot + i * 75 + 210, fill=_a(PINK_DEEP, 150), width=max(1, int(_s(1.1))))


def speckles(d: ImageDraw.ImageDraw, cx: float, cy: float, spread: float, n: int, rnd: random.Random, color: Color = GOLD) -> None:
    for _ in range(n):
        x, y = cx + rnd.gauss(0, spread), cy + rnd.gauss(0, spread)
        r = rnd.uniform(0.8, 2.4)
        d.ellipse(_sp([(x - r, y - r), (x + r, y + r)]), fill=_a(color, rnd.randint(140, 230)))


class Corner:
    """Maps a top-left corner composition onto any corner of the page."""

    def __init__(self, ox: float, oy: float, sx: int, sy: int) -> None:
        self.ox, self.oy, self.sx, self.sy = ox, oy, sx, sy

    def p(self, x: float, y: float) -> Pt:
        return self.ox + self.sx * x, self.oy + self.sy * y

    def ang(self, a: float) -> float:
        r = math.radians(a)
        return math.degrees(math.atan2(self.sy * math.sin(r), self.sx * math.cos(r)))


TL = Corner(0, 0, 1, 1)
TR = Corner(720, 0, -1, 1)
BL = Corner(0, 960, 1, -1)
BR = Corner(720, 960, -1, -1)


def floral_corner(cv: Canvas, c: Corner, rnd: random.Random, flower: str = "blossom", scale: float = 1.0,
                  leaf_color: Color = LEAF, flower_color: Color = PETAL_WHITE) -> None:
    with cv.layer(blur=38) as wash:
        for (x, y, r, col) in ((90, 90, 120, leaf_color), (170, 60, 80, (236, 222, 196)), (60, 190, 70, EUCALYPTUS)):
            px, py = c.p(x * scale, y * scale)
            wash.ellipse(_sp([(px - r * scale, py - r * scale), (px + r * scale, py + r * scale)]), fill=_a(col, 70))
    with cv.layer(blur=1.4) as soft, cv.layer() as crisp:
        for (x, y, a, L, rl) in ((-10, 36, 8, 300, False), (34, -10, 82, 330, False), (6, 6, 45, 230, True), (0, 110, 30, 190, True),
                                 (110, 0, 60, 170, False), (-6, 60, 18, 240, True), (60, -6, 70, 250, True)):
            px, py = c.p(x * scale, y * scale)
            sprig(soft, crisp, px, py, c.ang(a + rnd.uniform(-6, 6)), L * scale, rnd,
                  color=EUCALYPTUS if rl else leaf_color, leaf_len=(26 if rl else 34) * scale, round_leaf=rl, curve=0.18 * c.sx * c.sy)
    with cv.layer(blur=0.6) as soft, cv.layer() as crisp:
        spots = ((70, 62, 36), (140, 38, 28), (46, 144, 30), (118, 118, 22), (196, 92, 19), (96, 204, 18), (240, 50, 14), (38, 246, 14), (262, 20, 10), (20, 272, 10))
        for (x, y, r) in spots:
            px, py = c.p(x * scale, y * scale)
            if flower == "rose":
                rose(soft, crisp, px, py, r * scale, rnd, color=flower_color)
            else:
                blossom(soft, crisp, px, py, r * scale, rnd, petal=flower_color)
    with cv.layer() as d:
        cx, cy = c.p(140 * scale, 140 * scale)
        speckles(d, cx, cy, 70 * scale, 60, rnd)


# ------------------------------------------------------------------ designs
def jasmine_botanical(cv: Canvas, rnd: random.Random) -> None:
    floral_corner(cv, TL, rnd, scale=1.3)
    floral_corner(cv, BR, rnd, scale=1.15)


def glass_garden(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer() as d:
        for inset, a in ((40, 210), (52, 120)):
            top = 40 + inset * 2.6
            d.arc(_sp([(inset, inset), (720 - inset, inset + (720 - 2 * inset))]), 180, 360, fill=_a(GOLD, a), width=int(_s(1.6)))
            d.line(_sp([(inset, inset + (360 - inset)), (inset, 960 - inset)]), fill=_a(GOLD, a), width=int(_s(1.6)))
            d.line(_sp([(720 - inset, inset + (360 - inset)), (720 - inset, 960 - inset)]), fill=_a(GOLD, a), width=int(_s(1.6)))
        for k in range(1, 6):
            ang = math.radians(180 + k * 30)
            d.line(_sp([(360, 360), (360 + math.cos(ang) * 320, 360 + math.sin(ang) * 320)]), fill=_a(GOLD, 60), width=int(_s(1)))
        d.line(_sp([(40, 960 - 40), (680, 960 - 40)]), fill=_a(GOLD, 210), width=int(_s(1.6)))
    for c, sc in ((BL, 1.0), (BR, 0.95)):
        with cv.layer(blur=1.4) as soft, cv.layer() as crisp:
            for (x, y, a, L) in ((60, 0, 84, 520), (110, 10, 70, 300), (20, 60, 20, 220)):
                px, py = c.p(x * sc, y * sc)
                sprig(soft, crisp, px, py, c.ang(a), L * sc, rnd, leaf_len=32 * sc, curve=0.08)
        with cv.layer(blur=0.6) as soft, cv.layer() as crisp:
            for (x, y, r, col) in ((80, 70, 30, PINK), (150, 40, 24, PETAL_WHITE), (50, 160, 22, PINK), (70, 300, 16, PETAL_WHITE), (62, 420, 13, PINK)):
                px, py = c.p(x * sc, y * sc)
                if col == PINK:
                    rose(soft, crisp, px, py, r * sc, rnd)
                else:
                    blossom(soft, crisp, px, py, r * sc, rnd)
    with cv.layer() as d:
        speckles(d, 360, 120, 140, 50, rnd)


def _c_scroll(d: ImageDraw.ImageDraw, x: float, y: float, r: float, rot: float, color: Color, w: float = 1.6) -> None:
    for k, rr in enumerate((r, r * 0.62, r * 0.34)):
        cx = x + math.cos(math.radians(rot)) * (r - rr)
        cy = y + math.sin(math.radians(rot)) * (r - rr)
        d.arc(_sp([(cx - rr, cy - rr), (cx + rr, cy + rr)]), rot + 40 + k * 30, rot + 320, fill=_a(color, 230 - k * 40), width=max(1, int(_s(w))))


def royal_european(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer() as d:
        for inset, w in ((28, 3.0), (38, 1.0), (50, 1.4)):
            d.rounded_rectangle(_sp([(inset, inset), (720 - inset, 960 - inset)]), radius=int(_s(18)), outline=_a(GOLD, 235), width=int(_s(w)))
        for c in (TL, TR, BL, BR):
            for (x, y, r, rot) in ((62, 62, 30, 45), (120, 44, 16, 0), (44, 120, 16, 90), (160, 40, 10, 180), (40, 160, 10, 270)):
                px, py = c.p(x, y)
                _c_scroll(d, px, py, r, c.ang(rot), GOLD_DEEP)
        for cy in (28, 932):
            d.ellipse(_sp([(330, cy - 22), (390, cy + 22)]), outline=_a(GOLD_DEEP, 240), fill=_a(PAPER, 255), width=int(_s(2)))
            d.ellipse(_sp([(342, cy - 13), (378, cy + 13)]), outline=_a(GOLD, 200), width=int(_s(1)))
            for side in (-1, 1):
                _c_scroll(d, 360 + side * 58, cy, 18, 0 if side < 0 else 180, GOLD_DEEP)
        for cx in (28, 692):
            _c_scroll(d, cx, 480, 22, 90, GOLD_DEEP)
            _c_scroll(d, cx, 480, 22, 270, GOLD_DEEP)
    for c in (TL, TR, BL, BR):
        with cv.layer(blur=1.2) as soft, cv.layer() as crisp:
            px, py = c.p(96, 96)
            for a in (10, 80):
                sprig(soft, crisp, px, py, c.ang(a), 110, rnd, leaf_len=20, color=EUCALYPTUS, round_leaf=True)
            rose(soft, crisp, px, py, 20, rnd)
            qx, qy = c.p(132, 82)
            rose(soft, crisp, qx, qy, 13, rnd, color=_mix(PINK, PETAL_WHITE, 0.5))
            bx, by = c.p(80, 132)
            blossom(soft, crisp, bx, by, 11, rnd)


def minimalism_envelope(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer() as d:
        d.rectangle(_sp([(30, 30), (690, 930)]), outline=_a(GOLD, 170), width=int(_s(1)))
        d.line(_sp([(30, 30), (360, 250), (690, 30)]), fill=_a(GOLD, 70), width=int(_s(1)))
    with cv.layer(blur=0.8) as soft:
        cx, cy, r = 360, 250, 48
        pts = []
        for k in range(48):
            a = k / 48 * 2 * math.pi
            rr = r * (1 + 0.07 * math.sin(a * 5 + 1) + rnd.uniform(-0.03, 0.03))
            pts.append((cx + math.cos(a) * rr, cy + math.sin(a) * rr))
        soft.polygon(_sp(pts), fill=_a(MAROON, 235))
        soft.ellipse(_sp([(cx - 34, cy - 34), (cx + 34, cy + 34)]), fill=_a(_mix(MAROON, (0, 0, 0), 0.15), 240))
    with cv.layer() as crisp:
        crisp.ellipse(_sp([(cx - 34, cy - 34), (cx + 34, cy + 34)]), outline=_a(_mix(MAROON, PAPER, 0.35), 200), width=int(_s(1.4)))
        heart = []
        for i in range(60):
            t = i / 60 * 2 * math.pi
            hx = 16 * math.sin(t) ** 3
            hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
            heart.append((cx + hx * 1.1, cy - hy * 1.1))
        crisp.line(_sp(heart + [heart[0]]), fill=_a(_mix(MAROON, PAPER, 0.45), 230), width=int(_s(1.8)))
    with cv.layer(blur=1.0) as soft, cv.layer() as crisp:
        for side in (-1, 1):
            sprig(soft, crisp, 360 + side * 30, 286, 90 - side * 60, 90, rnd, leaf_len=20, curve=0.1)


def applique_lace(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer(blur=0.5) as soft, cv.layer() as crisp:
        for top in (True, False):
            y0 = 0 if top else 960
            sgn = 1 if top else -1
            soft.rectangle(_sp([(0, min(y0, y0 + sgn * 70)), (720, max(y0, y0 + sgn * 70))]), fill=_a(LACE, 200))
            for x in range(0, 740, 40):
                cy = y0 + sgn * 70
                soft.pieslice(_sp([(x - 20, cy - 20), (x + 20, cy + 20)]), 0 if top else 180, 180 if top else 360, fill=_a(LACE, 200))
                crisp.arc(_sp([(x - 20, cy - 20), (x + 20, cy + 20)]), 0 if top else 180, 180 if top else 360, fill=_a(GOLD, 150), width=int(_s(1)))
                ey = cy + sgn * 8
                crisp.ellipse(_sp([(x - 4, ey - 4), (x + 4, ey + 4)]), fill=_a(PAPER, 255))
            for x in range(20, 720, 40):
                y = y0 + sgn * 38
                for k in range(6):
                    a = k * math.pi / 3
                    px, py = x + math.cos(a) * 9, y + math.sin(a) * 9
                    crisp.ellipse(_sp([(px - 4.5, py - 4.5), (px + 4.5, py + 4.5)]), fill=_a(PAPER, 255), outline=_a(GOLD, 120), width=1)
                crisp.ellipse(_sp([(x - 3, y - 3), (x + 3, y + 3)]), fill=_a(GOLD, 170))
            for x in range(0, 720, 8):
                y = y0 + sgn * 6
                crisp.ellipse(_sp([(x - 1.6, y - 1.6), (x + 1.6, y + 1.6)]), fill=_a(PAPER, 255))
    for c in (TL, TR, BL, BR):
        with cv.layer(blur=0.6) as soft, cv.layer() as crisp:
            px, py = c.p(70, 130)
            blossom(soft, crisp, px, py, 20, rnd, petal=PETAL_WHITE, edge=GOLD)
            for (x, y, r) in ((112, 116, 11), (58, 176, 10)):
                qx, qy = c.p(x, y)
                blossom(soft, crisp, qx, qy, r, rnd, petal=PETAL_WHITE, edge=GOLD)


def _ribbon(soft: ImageDraw.ImageDraw, crisp: ImageDraw.ImageDraw, pts: list[Pt], width: float, color: Color) -> None:
    n = len(pts)
    for i in range(n - 1):
        (x0, y0), (x1, y1) = pts[i], pts[i + 1]
        a = math.atan2(y1 - y0, x1 - x0)
        twist = 0.55 + 0.45 * math.cos(i / n * math.pi * 3)
        w = width * twist / 2
        nx, ny = -math.sin(a) * w, math.cos(a) * w
        shade = _mix(color, PINK_DEEP, (1 - twist) * 0.7)
        soft.polygon(_sp([(x0 + nx, y0 + ny), (x1 + nx, y1 + ny), (x1 - nx, y1 - ny), (x0 - nx, y0 - ny)]), fill=_a(shade, 190))
    for side in (1, -1):
        edge = []
        for i in range(n - 1):
            (x0, y0), (x1, y1) = pts[i], pts[i + 1]
            a = math.atan2(y1 - y0, x1 - x0)
            w = width * (0.55 + 0.45 * math.cos(i / n * math.pi * 3)) / 2
            edge.append((x0 - side * math.sin(a) * w, y0 + side * math.cos(a) * w))
        crisp.line(_sp(edge), fill=_a(PINK_DEEP, 110), width=max(1, int(_s(0.9))))


def silk_ribbon(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer(blur=1.2) as soft, cv.layer() as crisp:
        _ribbon(soft, crisp, bez((-40, 150), (180, 20), (520, 240), (760, 70), 90), 46, PINK)
        _ribbon(soft, crisp, bez((-40, 860), (220, 960), (480, 760), (760, 900), 90), 40, PINK)
        for side in (-1, 1):
            loop = leaf_pts(360, 112, (0 if side > 0 else 180) - side * 18, 84, 56, bend=side * 0.15)
            soft.polygon(loop, fill=_a(_mix(PINK, PINK_DEEP, 0.25), 210))
            crisp.line(loop + [loop[0]], fill=_a(PINK_DEEP, 130), width=int(_s(1)))
            tail = leaf_pts(360, 112, 90 + side * 28, 120, 26, bend=side * 0.3)
            soft.polygon(tail, fill=_a(PINK, 200))
        soft.ellipse(_sp([(348, 100), (372, 124)]), fill=_a(PINK_DEEP, 230))
    floral_bits = ((300, 150, 14), (420, 150, 12), (250, 125, 9), (610, 860, 16), (110, 880, 13))
    with cv.layer(blur=1.2) as soft, cv.layer() as crisp:
        for (x, y, a) in ((300, 150, 200), (420, 150, -20), (610, 860, 200), (110, 880, -20)):
            sprig(soft, crisp, x, y, a, 90, rnd, leaf_len=20, color=EUCALYPTUS, round_leaf=True)
    with cv.layer(blur=0.5) as soft, cv.layer() as crisp:
        for (x, y, r) in floral_bits:
            blossom(soft, crisp, x, y, r, rnd)
    with cv.layer() as d:
        speckles(d, 360, 140, 120, 40, rnd)
        speckles(d, 360, 860, 140, 30, rnd)


def _lotus(soft: ImageDraw.ImageDraw, crisp: ImageDraw.ImageDraw, x: float, y: float, r: float, rnd: random.Random) -> None:
    for ring, (count, spread, length, col) in enumerate(((5, 130, 1.0, _mix(LOTUS, PETAL_WHITE, 0.25)), (4, 80, 1.05, LOTUS), (3, 40, 0.9, _mix(LOTUS, PINK_DEEP, 0.4)))):
        for k in range(count):
            ang = -90 - spread / 2 + (spread / max(1, count - 1)) * k if count > 1 else -90
            pts = leaf_pts(x, y, ang, r * length, r * 0.55)
            soft.polygon(pts, fill=_a(col, 225))
            crisp.line(pts + [pts[0]], fill=_a(PINK_DEEP, 110), width=max(1, int(_s(0.9))))
    crisp.ellipse(_sp([(x - r * 0.18, y - r * 0.32), (x + r * 0.18, y - r * 0.12)]), fill=_a(MARIGOLD, 220))


def lotus_pond(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer(blur=24) as soft:
        for k in range(10):
            soft.rectangle(_sp([(0, 740 + k * 22), (720, 960)]), fill=_a(POND, 14))
    with cv.layer() as d:
        for _ in range(16):
            x, y = rnd.uniform(40, 680), rnd.uniform(780, 940)
            w = rnd.uniform(30, 90)
            d.arc(_sp([(x - w, y - w * 0.18), (x + w, y + w * 0.18)]), 200, 340, fill=_a(_mix(POND, PORCELAIN, 0.4), 120), width=int(_s(1)))
    with cv.layer(blur=1.0) as soft, cv.layer() as crisp:
        for (x, y, r) in ((90, 860, 62), (250, 905, 48), (520, 880, 58), (660, 830, 44), (390, 935, 40)):
            notch = rnd.uniform(0, 360)
            soft.pieslice(_sp([(x - r, y - r * 0.38), (x + r, y + r * 0.38)]), notch + 18, notch + 342, fill=_a(_mix(LEAF, LEAF_DEEP, rnd.uniform(0, 0.4)), 200))
            for k in range(7):
                a = math.radians(notch + 30 + k * 45)
                crisp.line(_sp([(x, y), (x + math.cos(a) * r * 0.85, y + math.sin(a) * r * 0.32)]), fill=_a(LEAF_DEEP, 70), width=1)
        for (x, y, top) in ((170, 840, 690), (600, 820, 640), (440, 880, 760)):
            crisp.line(_sp(bez((x, y), (x - 10, y - 60), (x + 14, top + 60), (x, top), 30)), fill=_a(LEAF_DEEP, 170), width=int(_s(1.6)))
    with cv.layer(blur=0.6) as soft, cv.layer() as crisp:
        _lotus(soft, crisp, 170, 690, 54, rnd)
        _lotus(soft, crisp, 600, 640, 46, rnd)
        bud = leaf_pts(440, 760, -90, 44, 24)
        soft.polygon(bud, fill=_a(LOTUS, 220))
        crisp.line(bud + [bud[0]], fill=_a(PINK_DEEP, 120), width=int(_s(1)))
    with cv.layer(blur=0.8) as soft:
        for _ in range(9):
            x, y = rnd.uniform(60, 660), rnd.uniform(40, 300)
            soft.polygon(leaf_pts(x, y, rnd.uniform(0, 360), 14, 8), fill=_a(LOTUS, 150))
    with cv.layer() as d:
        speckles(d, 360, 120, 160, 40, rnd)


def _toile_sprig(d: ImageDraw.ImageDraw, x: float, y: float, s: float, rnd: random.Random) -> None:
    col = _a(PORCELAIN, 170)
    w = max(1, int(_s(1.1)))
    d.line(_sp(bez((x, y + 30 * s), (x - 8 * s, y + 10 * s), (x + 6 * s, y - 12 * s), (x, y - 26 * s), 20)), fill=col, width=w)
    for k, side in ((0.3, 1), (0.55, -1), (0.75, 1)):
        ly = y + 30 * s - k * 56 * s
        pts = leaf_pts(x, ly, -90 + side * 55, 18 * s, 8 * s)
        d.line(pts + [pts[0]], fill=col, width=w)
    for k in range(6):
        a = k * 60 + rnd.uniform(-5, 5)
        pts = leaf_pts(x, y - 30 * s, a, 11 * s, 9 * s)
        d.line(pts + [pts[0]], fill=col, width=w)
    d.ellipse(_sp([(x - 2.5 * s, y - 32.5 * s), (x + 2.5 * s, y - 27.5 * s)]), fill=col)


def porcelain_toile(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer() as d:
        for inset, w in ((26, 2.2), (34, 0.9)):
            d.rectangle(_sp([(inset, inset), (720 - inset, 960 - inset)]), outline=_a(PORCELAIN, 200), width=max(1, int(_s(w))))
        for row, y in enumerate(range(80, 960, 120)):
            for col, x in enumerate(range(80 + (row % 2) * 70, 680, 140)):
                if 150 < x < 570 and 220 < y < 760:
                    continue
                _toile_sprig(d, x, y, 0.9 + rnd.uniform(-0.1, 0.1), rnd)
        cx, cy = 360, 130
        vase = [(cx - 22, cy + 40), (cx - 30, cy + 10), (cx - 14, cy - 18), (cx - 10, cy - 34), (cx + 10, cy - 34), (cx + 14, cy - 18), (cx + 30, cy + 10), (cx + 22, cy + 40)]
        d.line(_sp(vase + [vase[0]]), fill=_a(PORCELAIN, 210), width=int(_s(1.5)))
        for yy in (cy - 4, cy + 18):
            d.arc(_sp([(cx - 26, yy - 6), (cx + 26, yy + 6)]), 0, 180, fill=_a(PORCELAIN, 170), width=int(_s(1)))
        _toile_sprig(d, cx, cy - 70, 1.2, rnd)


def _cusp_arch(d: ImageDraw.ImageDraw, cx: float, base: float, half: float, top: float, color: Color, w: float, lobes: int = 9) -> None:
    pts: list[Pt] = []
    n = lobes * 12
    for i in range(n + 1):
        t = i / n
        ang = math.pi * (1 - t)
        x = cx + math.cos(ang) * half
        y = base - math.sin(ang) * (base - top)
        if 0.47 < t < 0.53:
            y -= (0.03 - abs(t - 0.5)) * (base - top) * 2.5
        lobe = abs(math.sin(t * lobes * math.pi)) ** 0.6 * 18
        x += math.cos(ang) * lobe * -1
        y += math.sin(ang) * lobe
        pts.append((x, y))
    d.line(_sp(pts), fill=_a(color, 230), width=max(1, int(_s(w))), joint="curve")


def indian_palace_mahal(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer() as d:
        for half, top, w, a in ((300, 120, 2.6, 240), (284, 140, 1.0, 170)):
            _cusp_arch(d, 360, 420, half, top, GOLD, w, lobes=11)
            d.line(_sp([(360 - half, 420), (360 - half, 960)]), fill=_a(GOLD, a), width=int(_s(w)))
            d.line(_sp([(360 + half, 420), (360 + half, 960)]), fill=_a(GOLD, a), width=int(_s(w)))
        for x in (40, 680):
            d.arc(_sp([(x - 26, 46), (x + 26, 98)]), 180, 360, fill=_a(GOLD_DEEP, 240), width=int(_s(1.8)))
            d.line(_sp([(x - 30, 72), (x + 30, 72)]), fill=_a(GOLD_DEEP, 240), width=int(_s(1.6)))
            d.line(_sp([(x, 46), (x, 24)]), fill=_a(GOLD_DEEP, 240), width=int(_s(1.4)))
            d.ellipse(_sp([(x - 3, 20), (x + 3, 26)]), fill=_a(GOLD_DEEP, 255))
            for px in (x - 22, x + 22):
                d.line(_sp([(px, 72), (px, 112)]), fill=_a(GOLD, 200), width=int(_s(1.2)))
        for gy in range(150, 920, 26):
            for gx in (20, 700):
                d.ellipse(_sp([(gx - 2, gy - 2), (gx + 2, gy + 2)]), fill=_a(GOLD, 150))
        d.line(_sp([(0, 930), (720, 930)]), fill=_a(GOLD, 200), width=int(_s(1.4)))
    with cv.layer(blur=0.8) as soft, cv.layer() as crisp:
        for k in range(7):
            x = 360 + (k - 3) * 34
            y = 108 + abs(k - 3) * 10
            blossom(soft, crisp, x, y, 9 if k != 3 else 13, rnd, petal=_mix(PINK, PETAL_WHITE, 0.4), center=GOLD_DEEP)
        for side in (-1, 1):
            sprig(soft, crisp, 360 + side * 110, 140, 90 - side * 70, 90, rnd, leaf_len=18)


def south_indian_mandap(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer() as d:
        for x in (54, 666):
            d.rectangle(_sp([(x - 18, 160), (x + 18, 900)]), outline=_a(GOLD_DEEP, 220), width=int(_s(1.6)))
            for y in (200, 360, 520, 680, 840):
                d.rectangle(_sp([(x - 22, y - 10), (x + 22, y + 10)]), outline=_a(GOLD, 220), fill=_a(PAPER, 255), width=int(_s(1.2)))
            d.polygon(_sp([(x - 34, 160), (x + 34, 160), (x + 24, 136), (x - 24, 136)]), outline=_a(GOLD_DEEP, 230), width=int(_s(1.6)))
            d.rectangle(_sp([(x - 30, 900), (x + 30, 924)]), outline=_a(GOLD_DEEP, 220), width=int(_s(1.6)))
        d.line(_sp([(20, 130), (700, 130)]), fill=_a(GOLD_DEEP, 230), width=int(_s(2.4)))
        d.line(_sp([(20, 120), (700, 120)]), fill=_a(GOLD, 160), width=int(_s(1)))
    with cv.layer(blur=0.6) as soft, cv.layer() as crisp:
        swags = 5
        for s_i in range(swags):
            x0 = 80 + s_i * (560 / swags)
            x1 = x0 + 560 / swags
            for k in range(15):
                t = k / 14
                x = x0 + (x1 - x0) * t
                y = 132 + math.sin(t * math.pi) * 52
                col = MARIGOLD if k % 3 else ORANGE
                soft.ellipse(_sp([(x - 6, y - 6), (x + 6, y + 6)]), fill=_a(col, 235))
            mx = (x0 + x1) / 2
            for side in (-1, 0, 1):
                pts = leaf_pts(mx + side * 8, 182, 90 + side * 12, 38, 14)
                soft.polygon(pts, fill=_a(_mix(LEAF, LEAF_DEEP, 0.3), 210))
        for x in (80, 640):
            for k in range(10):
                y = 140 + k * 14
                soft.ellipse(_sp([(x - 6, y - 6), (x + 6, y + 6)]), fill=_a(MARIGOLD if k % 2 else ORANGE, 230))
    with cv.layer(blur=0.4) as soft, cv.layer() as crisp:
        for cx in (150, 570):
            cy = 880
            soft.ellipse(_sp([(cx - 34, cy - 30), (cx + 34, cy + 36)]), fill=_a(GOLD, 210))
            crisp.ellipse(_sp([(cx - 34, cy - 30), (cx + 34, cy + 36)]), outline=_a(GOLD_DEEP, 220), width=int(_s(1.4)))
            crisp.rectangle(_sp([(cx - 16, cy - 44), (cx + 16, cy - 30)]), outline=_a(GOLD_DEEP, 220), fill=_a(GOLD, 220), width=int(_s(1.2)))
            for a in (-150, -120, -60, -30):
                soft.polygon(leaf_pts(cx, cy - 46, a, 40, 14), fill=_a(LEAF, 215))
            soft.ellipse(_sp([(cx - 14, cy - 72), (cx + 14, cy - 44)]), fill=_a((168, 120, 72), 235))
            crisp.line(_sp([(cx - 30, cy), (cx + 30, cy)]), fill=_a(MAROON, 170), width=int(_s(1.6)))


def _kasavu_band(d: ImageDraw.ImageDraw, y: float, sgn: int) -> None:
    d.rectangle(_sp([(0, y), (720, y + sgn * 34)]) if sgn > 0 else _sp([(0, y + sgn * 34), (720, y)]), fill=_a(GOLD, 215))
    for off, w in ((40, 2.4), (48, 1.0), (54, 1.0)):
        yy = y + sgn * off
        d.line(_sp([(0, yy), (720, yy)]), fill=_a(GOLD_DEEP, 200), width=max(1, int(_s(w))))
    for x in range(10, 720, 24):
        base = y + sgn * 34
        d.polygon(_sp([(x, base), (x + 12, base), (x + 6, base + sgn * 10)]), fill=_a(GOLD_DEEP, 200))
    d.line(_sp([(0, y + sgn * 17), (720, y + sgn * 17)]), fill=_a(MAROON, 120), width=max(1, int(_s(1.4))))


def kerala_kasavu(cv: Canvas, rnd: random.Random) -> None:
    with cv.layer(blur=0.3) as d:
        _kasavu_band(d, 0, 1)
        _kasavu_band(d, 960, -1)
        for x in (24, 30, 690, 696):
            d.line(_sp([(x, 70), (x, 890)]), fill=_a(GOLD, 150), width=int(_s(1)))
    with cv.layer() as d:
        cx, base = 360, 900
        d.polygon(_sp([(cx - 40, base), (cx + 40, base), (cx + 24, base - 16), (cx - 24, base - 16)]), outline=_a(GOLD_DEEP, 230), fill=_a(GOLD, 120), width=int(_s(1.4)))
        d.line(_sp([(cx, base - 16), (cx, base - 96)]), fill=_a(GOLD_DEEP, 230), width=int(_s(3)))
        for yy, ww in ((base - 60, 34), (base - 96, 26)):
            d.arc(_sp([(cx - ww, yy - 10), (cx + ww, yy + 10)]), 0, 180, fill=_a(GOLD_DEEP, 230), width=int(_s(1.8)))
        for fx in (cx - 34, cx, cx + 34):
            fy = base - 66 if fx != cx else base - 112
            d.polygon(_sp([(fx, fy - 16), (fx + 5, fy - 4), (fx, fy), (fx - 5, fy - 4)]), fill=_a(MARIGOLD, 230))
    with cv.layer(blur=1.2) as soft, cv.layer() as crisp:
        for side in (-1, 1):
            sprig(soft, crisp, cx + side * 50, base + 10, 90 + 180 * (side < 0) - side * 20 - 90, 160, rnd, leaf_len=22, curve=0.05)


def kerala_mural(cv: Canvas, rnd: random.Random) -> None:
    bands = ((0, 18, MURAL_RED), (18, 24, MURAL_OCHRE), (24, 44, MURAL_GREEN), (44, 48, MURAL_OCHRE))
    with cv.layer(blur=0.4) as d:
        for a, b, col in bands:
            d.rectangle(_sp([(a, a), (720 - a, b)]), fill=_a(col, 210))
            d.rectangle(_sp([(a, 960 - b), (720 - a, 960 - a)]), fill=_a(col, 210))
            d.rectangle(_sp([(a, a), (b, 960 - a)]), fill=_a(col, 210))
            d.rectangle(_sp([(720 - b, a), (720 - a, 960 - a)]), fill=_a(col, 210))
        d.rectangle(_sp([(48, 48), (672, 912)]), fill=_a(PAPER, 255))
    with cv.layer() as d:
        for x in range(40, 700, 36):
            for y in (34, 926):
                pts = leaf_pts(x - 10, y, 0, 20, 10)
                d.polygon(pts, fill=_a(MURAL_OCHRE, 230))
                d.ellipse(_sp([(x + 10 - 3, y - 3), (x + 10 + 3, y + 3)]), fill=_a(MURAL_RED, 230))
        for y in range(70, 900, 36):
            for x in (34, 686):
                pts = leaf_pts(x, y - 10, 90, 20, 10)
                d.polygon(pts, fill=_a(MURAL_OCHRE, 230))
        d.rectangle(_sp([(58, 58), (662, 902)]), outline=_a(MURAL_OCHRE, 200), width=int(_s(1.4)))
        for c in (TL, TR, BL, BR):
            cx, cy = c.p(34, 34)
            d.ellipse(_sp([(cx - 26, cy - 26), (cx + 26, cy + 26)]), fill=_a(MURAL_RED, 240), outline=_a(MURAL_OCHRE, 255), width=int(_s(2)))
            for k in range(8):
                pts = leaf_pts(cx, cy, k * 45, 22, 11)
                d.polygon(pts, fill=_a(MURAL_OCHRE, 235))
            d.ellipse(_sp([(cx - 6, cy - 6), (cx + 6, cy + 6)]), fill=_a(MURAL_GREEN, 255))
    with cv.layer(blur=0.6) as soft, cv.layer() as crisp:
        cx, cy = 360, 120
        for k in range(9):
            a = 200 + k * 17.5
            pts = leaf_pts(cx, cy + 20, a, 56, 18)
            soft.polygon(pts, fill=_a((MURAL_GREEN, MURAL_OCHRE, MURAL_RED)[k % 3], 200))
            crisp.line(pts + [pts[0]], fill=_a((40, 30, 20), 120), width=int(_s(1)))
        crisp.ellipse(_sp([(cx - 10, cy + 10), (cx + 10, cy + 30)]), fill=_a(MURAL_RED, 255), outline=_a(MURAL_OCHRE, 255), width=int(_s(1.4)))


def kerala_pookalam(cv: Canvas, rnd: random.Random) -> None:
    rings = ((300, MURAL_GREEN, 28), (262, MARIGOLD, 26), (226, ORANGE, 22), (192, PETAL_WHITE, 20), (160, MURAL_RED, 18), (128, VIOLET, 16), (96, MARIGOLD, 14), (66, ORANGE, 12))
    for (ox, oy) in ((720, 0), (0, 960)):
        with cv.layer(blur=0.7) as soft, cv.layer() as crisp:
            for r, col, n_scale in rings:
                soft.ellipse(_sp([(ox - r + n_scale * 0.4, oy - r + n_scale * 0.4), (ox + r - n_scale * 0.4, oy + r - n_scale * 0.4)]), fill=_a(_mix(col, PAPER, 0.15), 240))
                count = int(r / 7)
                for k in range(count):
                    a = k / count * 360
                    px = ox + math.cos(math.radians(a)) * (r - n_scale * 0.6)
                    py = oy + math.sin(math.radians(a)) * (r - n_scale * 0.6)
                    pts = leaf_pts(px, py, a, n_scale, n_scale * 0.8)
                    soft.polygon(pts, fill=_a(col, 245))
                    crisp.line(pts + [pts[0]], fill=_a(_mix(col, (60, 40, 20), 0.35), 110), width=1)
                for k in range(count):
                    a = math.radians((k + 0.5) / count * 360)
                    px, py = ox + math.cos(a) * (r - n_scale), oy + math.sin(a) * (r - n_scale)
                    crisp.ellipse(_sp([(px - 2, py - 2), (px + 2, py + 2)]), fill=_a(PAPER, 230))
            crisp.ellipse(_sp([(ox - 34, oy - 34), (ox + 34, oy + 34)]), fill=_a(MARIGOLD, 255))
    with cv.layer(blur=0.6) as soft:
        for _ in range(40):
            x = rnd.uniform(0, 720)
            y = rnd.uniform(0, 960)
            if 120 < x < 600 and 200 < y < 760:
                continue
            col = rnd.choice([MARIGOLD, ORANGE, MURAL_RED, VIOLET])
            soft.polygon(leaf_pts(x, y, rnd.uniform(0, 360), 12, 8), fill=_a(col, 190))


CORE_DESIGNS: dict[str, Callable[[Canvas, random.Random], None]] = {
    "jasmine_botanical": jasmine_botanical,
    "glass_garden": glass_garden,
    "royal_european": royal_european,
    "minimalism_envelope": minimalism_envelope,
    "applique_lace": applique_lace,
    "silk_ribbon": silk_ribbon,
    "lotus_pond": lotus_pond,
    "porcelain_toile": porcelain_toile,
    "indian_palace_mahal": indian_palace_mahal,
    "south_indian_mandap": south_indian_mandap,
    "kerala_kasavu": kerala_kasavu,
    "kerala_mural": kerala_mural,
    "kerala_pookalam": kerala_pookalam,
}
