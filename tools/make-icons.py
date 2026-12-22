#!/usr/bin/env python3
"""Draw the app icon set for MalaabNow: dark tile, white M, green dot.

Same visual language as the old KooraNow mark (letter + live dot), letter changed
because the brand changed. Run after any brand change; pwa-build copies these
straight into dist/icons/.
"""
import os
from PIL import Image, ImageDraw, ImageFont

BG = (11, 18, 32)
GREEN = (34, 197, 94)
WHITE = (255, 255, 255)
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'pwa', 'icons')
LETTER = 'M'
LETTER_FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def draw(size, letter_ratio=0.62, dot_ratio=0.13, maskable=False):
    S = size * 4  # draw big, downscale for clean edges
    img = Image.new('RGBA', (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if maskable:
        # maskable icons get cropped to a circle by the launcher: fill the tile
        d.rectangle([0, 0, S, S], fill=BG)
    else:
        d.rounded_rectangle([0, 0, S - 1, S - 1], radius=int(S * 0.22), fill=BG)

    f = ImageFont.truetype(LETTER_FONT, int(S * letter_ratio))
    box = d.textbbox((0, 0), LETTER, font=f)
    w, h = box[2] - box[0], box[3] - box[1]
    # sit the letter a little left of centre so the live dot never crosses its stem
    lx = S * (0.455 if not maskable else 0.50)
    d.text((lx - w / 2 - box[0], (S - h) / 2 - box[1] + S * 0.04), LETTER, font=f, fill=WHITE)

    r = S * dot_ratio
    cx, cy = S * (0.715 if not maskable else 0.675), S * (0.265 if not maskable else 0.300)
    d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=GREEN)
    return img.resize((size, size), Image.LANCZOS)


targets = [
    ('icon-512.png', 512, 0.50, False),
    ('icon-192.png', 192, 0.50, False),
    ('icon-144.png', 144, 0.50, False),
    ('apple-touch-icon.png', 180, 0.50, False),
    ('favicon-32.png', 32, 0.54, False),
    ('icon-maskable-512.png', 512, 0.42, True),
    ('icon-maskable-192.png', 192, 0.42, True),
]
for name, size, ratio, mask in targets:
    im = draw(size, letter_ratio=ratio, dot_ratio=0.115 if not mask else 0.095, maskable=mask)
    p = os.path.join(OUT, name)
    im.save(p)
    print('wrote', name, size)
