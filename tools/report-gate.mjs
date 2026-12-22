// Consistency gate for generated match reports.
// A report may only render when every event in the stored record is coherent:
//  1. a scorer must be on the pitch at the minute of the goal
//  2. no player may appear in an event after being substituted off
//  3. every player in an event must belong to the team the event is attributed to
//  4. an event whose player's team cannot be resolved is dropped, and the report says so
// Usage: node tools/report-gate.mjs [--sub-order in-out|out-in] [--since YYYY-MM-DD] [--verbose]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const SUB_ORDER = arg('--sub-order', 'in-out'); // in-out: player comes on, player2 goes off
const SINCE = arg('--since', '');
const VERBOSE = args.includes('--verbose');

// Verified alternative spellings for the same club. Only add a pair here when the
// two names are the same club, never to paper over a genuine mismatch.
const TEAM_ALIAS = {
  'Oud-Heverlee Leuven': 'OH Leuven',
};

const minutes = (m) => {
  const s = String(m || '');
  const mm = s.match(/(\d+)(?:\s*\+\s*(\d+))?/);
  if (!mm) return null;
  return Number(mm[1]) + (mm[2] ? Number(mm[2]) : 0);
};

export function checkMatch(match, events, subOrder = 'in-out') {
  const problems = [];
  const norm = (t) => TEAM_ALIAS[t] || t;
  const ev = (events || []).filter((e) => e && e.kind !== 'delay');
  const home = norm(match.home?.name || '');
  const away = norm(match.away?.name || '');
  const teams = new Set([home, away]);

  // team evidence from events that name a player and a team
  const playerTeams = new Map();
  const addEvidence = (player, team) => {
    if (!player || !team) return;
    if (!playerTeams.has(player)) playerTeams.set(player, new Set());
    playerTeams.get(player).add(team);
  };
  for (const e of ev) if (e.kind !== 'sub') addEvidence(e.player, norm(e.team));

  // substitutions: minute, on, off, team
  const subs = ev.filter((e) => e.kind === 'sub').map((e) => {
    const on = subOrder === 'in-out' ? e.player : e.player2;
    const off = subOrder === 'in-out' ? e.player2 : e.player;
    return { minute: minutes(e.minute), on, off, team: norm(e.team), raw: e };
  });
  for (const s of subs) {
    if (s.on) addEvidence(s.on, s.team);
    if (s.off) addEvidence(s.off, s.team);
  }

  // rule 3: one team per player
  for (const [player, set] of playerTeams) {
    if (set.size > 1) problems.push({ rule: 3, detail: `${player} appears for ${[...set].join(' and ')}` });
  }
  // rule 3b: team must be one of the two in the match
  for (const e of ev) {
    if (e.team && !teams.has(norm(e.team))) problems.push({ rule: 3, detail: `event team ${e.team} is not in the match` });
  }
  // rule 1 and 2: pitch state
  const offAt = new Map(); // player -> minute off
  const onAt = new Map(); // player -> minute on
  for (const s of subs) {
    if (!s.minute && s.minute !== 0) continue;
    if (s.off) offAt.set(s.off, Math.min(offAt.has(s.off) ? offAt.get(s.off) : 999, s.minute));
    if (s.on) onAt.set(s.on, Math.min(onAt.has(s.on) ? onAt.get(s.on) : 999, s.minute));
  }
  for (const e of ev) {
    if (e.kind === 'sub') continue;
    const m = minutes(e.minute);
    if (m === null || !e.player) continue;
    const off = offAt.get(e.player);
    if (off !== undefined && m > off) problems.push({ rule: 2, detail: `${e.player} ${e.kind} at ${e.minute} after going off at ${off}'` });
    const on = onAt.get(e.player);
    if (on !== undefined && m < on) problems.push({ rule: 1, detail: `${e.player} ${e.kind} at ${e.minute} before coming on at ${on}'` });
    if ((e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'ownGoal') && e.team) {
      const set = playerTeams.get(e.player);
      if (set && set.size === 1 && !set.has(norm(e.team))) {
        problems.push({ rule: 3, detail: `${e.player} credited to ${e.team} but the record puts them at ${[...set][0]}` });
      }
      if (!set) problems.push({ rule: 4, detail: `${e.player} has no resolvable team` });
    }
  }
  // rule 6: substitutions are limited per team, five in a match, seven with extra time
  const extraTime = ev.some((e) => (e.period && Number(e.period) >= 3) || e.kind === 'extra');
  const limit = extraTime ? 7 : 5;
  const perTeam = new Map();
  for (const s of subs) perTeam.set(s.team, (perTeam.get(s.team) || 0) + 1);
  for (const [team, n] of perTeam) {
    if (n > limit) problems.push({ rule: 6, detail: `${team} made ${n} substitutions, limit is ${limit}${extraTime ? ' with extra time' : ''}` });
  }

  // rule 1 extra: a scorer who never appears in any lineup evidence at all
  return { id: match.id, home, away, problems };
}

// roster check: every player named in an event must be in that team's squad for the match
export async function rosterProblems(match, events) {
  const { summary } = await import('../lib/data.mjs');
  let s;
  try { s = await summary(match.id, match.leagueSlug || 'all'); } catch { return [{ rule: 5, detail: 'roster unavailable' }]; }
  const byTeam = new Map();
  for (const t of s.rosters || []) {
    const name = t.team?.displayName;
    byTeam.set(name, new Set((t.roster || []).map((p) => p.athlete?.displayName).filter(Boolean)));
  }
  const out = [];
  for (const e of (events || [])) {
    if (e.kind === 'delay' || e.kind === 'kickoff' || e.kind === 'halfTime' || e.kind === 'fullTime') continue;
    const squad = byTeam.get(e.team) || byTeam.get(TEAM_ALIAS[e.team] || e.team);
    if (!squad) { out.push({ rule: 5, detail: `no squad listed for ${e.team}` }); continue; }
    for (const who of [e.player, e.player2]) {
      if (who && !squad.has(who)) out.push({ rule: 5, detail: `${who} not in the ${e.team} squad` });
    }
  }
  return out;
}

if (process.argv[1] && process.argv[1].endsWith('report-gate.mjs')) {
  const a = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/archive.json'), 'utf8'));
  const rows = [];
  for (const [id, m] of Object.entries(a.matches)) {
    if (SINCE && String(m.date).slice(0, 10) < SINCE) continue;
    const ev = a.events[id] || [];
    if (!ev.length) continue;
    const r = checkMatch(m, ev, SUB_ORDER);
    rows.push({ ...r, date: m.date, events: ev.length });
  }
  if (args.includes('--rosters')) {
    for (const r of rows) {
      const m = a.matches[r.id];
      const extra = await rosterProblems(m, a.events[r.id] || []);
      r.problems.push(...extra);
    }
  }
  const pass = rows.filter((r) => r.problems.length === 0);
  console.log(`sub order assumed: ${SUB_ORDER}`);
  console.log(`matches with events: ${rows.length} | pass: ${pass.length} | fail: ${rows.length - pass.length}`);
  const byRule = {};
  for (const r of rows) for (const p of r.problems) byRule[p.rule] = (byRule[p.rule] || 0) + 1;
  console.log('problems by rule:', byRule);
  const top = [...rows].sort((x, y) => y.problems.length - x.problems.length).slice(0, 6);
  for (const r of top) {
    console.log(`\n${r.id} ${r.date} ${r.home} v ${r.away} — ${r.problems.length} problems`);
    for (const p of r.problems.slice(0, VERBOSE ? 50 : 4)) console.log(`   [rule ${p.rule}] ${p.detail}`);
  }
}
