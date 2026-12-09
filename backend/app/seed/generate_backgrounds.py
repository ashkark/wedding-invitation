"""Draw Pranaya Studio's original light-paper background masters.

Run from the backend folder:  python -m app.seed.generate_backgrounds
Pass design names to redraw only those.
Writes <name>.webp (720x960) and <name>_sm.webp (360x480) into app/assets/backgrounds.
Everything is drawn from geometry here, so the artwork is original and reproducible.
"""

from __future__ import annotations

import math
import random
from pathlib import Path
from typing import Callable

from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = Path(__file__).resolve().parent.parent / "assets" / "backgrounds"
SCALE = 2
W, H = 720 * SCALE, 960 * SCALE

PAPER = (251, 247, 238)
GOLD = (198, 166, 107)
GOLD_DEEP = (170, 134, 72)
SAGE = (150, 170, 140)
BLUSH = (226, 180, 176)
BEIGE = (214, 190, 158)
TERRACOTTA = (204, 122, 86)
TEAL = (110, 168, 160)
MARIGOLD = (232, 170, 60)
ROSE = (214, 112, 128)
CINNABAR = (190, 70, 60)


def _rgba(c: tuple[int, int, int], a: int) -> tuple[int, int, int, int]:
    return (c[0], c[1], c[2], a)


