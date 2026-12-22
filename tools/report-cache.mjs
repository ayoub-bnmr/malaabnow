// Precompute which matches may carry a generated report. Fail-closed: a match
// missing from this file gets no report.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gateReport } from './match-report.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const a = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/archive.json'), 'utf8'));
const ALL = process.argv.includes('--all');
let prev = { matches: {} };
try { prev = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/report-gate.json'), 'utf8')); } catch {}
const out = {};
let ok = 0, bad = 0, skipped = 0;
for (const [id, m] of Object.entries(a.matches)) {
  const ev = a.events[id] || [];
  if (!ev.length) continue;
  if (m.score?.h === undefined || m.score?.h === null || m.score?.a === null) continue;
  // already decided and the record has not been re-archived since: keep the verdict
  const was = prev.matches?.[id];
  if (!ALL && was && prev.at && m.archivedAt && m.archivedAt <= prev.at) { out[id] = was; was.ok ? ok++ : bad++; skipped++; continue; }
  const r = await gateReport(m, ev, { rosters: true });
  out[id] = { ok: r.ok, problems: r.problems.slice(0, 6) };
  r.ok ? ok++ : bad++;
}
fs.writeFileSync(path.join(ROOT, 'data/report-gate.json'), JSON.stringify({ at: new Date().toISOString(), ok, bad, matches: out }, null, 1));
console.log(`gate cache: ${ok} pass, ${bad} fail (${skipped} reused)`);
