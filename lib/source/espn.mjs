// ESPN provider. Everything ESPN-specific lives in this file: endpoints, response
// shapes, normalisation into our own event object. Swap this file for a licensed
// feed and the pages do not change.
import { getJson } from './http.mjs';

const SITE = 'https://site.api.espn.com/apis/site/v2/sports/soccer';
const ROOT_SITE = 'https://site.api.espn.com/apis/site/v2/sports';

export const id = 'espn';
export const label = 'ESPN';
export const licence = 'ESPN public endpoints. No commercial licence: replace before monetising at scale.';

function pickTeam(c) {
  const t = c.team || {};
  return {
    id: t.id, name: t.displayName || t.name || '', short: t.shortDisplayName || t.name || '',
    abbr: t.abbreviation || '', logo: t.logo || (t.logos && t.logos[0] && t.logos[0].href) || '',
    score: c.score !== undefined && c.score !== '' ? String(c.score) : null,
    winner: !!c.winner, shootout: c.shootoutScore ?? null,
  };
}

export function normalizeEvent(e, leagueSlug = null, leagueTitle = null) {
  const c = (e.competitions && e.competitions[0]) || {};
  const st = c.status || e.status || {};
  const type = st.type || {};
  const comps = c.competitors || [];
  const home = comps.find((x) => x.homeAway === 'home') || comps[0] || {};
  const away = comps.find((x) => x.homeAway === 'away') || comps[1] || {};
  const venue = c.venue || e.venue || {};
  const broadcasts = (c.geoBroadcasts || c.broadcasts || []).map((b) => ({
    region: b.region || '', media: (b.media && (b.media.shortName || b.media.name)) || '',
    type: (b.type && b.type.shortName) || 'TV',
  })).filter((b) => b.media);
  return {
    id: String(e.id),
    date: e.date || c.date,
    leagueSlug,
    leagueTitle: leagueTitle || '',
    leagueId: (e.uid || '').match(/l:(\d+)/)?.[1] || '',
    home: pickTeam(home), away: pickTeam(away),
    state: type.state || 'pre',
    completed: !!type.completed,
    statusName: type.name || '',
    detail: type.shortDetail || type.detail || '',
    clock: st.displayClock || '',
    venue: venue.fullName || '',
    city: (venue.address && venue.address.city) || '',
    country: (venue.address && venue.address.country) || '',
    broadcasts,
    note: (c.notes && c.notes[0] && c.notes[0].headline) || '',
  };
}


export async function scoreboard(dateYmd, leagueSlug = 'all') {
  const d = await getJson(`${SITE}/${leagueSlug}/scoreboard?dates=${dateYmd}&limit=500`);
  return (d.events || []).map((e) => normalizeEvent(e, leagueSlug === 'all' ? null : leagueSlug));
}

// Any ESPN sport (basketball, tennis, racing, mma…), same normalised event shape.
export async function anyScoreboard(sportPath, leagueSlug, dateYmd) {
  const q = dateYmd ? `?dates=${dateYmd}` : '';
  const d = await getJson(`${ROOT_SITE}/${sportPath}/${leagueSlug}/scoreboard${q}`);
  return (d.events || []).map((e) => normalizeEvent(e, `${sportPath}/${leagueSlug}`));
}

export async function summary(eventId, leagueSlug = 'all') {
  return getJson(`${SITE}/${leagueSlug}/summary?event=${eventId}`);
}

export async function standings(leagueSlug) {
  const d = await getJson(`https://site.api.espn.com/apis/v2/sports/soccer/${leagueSlug}/standings`);
  const groups = [];
  for (const child of d.children || []) {
    const st = child.standings || {};
    const entries = st.entries || [];
    if (!entries.length) continue;
    groups.push({
      name: child.name || st.name || 'Table',
      entries: entries.map((en) => {
        const stats = {};
        for (const s of en.stats || []) stats[s.name] = s.value ?? s.displayValue;
        return {
          team: en.team?.displayName || '', short: en.team?.shortDisplayName || '',
          logo: en.team?.logos?.[0]?.href || '',
          rank: stats.rank ?? 0,
          played: stats.gamesPlayed, win: stats.wins, draw: stats.ties, loss: stats.losses,
          gf: stats.pointsFor, ga: stats.pointsAgainst,
          gd: (stats.pointDifferential !== undefined ? stats.pointDifferential : (stats.pointsFor - stats.pointsAgainst)),
          pts: stats.points, form: stats.form || '',
        };
      }).sort((a, b) => (a.rank || 99) - (b.rank || 99)),
    });
  }
  return groups;
}

