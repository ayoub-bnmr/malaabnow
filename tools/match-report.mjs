// Match reports written from the match record we store, and nothing else.
// Every sentence is a template with numbers filled in from data/archive.json.
// If the record does not hold a fact, the report leaves it out and says so.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { arTeam, arPlayer } from '../lib/ar-names.mjs';
import { arVenue, arCity } from '../lib/ar-places.mjs';
import { checkMatch, rosterProblems } from './report-gate.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const COMP = {
  'eng.1': ['Premier League', 'الدوري الإنجليزي الممتاز'],
  'esp.1': ['LaLiga', 'الدوري الإسباني'],
  'ita.1': ['Serie A', 'الدوري الإيطالي'],
  'ger.1': ['Bundesliga', 'الدوري الألماني'],
  'fra.1': ['Ligue 1', 'الدوري الفرنسي'],
  'por.1': ['Primeira Liga', 'الدوري البرتغالي'],
  'ned.1': ['Eredivisie', 'الدوري الهولندي'],
  'tur.1': ['Süper Lig', 'الدوري التركي'],
  'bel.1': ['Belgian Pro League', 'الدوري البلجيكي'],
  'mar.1': ['Botola Pro', 'البطولة الوطنية المغربية'],
};

const L = {
  en: {
    goals: 'Goals',
    cards: 'Cards',
    none: 'No goal or card event was stored for this match.',
    noneGoals: 'No goal event was stored for this match.',
    noneCards: 'No card event was stored for this match.',
    yellow: 'Yellow',
    red: 'Red',
    penalty: 'penalty',
    how: 'Where these numbers come from',
    howBody: (used, missing) =>
      `Taken from the match record we store: ${used.join(', ')}. ` +
      (missing.length ? `The record holds no ${missing.length > 1 ? missing.slice(0, -1).join(', ') + ' or ' + missing[missing.length - 1] : missing[0]} data for this match, so none is shown.` : ''),
    facts: 'Match facts',
    form: 'Form',
    formLine: 'Last five results this season, before this match',
    h2h: 'Previous meetings we hold',
    h2hLine: '',
    table: 'Table movement',
    tableBefore: 'before',
    tableAfter: 'after',
    win: 'W', draw: 'D', loss: 'L',
    subs: 'Substitutions',
    noneSubs: 'No substitution was stored for this match.',
    competition: 'Competition',
    kickoff: 'Kick-off',
    venue: 'Venue',
    score: 'Final score',
    updated: 'Record last updated',
  },
  ar: {
    goals: 'الأهداف',
    cards: 'البطاقات',
    none: 'لا يوجد أي حدث هدف أو بطاقة محفوظ لهذه المباراة.',
    noneGoals: 'لا يوجد حدث هدف محفوظ لهذه المباراة.',
    noneCards: 'لا يوجد حدث بطاقة محفوظ لهذه المباراة.',
    yellow: 'صفراء',
    red: 'حمراء',
    penalty: 'ركلة جزاء',
    how: 'من أين جاءت الأرقام',
    howBody: (used, missing) =>
      `مأخوذ من سجل المباراة المحفوظ لدينا: ${used.join('، ')}. ` +
      (missing.length ? `السجل لا يحتوي على ${missing.join(' أو ')} لهذه المباراة، لذلك لا نعرضها.` : ''),
    facts: 'معطيات المباراة',
    form: 'الحالة',
    formLine: 'آخر خمس نتائج هذا الموسم قبل هذه المباراة',
    h2h: 'مواجهات سابقة محفوظة لدينا',
    h2hLine: '',
    table: 'حركة الترتيب',
    tableBefore: 'قبل',
    tableAfter: 'بعد',
    win: 'ف', draw: 'ت', loss: 'خ',
    subs: 'التبديلات',
    noneSubs: 'لا يوجد أي تبديل محفوظ لهذه المباراة.',
    competition: 'البطولة',
    kickoff: 'موعد البداية',
    venue: 'الملعب',
    score: 'النتيجة النهائية',
    updated: 'آخر تحديث للسجل',
  },
};

