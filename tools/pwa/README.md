# KooraNow PWA kit

Turns the static KooraNow site into an installable app, with no store and no money.
One build step, applied to the finished `dist/` folder.

## Run it

```bash
node tools/pwa/pwa-build.mjs dist /kooranow
```

- `dist` = the folder you deploy (the one that already contains `ar/`, `en/`, `assets/`).
- `/kooranow` = the base path the site is served from.

Put that line in `deploy.sh` **after** the build and **before** `git add -A && git commit && git push`.
It has to run on every build: a content rebuild that skips it would delete `sw.js`, `pwa/`,
`icons/` and the app pages from the repo.

Exit status 0 and a line like `pwa: sw k1 base /kooranow injected 1500 pages, skipped 11` means it worked.

## What it adds

| Path | What it is |
| --- | --- |
| `sw.js` | Service worker at the site root, so its scope is the whole site (GitHub Pages cannot send `Service-Worker-Allowed`, so it cannot live in a subfolder). |
| `pwa/manifest-<lang>.webmanifest` | One manifest per edition: own `start_url`, `lang`, `dir`, so an app installed from the English page opens English. |
| `pwa/offline-<lang>.html` | Offline page per edition, precached. |
| `icons/` | 192/512 any + 192/512 maskable, apple-touch-icon 180, favicon 32. |
| `<lang>/app/index.html` | Install page per edition, with the Android and iOS steps. |
| `app/index.html` | Language-detecting redirect to the right install page, for one shareable link. |
| every page | `<link rel="manifest">`, icons, apple meta, service-worker registration, and a floating "install" button that appears only when the browser says the app is installable. Also an "App" link in the footer. |

Nothing in the site's own markup is rewritten. The injected block is wrapped in
`<!--koora-pwa--> ... <!--/koora-pwa-->` and skipped if it is already there, so the step is idempotent.

## Behaviour

- Pages: network first with a 6s timeout, cached copy on failure, then the offline page.
  A page the user never opened offline gets the offline page, not a substitute page.
- CSS/JS/icons: stale-while-revalidate.
- ESPN team logos: cache first. ESPN scoreboard API: network first, cached on failure, so
  scores still refresh from the last saved response when offline.
- Ad scripts and analytics: not intercepted at all, so they behave exactly as on the web.
- `SW_VERSION` in `pwa-build.mjs` is deliberately fixed (`k1`) so an hourly rebuild does not
  re-download the shell for every installed user. Bump it only when the service-worker code changes.

## Verify after deploy

```bash
curl -sI https://ayoub-bnmr.github.io/kooranow/sw.js | head -3
curl -s  https://ayoub-bnmr.github.io/kooranow/pwa/manifest-ar.webmanifest | head -5
curl -s  https://ayoub-bnmr.github.io/kooranow/ar/ | grep -c 'rel="manifest"'
```

`pwa-test.mjs` and `app-window-test.mjs` are the headless Chrome checks used before handoff
(they need a local `python3 -m http.server` on the dist and a Chrome on `--remote-debugging-port=9222`).
