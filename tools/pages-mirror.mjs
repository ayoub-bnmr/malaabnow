#!/usr/bin/env node
// Mirror the built site for Cloudflare Pages.
//
// The publish build is rooted at /malaabnow on ayoub-bnmr.github.io, and its
// canonicals already point at https://malaabnow.pages.dev (CANONICAL_ORIGIN). The
// Pages copy is the same bytes with the two differences that rooting implies: the
// project prefix leaves every path, and the origin in the few absolute URLs that
// still carry it becomes the Pages domain. No rebuild, so the two copies can never
// drift apart in content.
//
//   node tools/pages-mirror.mjs            # dist -> dist-pages
//
import fs from 'node:fs';
import path from 'node:path';

const SRC = process.env.DIST_DIR || 'dist';
const OUT = process.env.PAGES_DIR || 'dist-pages';
const FROM_ORIGIN = 'https://ayoub-bnmr.github.io';
const TO_ORIGIN = 'https://malaabnow.pages.dev';
const BASE = process.env.BASE_PATH || '/malaabnow';

const REWRITE = /\.(html|xml|txt|json|js|css|webmanifest)$/i;

fs.rmSync(OUT, { recursive: true, force: true });

let copied = 0;
let rewritten = 0;

// The sibling sites (alboutola, canchalibre, golbrasil) are separate brands that
// publish under the github.io path. They are not part of the MalaabNow copy Google
// should index, so the mirror leaves them out.
const SKIP_TOP = new Set(['alboutola', 'canchalibre', 'golbrasil', '.github']);

function walk(dir, rel = '') {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!rel && entry.isDirectory() && SKIP_TOP.has(entry.name)) continue;
    const from = path.join(dir, entry.name);
    const relPath = rel ? `${rel}/${entry.name}` : entry.name;
    const to = path.join(OUT, relPath);
    if (entry.isDirectory()) {
      fs.mkdirSync(to, { recursive: true });
      walk(from, relPath);
      continue;
    }
    fs.mkdirSync(path.dirname(to), { recursive: true });
    if (REWRITE.test(entry.name)) {
      let text = fs.readFileSync(from, 'utf8');
      const before = text;
      if (BASE) {
        text = text.split(`${FROM_ORIGIN}${BASE}`).join(TO_ORIGIN);
        text = text.split(`"${BASE}/`).join('"/');
        text = text.split(`'${BASE}/`).join("'/");
        text = text.split(`(${BASE}/`).join('(/');
      } else {
        text = text.split(FROM_ORIGIN).join(TO_ORIGIN);
      }
      if (text !== before) rewritten++;
      fs.writeFileSync(to, text);
    } else {
      fs.copyFileSync(from, to);
    }
    copied++;
  }
}

walk(SRC);
console.log(`pages mirror: ${copied} files, ${rewritten} rewritten, ${OUT}`);