def _paper(seed: int) -> Image.Image:
    rnd = random.Random(seed)
    img = Image.new("RGB", (W, H), PAPER)
    grain = Image.effect_noise((W // 4, H // 4), 18).resize((W, H)).convert("RGB")
    img = Image.blend(img, grain, 0.035)
    wash = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    wd = ImageDraw.Draw(wash)
    for _ in range(9):
        x, y = rnd.randint(0, W), rnd.randint(0, H)
        r = rnd.randint(260, 620)
        wd.ellipse((x - r, y - r, x + r, y + r), fill=_rgba((236, 224, 200), 26))
    wash = wash.filter(ImageFilter.GaussianBlur(120))
    img.paste(wash, (0, 0), wash)
    return img


def _w(px: float) -> int:
    return max(1, int(round(px * SCALE)))


# ---------------------------------------------------------------- art deco frame
def deco_frame(d: ImageDraw.ImageDraw, rnd: random.Random) -> None:
    for inset, width in ((34, 3.0), (46, 1.2), (58, 1.2)):
        i = inset * SCALE
        d.rectangle((i, i, W - i, H - i), outline=_rgba(GOLD, 235), width=_w(width))
    for cx, cy, sx, sy in ((0, 0, 1, 1), (W, 0, -1, 1), (0, H, 1, -1), (W, H, -1, -1)):
        ox, oy = cx + sx * 58 * SCALE, cy + sy * 58 * SCALE
        for k, r in enumerate(range(30, 150, 24)):
            rr = r * SCALE
            start = {(1, 1): 0, (-1, 1): 90, (-1, -1): 180, (1, -1): 270}[(sx, sy)]
            d.arc((ox - rr, oy - rr, ox + rr, oy + rr), start, start + 90, fill=_rgba(GOLD, 220 - k * 25), width=_w(1.4))
        for step in range(3):
            s = (72 + step * 16) * SCALE
            d.line([(ox, oy + sy * s), (ox + sx * s, oy + sy * s), (ox + sx * s, oy)], fill=_rgba(GOLD_DEEP, 160), width=_w(1))
    cx, top = W // 2, 58 * SCALE
    for k in range(-9, 10):
        ang = math.radians(90 + k * 9)
        d.line([(cx, top), (cx + math.cos(ang) * 150 * SCALE, top + math.sin(ang) * 120 * SCALE)], fill=_rgba(GOLD, 150), width=_w(1))
    d.ellipse((cx - 14 * SCALE, top - 14 * SCALE, cx + 14 * SCALE, top + 14 * SCALE), fill=_rgba(GOLD, 255))
    bottom = H - 58 * SCALE
    d.polygon([(cx, bottom - 26 * SCALE), (cx + 20 * SCALE, bottom), (cx, bottom + 26 * SCALE), (cx - 20 * SCALE, bottom)], outline=_rgba(GOLD_DEEP, 255), width=_w(2))


# ---------------------------------------------------------------- pointed arch with lattice
def _ogee(cx: int, base_y: int, half: int, top_y: int, n: int = 80) -> list[tuple[float, float]]:
    left: list[tuple[float, float]] = []
    for i in range(n + 1):
        t = i / n
        x = cx - half * (1 - t) ** 1.15
        y = base_y - (base_y - top_y) * (math.sin(t * math.pi / 2) ** 0.9)
        left.append((x, y))
    right = [(2 * cx - x, y) for x, y in reversed(left)]
    return [(cx - half, H)] + left + right + [(cx + half, H)]


def arch_lattice(d: ImageDraw.ImageDraw, rnd: random.Random) -> None:
    cx = W // 2
    for half, top, width, alpha in ((300, 70, 3.2, 240), (282, 96, 1.2, 200), (264, 120, 1.0, 150)):
        pts = _ogee(cx, 420 * SCALE, half * SCALE, top * SCALE)
        d.line(pts, fill=_rgba(GOLD, alpha), width=_w(width), joint="curve")
    # eight-point star lattice in the spandrels and along the base
    step = 46 * SCALE
    for gy in range(int(30 * SCALE), int(400 * SCALE), step):
        for gx in range(int(20 * SCALE), W, step):
            if abs(gx - cx) < 310 * SCALE and gy > 60 * SCALE:
                continue
            r = 13 * SCALE
            sq1 = [(gx - r, gy), (gx, gy - r), (gx + r, gy), (gx, gy + r)]
            r2 = r * 0.72
            sq2 = [(gx - r2, gy - r2), (gx + r2, gy - r2), (gx + r2, gy + r2), (gx - r2, gy + r2)]
            d.polygon(sq1, outline=_rgba(GOLD, 120), width=_w(1))
            d.polygon(sq2, outline=_rgba(GOLD, 120), width=_w(1))
    # hanging lanterns
    for lx, length in ((cx - 170 * SCALE, 150), (cx, 110), (cx + 170 * SCALE, 150)):
        ly = (130 + length) * SCALE
        d.line([(lx, 120 * SCALE), (lx, ly)], fill=_rgba(GOLD_DEEP, 200), width=_w(1))
        d.polygon([(lx, ly), (lx + 12 * SCALE, ly + 18 * SCALE), (lx, ly + 44 * SCALE), (lx - 12 * SCALE, ly + 18 * SCALE)], outline=_rgba(GOLD_DEEP, 230), fill=_rgba(GOLD, 60), width=_w(1.4))
    d.line([(0, H - 40 * SCALE), (W, H - 40 * SCALE)], fill=_rgba(GOLD, 200), width=_w(2))


# ---------------------------------------------------------------- cloud scrolls & fret border
def _cloud(d: ImageDraw.ImageDraw, x: float, y: float, s: float, color: tuple[int, int, int, int]) -> None:
    for dx, r in ((-1.1, 0.75), (0, 1.0), (1.1, 0.75)):
        rr = r * s
        d.arc((x + dx * s - rr, y - rr, x + dx * s + rr, y + rr), 180, 360, fill=color, width=_w(1.6))
    for k in range(3):
        rr = s * (0.55 - k * 0.17)
        d.arc((x - rr, y - rr - s * 0.05, x + rr, y + rr - s * 0.05), 200 + k * 30, 520 - k * 40, fill=color, width=_w(1.3))
    d.line([(x - 1.85 * s, y), (x + 1.85 * s, y)], fill=color, width=_w(1.4))


def _fret_band(d: ImageDraw.ImageDraw, y: int, color: tuple[int, int, int, int]) -> None:
    u = 10 * SCALE
    x = 30 * SCALE
    while x < W - 30 * SCALE:
        pts = [(x, y + 2 * u), (x, y), (x + 3 * u, y), (x + 3 * u, y + 2 * u), (x + u, y + 2 * u), (x + u, y + u), (x + 2 * u, y + u)]
        d.line(pts, fill=color, width=_w(1.4))
        x += 4 * u


def cloud_scroll(d: ImageDraw.ImageDraw, rnd: random.Random) -> None:
    red = _rgba(CINNABAR, 190)
    gold = _rgba(GOLD, 230)
    _fret_band(d, 30 * SCALE, gold)
    _fret_band(d, H - 50 * SCALE, gold)
    for i, x in enumerate(range(110 * SCALE, W, 170 * SCALE)):
        _cloud(d, x, 130 * SCALE + (i % 2) * 26 * SCALE, 26 * SCALE, red if i % 2 else gold)
        _cloud(d, x - 60 * SCALE, H - 120 * SCALE - (i % 2) * 22 * SCALE, 22 * SCALE, gold if i % 2 else red)
    cx, cy = W // 2, 250 * SCALE
    for r, a in ((70, 230), (58, 170), (46, 120)):
        rr = r * SCALE
        d.ellipse((cx - rr, cy - rr, cx + rr, cy + rr), outline=_rgba(GOLD, a), width=_w(1.6))
    for k in range(16):
        ang = math.radians(k * 22.5)
        d.line([(cx + math.cos(ang) * 46 * SCALE, cy + math.sin(ang) * 46 * SCALE), (cx + math.cos(ang) * 58 * SCALE, cy + math.sin(ang) * 58 * SCALE)], fill=_rgba(CINNABAR, 150), width=_w(1.2))
    for side in (1, -1):
        x0 = cx + side * 90 * SCALE
        d.line([(x0, cy), (cx + side * 300 * SCALE, cy)], fill=_rgba(GOLD, 170), width=_w(1))


# ---------------------------------------------------------------- fiesta banners
def fiesta_banners(d: ImageDraw.ImageDraw, rnd: random.Random) -> None:
    colors = [ROSE, MARIGOLD, TEAL, TERRACOTTA, (170, 130, 190)]
    for row, (y0, sag) in enumerate(((40, 70), (150, 50))):
        n = 9 if row == 0 else 8
        for i in range(n):
            t0, t1 = i / n, (i + 0.82) / n
            x0, x1 = 20 * SCALE + t0 * (W - 40 * SCALE), 20 * SCALE + t1 * (W - 40 * SCALE)
            ya = y0 * SCALE + math.sin(t0 * math.pi) * sag * SCALE
            yb = y0 * SCALE + math.sin(t1 * math.pi) * sag * SCALE
            h = 92 * SCALE
            col = colors[(i + row * 2) % len(colors)]
            d.polygon([(x0, ya), (x1, yb), (x1, yb + h), (x0, ya + h)], fill=_rgba(col, 120))
            # cut-paper holes: diamonds and dots
            mx, my = (x0 + x1) / 2, (ya + yb) / 2 + h * 0.45
            s = 12 * SCALE
            d.polygon([(mx, my - s), (mx + s, my), (mx, my + s), (mx - s, my)], fill=_rgba(PAPER, 255))
            for dx in (-0.3, 0.3):
                for dy in (-0.3, 0.3):
                    cx2 = mx + dx * (x1 - x0)
                    cy2 = my + dy * h
                    d.ellipse((cx2 - 4 * SCALE, cy2 - 4 * SCALE, cx2 + 4 * SCALE, cy2 + 4 * SCALE), fill=_rgba(PAPER, 255))
            # scalloped bottom
            for k in range(4):
                sx = x0 + (k + 0.5) * (x1 - x0) / 4
                sy = ya + (yb - ya) * (k + 0.5) / 4 + h
                rr = (x1 - x0) / 8
                d.pieslice((sx - rr, sy - rr, sx + rr, sy + rr), 0, 180, fill=_rgba(col, 120))
        pts = [(20 * SCALE + t / 60 * (W - 40 * SCALE), y0 * SCALE + math.sin(t / 60 * math.pi) * sag * SCALE) for t in range(61)]
        d.line(pts, fill=_rgba(GOLD_DEEP, 200), width=_w(1.4))
    # marigold clusters along the bottom
    for _ in range(26):
        x = rnd.randint(0, W)
        y = H - rnd.randint(10, 120) * SCALE
        r = rnd.randint(10, 22) * SCALE
        col = rnd.choice([MARIGOLD, TERRACOTTA, ROSE])
        for k in range(10):
            ang = k * math.pi / 5
            px, py = x + math.cos(ang) * r * 0.55, y + math.sin(ang) * r * 0.55
            d.ellipse((px - r * 0.5, py - r * 0.5, px + r * 0.5, py + r * 0.5), fill=_rgba(col, 110))
        d.ellipse((x - r * 0.3, y - r * 0.3, x + r * 0.3, y + r * 0.3), fill=_rgba(GOLD_DEEP, 170))


# ---------------------------------------------------------------- pampas arch
def _plume(d: ImageDraw.ImageDraw, base: tuple[float, float], ctrl: tuple[float, float], tip: tuple[float, float], color: tuple[int, int, int], rnd: random.Random) -> None:
    pts = []
    for i in range(61):
        t = i / 60
        x = (1 - t) ** 2 * base[0] + 2 * (1 - t) * t * ctrl[0] + t**2 * tip[0]
        y = (1 - t) ** 2 * base[1] + 2 * (1 - t) * t * ctrl[1] + t**2 * tip[1]
        pts.append((x, y))
    d.line(pts, fill=_rgba(GOLD_DEEP, 170), width=_w(1.2))
    for i in range(18, 61):
        x, y = pts[i]
        px, py = pts[i - 1]
        ang = math.atan2(y - py, x - px)
        fuzz = 26 * SCALE * math.sin((i - 18) / 43 * math.pi) + 4 * SCALE
        for side in (-1, 1):
            for _ in range(3):
                a = ang + side * rnd.uniform(0.35, 0.8)
                L = fuzz * rnd.uniform(0.5, 1.0)
                d.line([(x, y), (x + math.cos(a) * L, y + math.sin(a) * L)], fill=_rgba(color, 90), width=_w(1))


def pampas_arch(d: ImageDraw.ImageDraw, rnd: random.Random) -> None:
    cx, top, half = W // 2, 110 * SCALE, 250 * SCALE
    for off, width, a in ((0, 2.6, 220), (14, 1.0, 150)):
        o = off * SCALE
        d.arc((cx - half - o, top - o, cx + half + o, top + 2 * half + o), 180, 360, fill=_rgba(GOLD, a), width=_w(width))
        d.line([(cx - half - o, top + half), (cx - half - o, H - 70 * SCALE)], fill=_rgba(GOLD, a), width=_w(width))
        d.line([(cx + half + o, top + half), (cx + half + o, H - 70 * SCALE)], fill=_rgba(GOLD, a), width=_w(width))
    for corner_x, direction in ((90 * SCALE, 1), (W - 90 * SCALE, -1)):
        base = (corner_x, H - 40 * SCALE)
        for k in range(5):
            spread = (k - 2) * 60 * SCALE
            tip = (corner_x + direction * (40 * SCALE + k * 34 * SCALE), H - (300 + k * 46 + rnd.randint(-20, 20)) * SCALE)
            ctrl = (corner_x + direction * spread * 0.3, H - 160 * SCALE)
            _plume(d, base, ctrl, tip, rnd.choice([BEIGE, BLUSH, (230, 210, 180)]), rnd)
        for k in range(3):
            ang = math.radians(-90 + direction * (25 + k * 22))
            L = (140 + k * 30) * SCALE
            ex, ey = base[0] + math.cos(ang) * L, base[1] + math.sin(ang) * L
            d.line([base, (ex, ey)], fill=_rgba(SAGE, 200), width=_w(1.4))
            for j in range(1, 7):
                t = j / 7
                px, py = base[0] + (ex - base[0]) * t, base[1] + (ey - base[1]) * t
                for side in (-1, 1):
                    la = ang + side * 0.9
                    d.line([(px, py), (px + math.cos(la) * 18 * SCALE, py + math.sin(la) * 18 * SCALE)], fill=_rgba(SAGE, 160), width=_w(2))
    for _ in range(40):
        x, y = rnd.randint(40, 680) * SCALE, rnd.randint(40, 300) * SCALE
        r = rnd.uniform(1.5, 3.5) * SCALE
        d.ellipse((x - r, y - r, x + r, y + r), fill=_rgba(GOLD, 140))


# ---------------------------------------------------------------- hearts & doodles
def _heart(d: ImageDraw.ImageDraw, x: float, y: float, s: float, color: tuple[int, int, int, int], outline: bool) -> None:
    pts = []
    for i in range(60):
        t = i / 60 * 2 * math.pi
        hx = 16 * math.sin(t) ** 3
        hy = 13 * math.cos(t) - 5 * math.cos(2 * t) - 2 * math.cos(3 * t) - math.cos(4 * t)
        pts.append((x + hx * s / 16, y - hy * s / 16))
    if outline:
        d.line(pts + [pts[0]], fill=color, width=_w(1.4))
    else:
        d.polygon(pts, fill=color)


def heart_doodles(d: ImageDraw.ImageDraw, rnd: random.Random) -> None:
    for band_y in (90 * SCALE, H - 110 * SCALE):
        pts = []
        for i in range(121):
            x = i / 120 * W
            pts.append((x, band_y + math.sin(i / 120 * math.pi * 6) * 16 * SCALE))
        for i in range(0, 120, 2):
            d.line([pts[i], pts[i + 1]], fill=_rgba(ROSE, 160), width=_w(1.6))
        for i in range(10, 120, 20):
            x, y = pts[i]
            _heart(d, x, y - 4 * SCALE, rnd.randint(10, 16) * SCALE, _rgba(rnd.choice([ROSE, CINNABAR, MARIGOLD]), 170), outline=False)
    for _ in range(26):
        x = rnd.randint(30, 690) * SCALE
        y = rnd.choice([rnd.randint(130, 260), rnd.randint(700, 820)]) * SCALE
        _heart(d, x, y, rnd.randint(6, 12) * SCALE, _rgba(rnd.choice([ROSE, GOLD]), 130), outline=rnd.random() < 0.6)
    for _ in range(30):
        x, y = rnd.randint(30, 690) * SCALE, rnd.choice([rnd.randint(20, 280), rnd.randint(680, 940)]) * SCALE
        r = rnd.uniform(2, 4) * SCALE
        d.line([(x - r, y), (x + r, y)], fill=_rgba(MARIGOLD, 180), width=_w(1.2))
        d.line([(x, y - r), (x, y + r)], fill=_rgba(MARIGOLD, 180), width=_w(1.2))


DESIGNS: dict[str, Callable[[ImageDraw.ImageDraw, random.Random], None]] = {
    "pranaya_deco_frame": deco_frame,
    "pranaya_arch_lattice": arch_lattice,
    "pranaya_cloud_scroll": cloud_scroll,
    "pranaya_fiesta_banners": fiesta_banners,
    "pranaya_pampas_arch": pampas_arch,
    "pranaya_heart_doodles": heart_doodles,
}


def render(name: str, seed: int) -> Image.Image:
    from app.seed.background_art import CORE_DESIGNS, Canvas

    rnd = random.Random(seed)
    img = _paper(seed).convert("RGBA")
    if name in CORE_DESIGNS:
        cv = Canvas()
        CORE_DESIGNS[name](cv, rnd)
        img.alpha_composite(cv.img)
    else:
        layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
        DESIGNS[name](ImageDraw.Draw(layer, "RGBA"), rnd)
        img.alpha_composite(layer)
    return img.convert("RGB")


def all_names() -> list[str]:
    from app.seed.background_art import CORE_DESIGNS

    return list(CORE_DESIGNS) + list(DESIGNS)


def main(only: list[str] | None = None) -> None:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    for seed, name in enumerate(all_names(), start=11):
        if only and name not in only:
            continue
        img = render(name, seed)
        img.resize((720, 960), Image.LANCZOS).save(OUT_DIR / f"{name}.webp", format="WEBP", quality=86)
        img.resize((360, 480), Image.LANCZOS).save(OUT_DIR / f"{name}_sm.webp", format="WEBP", quality=80)
        print(f"wrote {name}")


if __name__ == "__main__":
    import sys

    main(sys.argv[1:] or None)