const AR_DATE = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
const AR_MONTH = ['يناير', 'فبراير', 'مارس', 'أبريل', 'ماي', 'يونيو', 'يوليوز', 'غشت', 'شتنبر', 'أكتوبر', 'نونبر', 'دجنبر'];
const EN_MONTH = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const EN_DAY = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function when(iso, lang) {
  const d = new Date(iso);
  const hh = String(d.getUTCHours()).padStart(2, '0');
  const mm = String(d.getUTCMinutes()).padStart(2, '0');
  if (lang === 'ar') {
    return `${AR_DAY_SAFE(d)} ${d.getUTCDate()} ${AR_MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}، ${hh}:${mm} بالتوقيت العالمي`;
  }
  return `${EN_DAY[d.getUTCDay()]} ${d.getUTCDate()} ${EN_MONTH[d.getUTCMonth()]} ${d.getUTCFullYear()}, ${hh}:${mm} UTC`;
}
function AR_DAY_SAFE(d) { return AR_DATE[d.getUTCDay()]; }

function placeOf(match, lang) {
  const v = match.venue || '';
  const c = match.city || '';
  if (lang !== 'ar') return [v, c].filter(Boolean).join(', ');
  return [arVenue(v), arCity(c)].filter(Boolean).join('، ');
}

function compName(slug, lang, fallback) {
  const c = COMP[slug];
  if (c) return lang === 'ar' ? c[1] : c[0];
  return fallback || slug;
}

export function reportFacts(match, events) {
  const ev = (events || []).filter((e) => e && e.kind !== 'delay');
  const goals = ev.filter((e) => e.kind === 'goal' || e.kind === 'penalty' || e.kind === 'ownGoal');
  const cards = ev.filter((e) => e.kind === 'yellow' || e.kind === 'red');
  const subs = ev.filter((e) => e.kind === 'sub');
  return {
    goals,
    cards,
    subs,
    hasLineups: false,
    hasPossession: false,
    hasShots: false,
  };
}

export function reportFor(lang, match, events) {
  const t = L[lang] || L.en;
  const f = reportFacts(match, events);
  const teamName = (n) => (lang === 'ar' ? arTeam(n) : n);
  const playerName = (n) => (lang === 'ar' ? arPlayer(n) : n);
  const home = teamName(match.home.name);
  const away = teamName(match.away.name);
  const hs = match.score?.h ?? '';
  const as = match.score?.a ?? '';
  const title = `${home} ${hs}-${as} ${away}`;
  const standfirst = [
    compName(match.leagueSlug, lang, match.leagueTitle),
    when(match.date, lang),
    placeOf(match, lang) || null,
  ].filter(Boolean).join(' · ');

  const goals = f.goals.map((e) => {
    const pen = e.kind === 'penalty' ? ` (${t.penalty})` : e.kind === 'ownGoal' ? (lang === 'ar' ? ' (هدف في مرماه)' : ' (own goal)') : '';
    return { minute: e.minute || '', player: playerName(e.player || ''), team: teamName(e.team || ''), pen };
  });
  const cards = f.cards.map((e) => ({
    minute: e.minute || '',
    kind: e.kind === 'red' ? t.red : t.yellow,
    player: playerName(e.player || ''),
    team: teamName(e.team || ''),
  }));

  const used = lang === 'ar'
    ? ['النتيجة النهائية', 'أحداث الأهداف', 'أحداث البطاقات']
    : ['final score', 'goal events', 'card events'];
  const missing = [];
  if (!f.hasLineups) missing.push(lang === 'ar' ? 'التشكيلات' : 'lineups');
  if (!f.hasPossession) missing.push(lang === 'ar' ? 'الاستحواذ' : 'possession');
  if (!f.hasShots) missing.push(lang === 'ar' ? 'التسديدات' : 'shot');

  const subs = f.subs.map((e) => ({
    minute: e.minute || '',
    in: playerName(e.player || ''),
    out: playerName(e.player2 || ''),
    team: teamName(e.team || ''),
  }));

  const place = placeOf(match, lang);
  const hs2 = Number(match.score?.h), as2 = Number(match.score?.a);
  let lead = title;
  if (Number.isFinite(hs2) && Number.isFinite(as2)) {
    if (lang === 'ar') {
      lead = hs2 === as2
        ? `تعادل ${home} و${away} ${hs}-${as}.`
        : hs2 > as2 ? `فاز ${home} على ${away} ${hs}-${as}.` : `فاز ${away} على ${home} ${as}-${hs}.`;
      lead += ` في ${compName(match.leagueSlug, lang, match.leagueTitle)}، على ${place || 'الملعب المذكور'}، يوم ${when(match.date, lang)}.`;
    } else {
      lead = hs2 === as2
        ? `${home} and ${away} drew ${hs}-${as}.`
        : hs2 > as2 ? `${home} beat ${away} ${hs}-${as}.` : `${away} beat ${home} ${as}-${hs}.`;
      lead += ` ${compName(match.leagueSlug, lang, match.leagueTitle)}, at ${place || 'the venue listed below'} on ${when(match.date, lang)}.`;
    }
  }

  return { title, standfirst, lead, goals, cards, subs, place, used, missing, how: t.how, howBody: t.howBody(used, missing), updated: t.updated, labels: t, archivedAt: match.archivedAt || '' };
}

