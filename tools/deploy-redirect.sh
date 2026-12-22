#!/bin/bash
# Publish kooranow.surge.sh as a pure 301 redirect to the MalaabNow GitHub Pages site.
# Surge prints "ROUTER is a Pro feature" but applies the rules; verified live.
set -e
cd /downloads/kooranow
export PATH=/tmp/host/node_modules/.bin:$PATH
V=/home/sandbox/.vault/surge-static-hosting-ayoubtest07-gmail-com-5b202f
EMAIL=$(cat "$V/username"); PASS=$(cat "$V/password")
TOK=$(curl -s -u "$EMAIL:$PASS" -X POST https://surge.surge.sh/token | python3 -c "import json,sys;print(json.load(sys.stdin)['token'])")
SURGE_LOGIN="$EMAIL" SURGE_TOKEN="$TOK" surge --project /downloads/kooranow/surge-redirect --domain kooranow.surge.sh 2>&1 | tail -2
for p in / /ar/ /ar/team/al-nassr/ /en/league/ksa.1/; do
  printf "%s -> " "$p"; curl -s -o /dev/null -w "%{http_code} %{redirect_url}\n" "https://kooranow.surge.sh$p"
done
