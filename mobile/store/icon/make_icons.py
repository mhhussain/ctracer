#!/usr/bin/env python3
"""Draws the ctracer icon and writes every size the iOS and Android apps and the stores need.

Run from the mobile/ folder: python3 store/icon/make_icons.py   (needs Pillow)
The mark is an open ring (a "c", and progress on its way round) with a tick inside.
"""
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[2]
IMAGES = ROOT / 'store' / 'images'
FONTS = Path('/usr/share/fonts/opentype/inter')
TOP, BOTTOM = (24, 32, 58), (10, 13, 26)
START, END = (52, 211, 153), (56, 189, 248)
WHITE = (244, 247, 252)


def mix(a, b, t):
    return tuple(round(x + (y - x) * t) for x, y in zip(a, b))


def background(w, h):
    img = Image.new('RGB', (1, h))
    for y in range(h):
        img.putpixel((0, y), mix(TOP, BOTTOM, y / max(1, h - 1)))
    return img.resize((w, h))


def mark(size, scale=1.0, mono=False):
    """The ring and tick on a transparent square. `scale` is the ring's share of the full design."""
    s = size * 4
    img = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    c, r, w = s / 2, s * 0.29 * scale, s * 0.092 * scale
    gap = 42  # degrees either side of three o'clock
    steps = 720
    for i in range(steps + 1):
        t = i / steps
        a = math.radians(-gap - t * (360 - 2 * gap))
        x, y = c + r * math.cos(a), c + r * math.sin(a)
        colour = WHITE if mono else mix(END, START, t)
        d.ellipse([x - w / 2, y - w / 2, x + w / 2, y + w / 2], fill=colour + (255,))
    pts = [(-0.118, 0.012), (-0.028, 0.102), (0.142, -0.092)]
    pts = [(c + x * s * scale, c + y * s * scale) for x, y in pts]
    tw = s * 0.07 * scale
    d.line(pts, fill=WHITE + (255,), width=round(tw), joint='curve')
    for x, y in pts:
        d.ellipse([x - tw / 2, y - tw / 2, x + tw / 2, y + tw / 2], fill=WHITE + (255,))
    return img.resize((size, size), Image.LANCZOS)


def full(size):
    """A full-bleed square with no transparency: both stores and iOS round the corners themselves."""
    img = background(size, size)
    m = mark(size)
    img.paste(m, (0, 0), m)
    return img


def rounded(size):
    img = full(size).convert('RGBA')
    mask = Image.new('L', (size * 4, size * 4), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, size * 4 - 1, size * 4 - 1], radius=size * 4 * 0.2, fill=255)
    img.putalpha(mask.resize((size, size), Image.LANCZOS))
    return img


def feature_graphic():
    w, h = 1024, 500
    img = background(w, h)
    m = mark(400)
    img.paste(m, (16, 50), m)
    d = ImageDraw.Draw(img)
    bold = ImageFont.truetype(str(FONTS / 'Inter-Bold.otf'), 54)
    d.text((410, 122), 'Claude Certification', font=bold, fill=WHITE)
    d.text((410, 188), 'Tracer', font=bold, fill=WHITE)
    f = ImageFont.truetype(str(FONTS / 'Inter-Medium.otf'), 31)
    d.text((412, 282), 'Study notes, practice drills', font=f, fill=(170, 182, 208))
    d.text((412, 324), 'and flash cards, all offline', font=f, fill=(170, 182, 208))
    return img


def main():
    IMAGES.mkdir(parents=True, exist_ok=True)
    master = full(1024)

    ios = ROOT / 'ios/Runner/Assets.xcassets/AppIcon.appiconset'
    for e in json.loads((ios / 'Contents.json').read_text())['images']:
        px = round(float(e['size'].split('x')[0]) * int(e['scale'][0]))
        master.resize((px, px), Image.LANCZOS).save(ios / e['filename'], optimize=True)

    res = ROOT / 'android/app/src/main/res'
    for name, k in {'mdpi': 1, 'hdpi': 1.5, 'xhdpi': 2, 'xxhdpi': 3, 'xxxhdpi': 4}.items():
        folder = res / f'mipmap-{name}'
        rounded(round(48 * k)).save(folder / 'ic_launcher.png', optimize=True)
        # Adaptive icon layers are 108dp, and launchers may crop to the middle 66dp.
        px = round(108 * k)
        mark(px, 0.72).save(folder / 'ic_launcher_foreground.png', optimize=True)
        mark(px, 0.72, mono=True).save(folder / 'ic_launcher_monochrome.png', optimize=True)
    background(8, 432).save(res / 'drawable-nodpi/ic_launcher_background.png', optimize=True)

    master.save(IMAGES / 'app-store-icon-1024.png', optimize=True)
    # Google asks for a 32-bit PNG; the alpha channel is there but fully opaque.
    full(512).convert('RGBA').save(IMAGES / 'google-play-icon-512.png', optimize=True)
    feature_graphic().save(IMAGES / 'google-play-feature-graphic-1024x500.png', optimize=True)


if __name__ == '__main__':
    main()