// A report only renders when the record passes the consistency gate.
export async function gateReport(match, events, { rosters = true } = {}) {
  const base = checkMatch(match, events, 'in-out');
  const problems = [...base.problems];
  if (rosters) problems.push(...(await rosterProblems(match, events)));
  return { ok: problems.length === 0, problems };
}

export function reportHtml(lang, match, events) {
  const r = reportFor(lang, match, events);
  const t = r.labels;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const list = (rows, empty) => (rows.length
    ? `<ul class="leagues">${rows.map((x) => `<li>${x}</li>`).join('')}</ul>`
    : `<p class="muted">${esc(empty)}</p>`);
  const goalRows = r.goals.map((g) => `<b>${esc(g.minute)}</b> · ${esc(g.player)} — ${esc(g.team)}${esc(g.pen)}`);
  const cardRows = r.cards.map((c) => `<b>${esc(c.minute)}</b> · ${esc(c.kind)} — ${esc(c.player)} (${esc(c.team)})`);
  const subRows = r.subs.map((s2) => (lang === 'ar'
    ? `<b>${esc(s2.minute)}</b> · يدخل ${esc(s2.in)} · يخرج ${esc(s2.out)} (${esc(s2.team)})`
    : `<b>${esc(s2.minute)}</b> · on ${esc(s2.in)} · off ${esc(s2.out)} (${esc(s2.team)})`));
  const facts = [
    `${t.competition}: ${compName(match.leagueSlug, lang, match.leagueTitle)}`,
    `${t.kickoff}: ${when(match.date, lang)}`,
    `${t.venue}: ${placeOf(match, lang)}`,
    `${t.score}: ${lang === 'ar' ? arTeam(match.home.name) : match.home.name} ${match.score?.h ?? ''}-${match.score?.a ?? ''} ${lang === 'ar' ? arTeam(match.away.name) : match.away.name}`,
  ];
  return `<article class="article">
<h1>${esc(r.title)}</h1>
<p class="muted small">${esc(r.standfirst)}</p>
<p class="lead">${esc(r.lead)}</p>
<section class="block"><h2>${esc(t.facts)}</h2><ul class="leagues">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul></section>
<section class="block"><h2>${esc(t.goals)}</h2>${list(goalRows, t.noneGoals)}</section>
<section class="block"><h2>${esc(t.cards)}</h2>${list(cardRows, t.noneCards)}</section>
<section class="block"><h2>${esc(t.subs)}</h2>${list(subRows, t.noneSubs)}</section>
<section class="block"><h2>${esc(r.how)}</h2><p>${esc(r.howBody)}</p></section>
</article>`;
}

function contextSections(lang, r, ctx) {
  if (!ctx) return '';
  const t = r.labels;
  const esc = (s2) => String(s2).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const day = (iso) => (lang === 'ar'
    ? `${new Date(iso).getUTCDate()} ${AR_MONTH[new Date(iso).getUTCMonth()]}`
    : `${new Date(iso).getUTCDate()} ${EN_MONTH[new Date(iso).getUTCMonth()].slice(0, 3)}`);
  const teamName = (n) => (lang === 'ar' ? arTeam(n) : n);
  const parts = [];
  const formRow = (label, rows) => {
    if (!rows || rows.length < 5) return null; // only a full five counts as form
    const items = rows.map((x) => {
      const res = x.result === 'W' ? t.win : x.result === 'L' ? t.loss : t.draw;
      return `<li>${esc(day(x.date))} · <b>${esc(res)}</b> ${esc(x.gf)}-${esc(x.ga)} ${lang === 'ar' ? 'ضد' : 'v'} ${esc(teamName(x.opponent))}</li>`;
    }).join('');
    return `<h3>${esc(label)}</h3><p class="muted small">${esc(t.formLine)}</p><ul class="leagues">${items}</ul>`;
  };
  const hf = formRow(`${teamName(ctx.homeName || '')}`, ctx.homeForm);
  const af = formRow(`${teamName(ctx.awayName || '')}`, ctx.awayForm);
  if (hf || af) parts.push(`<section class="block"><h2>${esc(t.form)}</h2>${hf || ''}${af || ''}</section>`);
  if (ctx.h2h && ctx.h2h.length) {
    const items = ctx.h2h.map((x) => `<li>${esc(day(x.date))} · ${esc(teamName(x.home))} ${esc(x.hs)}-${esc(x.as)} ${esc(teamName(x.away))}</li>`).join('');
    parts.push(`<section class="block"><h2>${esc(t.h2h)}</h2><ul class="leagues">${items}</ul></section>`);
  }
  if (ctx.table) {
    const mv = (side) => {
      const b = ctx.table.before[side];
      const a = ctx.table.after[side];
      if (!b || !a) return '';
      const arrow = a.rank < b.rank ? '↑' : a.rank > b.rank ? '↓' : '=';
      return `<li>${esc(teamName(side === 'home' ? ctx.homeName : ctx.awayName))}: ${esc(t.tableBefore)} ${b.rank} · ${esc(t.tableAfter)} ${a.rank} ${arrow} (${b.pts} → ${a.pts})</li>`;
    };
    parts.push(`<section class="block"><h2>${esc(t.table)}</h2><ul class="leagues">${mv('home')}${mv('away')}</ul></section>`);
  }
  return parts.join('');
}

