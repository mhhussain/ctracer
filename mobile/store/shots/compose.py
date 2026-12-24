#!/usr/bin/env python3
"""Turns raw simulator screenshots into store screenshots.

python3 store/shots/compose.py <raw folder> <output folder>   (needs Pillow and the Inter font)
iPhone, iPad and Android phone pictures get a one-line caption above the real screen. Android
tablet pictures stay as captured: Google asks for no added text on large screens.
"""
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

FONT = '/usr/share/fonts/opentype/inter/Inter-Bold.otf'
TOP, BOTTOM = (24, 32, 58), (10, 13, 26)
CAPTIONS = {
    'drill': 'See why each answer\nis right or wrong',
    'learn': 'Every exam domain,\nready to read offline',
    'task': 'Key rules and pitfalls\nfor each topic',
    'card': 'Flash cards that bring back\nwhat you miss',
    'results': 'Find the domains\nthat need more work',
    'practice': 'Pick 10, 20 or 40\nquestions and go',
}
SIZES = {
    'iphone-6.9': (1320, 2868),
    'iphone-6.3': (1206, 2622),
    'ipad-13': (2064, 2752),
    'android-phone': (1080, 1920),
    'android-7in': (1080, 1920),
    'android-10in': (1440, 2560),
}
PLAIN = {'android-7in', 'android-10in'}


def compose(raw, caption):
    w, h = raw.size
    col = Image.new('RGB', (1, h))
    for y in range(h):
        t = y / (h - 1)
        col.putpixel((0, y), tuple(round(a + (b - a) * t) for a, b in zip(TOP, BOTTOM)))
    img = col.resize((w, h))
    d = ImageDraw.Draw(img)

    band = round(h * 0.17)  # Google: added text within the top 20% of the picture
    font = ImageFont.truetype(FONT, round(min(w * 0.064, h * 0.034)))
    d.multiline_text((w / 2, band / 2 + h * 0.006), caption, font=font, fill=(244, 247, 252), anchor='mm',
                     align='center', spacing=round(font.size * 0.28))

    margin = round(h * 0.022)
    sh = h - band - margin
    sw = round(w * sh / h)
    shot = raw.resize((sw, sh), Image.LANCZOS)
    x, y, r = (w - sw) // 2, band, round(w * 0.045)
    mask = Image.new('L', (sw * 2, sh * 2), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, sw * 2 - 1, sh * 2 - 1], radius=r * 2, fill=255)
    img.paste(shot, (x, y), mask.resize((sw, sh), Image.LANCZOS))
    line = max(2, w // 400)
    d.rounded_rectangle([x - line, y - line, x + sw + line - 1, y + sh + line - 1], radius=r + line,
                        outline=(74, 88, 128), width=line)
    return img


def main():
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    for device, size in SIZES.items():
        if not (src / device).is_dir():
            print(f'{device}: no new screenshots, keeping the old ones')
            continue
        (out / device).mkdir(parents=True, exist_ok=True)
        for n, (name, caption) in enumerate(CAPTIONS.items(), 1):
            raw = Image.open(src / device / f'{name}.png').convert('RGB')
            if raw.size != size:
                sys.exit(f'{device}/{name}.png is {raw.size}, expected {size}')
            img = raw if device in PLAIN else compose(raw, caption)
            img.save(out / device / f'{n}-{name}.png', optimize=True)


if __name__ == '__main__':
    main()
