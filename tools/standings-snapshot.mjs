// Append a standings snapshot per league so table movement becomes computable.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { standings } from '../lib/data.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LEAGUES = ['eng.1', 'esp.1', 'ita.1', 'ger.1', 'fra.1', 'por.1', 'ned.1', 'tur.1', 'bel.1', 'mar.1'];
const at = new Date().toISOString();
const lines = [];
for (const lg of LEAGUES) {
  try {
    const table = await standings(lg);
    const entries = table?.[0]?.entries || [];
    if (!entries.length) continue;
    const teams = {};
    for (const e of entries) teams[e.team] = { rank: e.rank, pts: e.pts, played: e.played };
    lines.push(JSON.stringify({ at, league: lg, teams }));
  } catch (e) { console.error('snapshot failed', lg, e.message); }
}
if (lines.length) fs.appendFileSync(path.join(ROOT, 'data/standings-history.jsonl'), lines.join('\n') + '\n');
console.log('standings snapshots:', lines.length);
