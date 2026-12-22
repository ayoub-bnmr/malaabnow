#!/usr/bin/env python3
"""Generate 1200x630 share cards for MalaabNow pages.

Reads a manifest written by build.mjs, downloads team badges once into a cache,
and renders one card per match, league and day page. Missing badges fall back to
a coloured disc with the club's initials, so a card is always produced.
"""
import json, os, sys, hashlib, argparse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image, ImageDraw, ImageFont

BG = (11, 18, 32)
BG2 = (18, 28, 46)
GREEN = (34, 197, 94)
WHITE = (255, 255, 255)
MUTED = (150, 170, 195)
FONT_DIR = '/usr/share/fonts/truetype/dejavu/'
W, H = 1200, 630


def font(size, bold=True):
    name = 'DejaVuSans-Bold.ttf' if bold else 'DejaVuSans.ttf'
    return ImageFont.truetype(FONT_DIR + name, size)


def cache_path(cache_dir, url):
    h = hashlib.sha1(url.encode()).hexdigest()[:20]
    return os.path.join(cache_dir, h + '.img')


def fetch_badge(url, cache_dir):
    if not url:
        return None
    p = cache_path(cache_dir, url)
    if not os.path.exists(p):
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=20) as r:
                data = r.read()
            if len(data) < 200:
                raise ValueError('too small')
            with open(p, 'wb') as f:
                f.write(data)
        except Exception:
            return None
    try:
        im = Image.open(p).convert('RGBA')
        return im
    except Exception:
        return None


def disc(draw, cx, cy, r, initials):
    draw.ellipse([cx - r, cy - r, cx + r, cy + r], fill=BG2, outline=GREEN, width=4)
    f = font(int(r * 0.8))
    draw.text((cx, cy), initials, font=f, fill=WHITE, anchor='mm')


def base_card():
    img = Image.new('RGB', (W, H), BG)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 80):
        d.line([(x, 0), (x, H)], fill=(15, 23, 39), width=1)
    d.rectangle([40, 40, W - 40, H - 40], outline=(30, 44, 66), width=2)
    # brand
    d.ellipse([72, 74, 96, 98], fill=GREEN)
    d.text((110, 86), 'MalaabNow', font=font(34), fill=WHITE, anchor='lm')
    return img, d


def badge_paste(img, badge, cx, cy, size):
    if badge is None:
        return False
    b = badge.copy()
    b.thumbnail((size, size), Image.LANCZOS)
    img.paste(b, (int(cx - b.width / 2), int(cy - b.height / 2)), b)
    return True


def initials(name):
    parts = [p for p in name.replace('-', ' ').split() if p]
    if not parts:
        return '?'
    if len(parts) == 1:
        return parts[0][:3].upper()
    return (parts[0][0] + parts[1][0]).upper()


def kickoff_text(iso):
    # ISO like 2026-12-19T17:30Z
    try:
        date, rest = iso.split('T')
        hhmm = rest[:5]
        return date, hhmm + ' UTC'
    except Exception:
        return iso, ''


def render_match(item, cache_dir, out_dir):
    img, d = base_card()
    d.text((W // 2, 150), item.get('league', '')[:46], font=font(28, False), fill=MUTED, anchor='mm')
    hb = fetch_badge(item.get('homeLogo'), cache_dir)
    ab = fetch_badge(item.get('awayLogo'), cache_dir)
    if not badge_paste(img, hb, 300, 300, 170):
        disc(d, 300, 300, 80, initials(item.get('home', '')))
    if not badge_paste(img, ab, 900, 300, 170):
        disc(d, 900, 300, 80, initials(item.get('away', '')))
    d.text((600, 300), 'VS', font=font(48), fill=GREEN, anchor='mm')
    d.text((300, 430), item.get('home', '')[:22], font=font(30), fill=WHITE, anchor='mm')
    d.text((900, 430), item.get('away', '')[:22], font=font(30), fill=WHITE, anchor='mm')
    date, time = kickoff_text(item.get('kickoff', ''))
    d.text((W // 2, 510), f'{date}  ·  {time}', font=font(32), fill=MUTED, anchor='mm')
    path = os.path.join(out_dir, f'match-{item["id"]}.png')
    img.save(path, optimize=True)
    return path


def render_league(item, out_dir):
    img, d = base_card()
    d.text((W // 2, 230), item.get('name', '')[:34], font=font(56), fill=WHITE, anchor='mm')
    d.text((W // 2, 310), item.get('country', ''), font=font(32, False), fill=MUTED, anchor='mm')
    d.text((W // 2, 420), 'Table · Results · Fixtures', font=font(34), fill=GREEN, anchor='mm')
    path = os.path.join(out_dir, f'league-{item["slug"]}.png')
    img.save(path, optimize=True)
    return path


def render_day(item, out_dir):
    img, d = base_card()
    d.text((W // 2, 220), item.get('label', '')[:30], font=font(64), fill=WHITE, anchor='mm')
    d.text((W // 2, 310), item.get('sub', ''), font=font(32, False), fill=MUTED, anchor='mm')
    d.text((W // 2, 420), f'{item.get("count", 0)} matches · live scores', font=font(34), fill=GREEN, anchor='mm')
    path = os.path.join(out_dir, f'day-{item["key"]}.png')
    img.save(path, optimize=True)
    return path


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--manifest', required=True)
    ap.add_argument('--out', required=True)
    ap.add_argument('--cache', default='/downloads/kooranow/data/cache/badges')
    args = ap.parse_args()

    os.makedirs(args.out, exist_ok=True)
    os.makedirs(args.cache, exist_ok=True)
    man = json.load(open(args.manifest))

    # warm the badge cache in parallel so rendering stays quick
    urls = set()
    for m in man.get('matches', []):
        for k in ('homeLogo', 'awayLogo'):
            if m.get(k):
                urls.add(m[k])
    with ThreadPoolExecutor(max_workers=10) as ex:
        list(ex.map(lambda u: fetch_badge(u, args.cache), urls))

    made = 0
    for m in man.get('matches', []):
        render_match(m, args.cache, args.out); made += 1
    for l in man.get('leagues', []):
        render_league(l, args.out); made += 1
    for d in man.get('days', []):
        render_day(d, args.out); made += 1
    print(f'cards written: {made} (badge cache entries: {len(os.listdir(args.cache))})')


if __name__ == '__main__':
    main()
