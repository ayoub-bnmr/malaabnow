#!/bin/bash
# Build and publish MalaabNow to both hosts:
#   primary  https://ayoub-bnmr.github.io/malaabnow/ (indexable, own robots.txt)
#   mirror   https://kooranow.surge.sh               (pure 301 to the primary)
set -e
cd /downloads/kooranow
KEY=/downloads/kooranow/.deploy_key
V=/home/sandbox/.vault/surge-static-hosting-ayoubtest07-gmail-com-5b202f

# 1. GitHub Pages build (subpath)
export BASE_PATH=${BASE_PATH:-/malaabnow}
export SITE_ORIGIN=${SITE_ORIGIN:-https://ayoub-bnmr.github.io}
export BRAND=${BRAND:-MalaabNow}
node tools/team-schedules.mjs --spread || echo "team schedules: skipped"
node tools/season-archive.mjs || echo "season archive: skipped"
node tools/standings-snapshot.mjs || echo "standings snapshot: skipped"
node tools/report-cache.mjs || echo "report gate cache: skipped"
node tools/news-cards.mjs || echo "news images: skipped"
node build.mjs 2>&1 | grep -E 'translate allowance|news pool|ABORT' || true
COUNT=$(find dist -name '*.html' | wc -l)
if [ "$COUNT" -lt 500 ]; then echo "ABORT: dist has $COUNT html files"; exit 1; fi
# installable app: must run on every build, a rebuild without it deletes sw.js, pwa/, icons/ and the app pages
node tools/news-cards.mjs || echo "news images: skipped"
node tools/pwa/pwa-build.mjs dist "$BASE_PATH"
# per-match / league / day share cards: pages point their og:image at these, so a
# deploy that skips them publishes pages whose preview image 404s on Facebook
python3 tools/og.py --manifest dist/og-manifest.json --out dist/assets/og || echo "og cards skipped"
# the app breaks silently if this step is ever skipped: fail the deploy here
node tools/pwa-check.mjs local
rm -rf /tmp/koora-push && cp -a dist /tmp/koora-push
cd /tmp/koora-push
git init -q
git config user.email "ayoubbnmrtech@gmail.com"
git config user.name "Ayoub Bnmr"
git add -A
git commit -qm "MalaabNow build $(date -u +%Y-%m-%dT%H:%MZ)" >/dev/null
GIT_SSH_COMMAND="ssh -i $KEY -o StrictHostKeyChecking=no" git push -q --force ${REPO:-git@github.com:ayoub-bnmr/malaabnow.git} HEAD:main
echo "github: pushed $COUNT pages"
# after the push, confirm the app is really served (reports, never fails the deploy)
node /downloads/kooranow/tools/pwa-check.mjs live || true
# the sitemap must be served from a path we own, in the same commit as the pages:
# a sitemap that 404s is the one thing Google reports on every submitted sitemap
SM=$(curl -s -o /dev/null -w '%{http_code}' "$SITE_ORIGIN$BASE_PATH/sitemap.xml")
KIDS=$(curl -s "$SITE_ORIGIN$BASE_PATH/sitemap.xml" | grep -c '<sitemap>')
echo "sitemap: $SM with $KIDS children"
if [ "$SM" != "200" ] || [ "$KIDS" -lt 2 ]; then echo "WARN: sitemap not served as expected"; fi
cd /downloads/kooranow

# 2. surge is a pure redirect now (tools/deploy-redirect.sh); no mirror deploy
# 3. the rename: every old /kooranow/ URL gets a redirect stub to the same page
# under /malaabnow/ (GitHub Pages cannot send a 301 header, so: meta refresh +
# canonical + JS). Rebuilt from the same dist on every deploy so it never goes stale.
node tools/old-path-redirect.mjs
rm -rf /tmp/koora-old-push && cp -a /tmp/koora-old /tmp/koora-old-push
cd /tmp/koora-old-push
git init -q
git config user.email "ayoubbnmrtech@gmail.com"
git config user.name "Ayoub Bnmr"
git add -A
git commit -qm "old path redirects $(date -u +%Y-%m-%dT%H:%MZ)" >/dev/null
GIT_SSH_COMMAND="ssh -i $KEY -o StrictHostKeyChecking=no" git push -q --force git@github.com:ayoub-bnmr/kooranow.git HEAD:main
echo "github: old /kooranow/ paths pushed as redirects"
cd /downloads/kooranow

# 4. tell the indexers (same dist, no second build: the first one is the deploy)
if [ "${FAST:-0}" = "1" ]; then echo "indexnow: skipped (fast lane; the full deploy submits)"; else node tools/indexnow.mjs | tail -1; fi
