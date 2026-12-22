#!/usr/bin/env python3
"""Resolve kickoff times to Morocco local time using the system timezone database.

Node's bundled ICU carries a stale Morocco rule (it reports +00:00 in December,
where the real offset is +01:00), so the build asks Python, whose tzdata is current.
Reads a JSON list of ISO instants, writes a JSON map of ISO -> {t: "HH:MM", d: "YYYY-MM-DD", off: "+01:00"}.
"""
import json, sys
from datetime import datetime, timezone
from zoneinfo import ZoneInfo

src, dst = sys.argv[1], sys.argv[2]
iso_list = json.load(open(src))
out = {}
tz = ZoneInfo('Africa/Casablanca')
for iso in iso_list:
    try:
        dt = datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(timezone.utc)
    except Exception:
        continue
    loc = dt.astimezone(tz)
    off = loc.strftime('%z')
    out[iso] = {
        't': loc.strftime('%H:%M'),
        'd': loc.strftime('%Y-%m-%d'),
        'off': f"{off[:3]}:{off[3:]}" if off else '',
    }
json.dump(out, open(dst, 'w'))
print(f'resolved {len(out)} kickoff times to Morocco time')
