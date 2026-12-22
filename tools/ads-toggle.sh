#!/bin/bash
# Turn the ad placements on or off, rebuild, deploy, and log the change.
# usage: tools/ads-toggle.sh on|off "<reason>"
set -e
MODE="$1"; REASON="${2:-no reason given}"
cd /downloads/kooranow
python3 - "$MODE" "$REASON" <<'PY'
import json, sys, datetime
mode, reason = sys.argv[1], sys.argv[2]
a = json.load(open('ads.json'))
a['enabled'] = (mode == 'on')
json.dump(a, open('ads.json','w'), indent=1, ensure_ascii=False)
entry = {'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
         'action': 'ads_on' if mode=='on' else 'ads_off', 'reason': reason}
open('data/ad-review.jsonl','a').write(json.dumps(entry, ensure_ascii=False) + '\n')
print('ads.json enabled =', a['enabled'])
PY
node build.mjs > /tmp/ads-build.log 2>&1
python3 tools/og.py --manifest dist/og-manifest.json --out dist/assets/og >/dev/null 2>&1 || true
COUNT=$(find dist -type f | wc -l)
if [ "$COUNT" -lt 500 ]; then echo "ABORT: dist has $COUNT files"; exit 1; fi
export PATH=/tmp/host/node_modules/.bin:$PATH
V=/home/sandbox/.vault/surge-static-hosting-ayoubtest07-gmail-com-5b202f
EMAIL=$(cat "$V/username"); PASS=$(cat "$V/password")
TOK=$(curl -s -u "$EMAIL:$PASS" -X POST https://surge.surge.sh/token | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
SURGE_LOGIN="$EMAIL" SURGE_TOKEN="$TOK" surge --project /downloads/kooranow/dist --domain kooranow.surge.sh
echo "deployed with ads $MODE"