// Embedded version for the match page: no h1, no article wrapper, one h2.
export function reportEmbed(lang, match, events, ctx = null) {
  const r = reportFor(lang, match, events);
  const ctxWithNames = ctx ? { ...ctx, homeName: match.home?.name || '', awayName: match.away?.name || '' } : null;
  const t = r.labels;
  const esc = (s2) => String(s2).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const list = (rows, empty) => (rows.length
    ? `<ul class="leagues">${rows.map((x) => `<li>${x}</li>`).join('')}</ul>`
    : `<p class="muted">${esc(empty)}</p>`);
  const goalRows = r.goals.map((g) => `<b>${esc(g.minute)}</b> · ${esc(g.player)} — ${esc(g.team)}${esc(g.pen)}`);
  const cardRows = r.cards.map((c) => `<b>${esc(c.minute)}</b> · ${esc(c.kind)} — ${esc(c.player)} (${esc(c.team)})`);
  const subRows = r.subs.map((s2) => (lang === 'ar'
    ? `<b>${esc(s2.minute)}</b> · يدخل ${esc(s2.in)} · يخرج ${esc(s2.out)} (${esc(s2.team)})`
    : `<b>${esc(s2.minute)}</b> · on ${esc(s2.in)} · off ${esc(s2.out)} (${esc(s2.team)})`));
  const facts = [
    `${t.competition}: ${compName(match.leagueSlug, lang, match.leagueTitle)}`,
    `${t.kickoff}: ${when(match.date, lang)}`,
    `${t.venue}: ${placeOf(match, lang)}`,
    `${t.score}: ${lang === 'ar' ? arTeam(match.home.name) : match.home.name} ${match.score?.h ?? ''}-${match.score?.a ?? ''} ${lang === 'ar' ? arTeam(match.away.name) : match.away.name}`,
  ];
  return `<section class="block" id="report">
  <h2>${esc(lang === 'ar' ? 'تقرير المباراة' : 'Match report')}</h2>
  <p>${esc(r.lead)}</p>
  <h3>${esc(t.facts)}</h3><ul class="leagues">${facts.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>
  <h3>${esc(t.goals)}</h3>${list(goalRows, t.noneGoals)}
  <h3>${esc(t.cards)}</h3>${list(cardRows, t.noneCards)}
  <h3>${esc(t.subs)}</h3>${list(subRows, t.noneSubs)}
  ${contextSections(lang, r, ctxWithNames)}
  <h3>${esc(r.how)}</h3><p>${esc(r.howBody)}</p>
</section>`;
}

// ---- preview writer (not part of the site build) ----
if (process.argv[1] && process.argv[1].endsWith('match-report.mjs')) {
  const id = process.argv[2];
  const lang = process.argv[3] || 'en';
  const a = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/archive.json'), 'utf8'));
  const m = a.matches[id];
  if (!m) { console.error('no such match', id); process.exit(1); }
  const body = reportHtml(lang, m, a.events[id] || []);
  const html = `<!DOCTYPE html><html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="assets/app.css">
<style>body{background:#f6f7f9}main{max-width:760px;margin:0 auto;padding:18px}</style>
</head><body><main>${body}</main></body></html>`;
  const out = path.join(ROOT, `preview-report-${lang}.html`);
  fs.writeFileSync(out, html);
  console.log(out);
}
