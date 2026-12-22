// MalaabNow live layer: local times, 60s score refresh, live commentary from structured events.
(function () {
  var lang = document.body.getAttribute('data-lang') || 'en';
  var ESPN = 'https://site.api.espn.com/apis/site/v2/sports/soccer';

  // ---- local time rendering ----
  // Morocco keeps its own rule; browsers with an old tz database get it wrong, so for
  // Moroccan readers we keep the server-rendered Morocco time instead of converting.
  var deviceZone = '';
  try { deviceZone = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var keepServerTime = /^Africa\/Casablanca$/i.test(deviceZone) || /^Africa\/El_Aaiun$/i.test(deviceZone);

  function toLocal() {
    if (keepServerTime) return;
    // A date is not a clock: never rewrite <time datetime="YYYY-MM-DD"> to a local
    // time, or a "sources last checked" line becomes "19:00 EST" abroad.
    document.querySelectorAll('time[datetime]').forEach(function (el) {
      var dtAttr = el.getAttribute('datetime') || '';
      if (/^\d{4}-\d{2}-\d{2}$/.test(dtAttr) || el.hasAttribute('data-date-only')) return;
      if (el.dataset.localized) return;
      var d = new Date(el.getAttribute('datetime'));
      if (isNaN(d)) return;
      try {
        el.textContent = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: false, timeZoneName: 'short' });
        el.dataset.localized = '1';
      } catch (e) {}
    });
  }
  toLocal();

  // ---- scoreboard refresh ----
  var container = document.querySelector('[data-live-container]');
  var matchPage = document.querySelector('[data-match-page]');
  var dateKey = container ? container.getAttribute('data-date') : null;
  if (!dateKey && matchPage) {
    var t0 = document.querySelector('[data-role="kick"]');
    if (t0) {
      var d = new Date(t0.getAttribute('datetime'));
      dateKey = d.getUTCFullYear() + String(d.getUTCMonth() + 1).padStart(2, '0') + String(d.getUTCDate()).padStart(2, '0');
    }
  }

  function ymdToApi(s) { return s.replace(/-/g, ''); }

  function applyRow(row, ev) {
    var c = (ev.competitions || [])[0] || {};
    var st = (c.status || {}).type || {};
    var comps = c.competitors || [];
    var home = comps.filter(function (x) { return x.homeAway === 'home'; })[0];
    var away = comps.filter(function (x) { return x.homeAway === 'away'; })[0];
    var statusEl = row.querySelector('[data-role="status"]');
    var hs = row.querySelector('[data-role="hs"]');
    var as = row.querySelector('[data-role="as"]');
    var live = st.state === 'in';
    row.classList.toggle('live', live);
    if (statusEl) {
      // "FT" is English: on the Arabic edition the page has already rendered its own
      // word for full time, so the refresh keeps that instead of overwriting it.
      var label = live ? ((c.status || {}).displayClock || 'LIVE') : (st.completed ? ((statusEl.textContent || '').trim() || 'FT') : null);
      if (label) statusEl.textContent = label;
      statusEl.classList.toggle('live', live);
    }
    if (st.state !== 'pre') {
      if (hs && home && home.score !== undefined) hs.textContent = home.score;
      if (as && away && away.score !== undefined) as.textContent = away.score;
    }
  }

  function refreshBoard() {
    if (!dateKey) return;
    fetch(ESPN + '/all/scoreboard?dates=' + ymdToApi(dateKey) + '&limit=500')
      .then(function (r) { return r.json(); })
      .then(function (data) {
        var map = {};
        (data.events || []).forEach(function (e) { map[e.id] = e; });
        document.querySelectorAll('[data-match]').forEach(function (row) {
          var ev = map[row.getAttribute('data-match')];
          if (ev) applyRow(row, ev);
        });
        var up = document.querySelector('[data-role="updated"]');
        if (up) {
          var n = new Date();
          up.setAttribute('datetime', n.toISOString());
          // the page tells the reader every time on it is Morocco time, so the stamp is
          // Morocco time too, not whatever timezone the device happens to be in
          up.textContent = n.toLocaleTimeString('en-GB', { timeZone: 'Africa/Casablanca', hour: '2-digit', minute: '2-digit', hour12: false });
        }
      })
      .catch(function () {});
  }
  if (dateKey) { refreshBoard(); setInterval(refreshBoard, 60000); }

  // ---- match page: score + commentary ----
  if (matchPage) {
    var id = matchPage.getAttribute('data-match-page');
    var league = matchPage.getAttribute('data-league') || 'all';
    var commEl = document.querySelector('[data-comm]');
    var homeName = commEl ? commEl.getAttribute('data-home') : '';
    var awayName = commEl ? commEl.getAttribute('data-away') : '';
    var arMap = {};
    try { arMap = JSON.parse(commEl ? commEl.getAttribute('data-ar') || '{}' : '{}'); } catch (e) {}
    function disp(n) { return arMap[n] || n; }
    var tpl = null;
    fetch('/assets/commentary.json').then(function (r) { return r.json(); }).then(function (j) { tpl = j[lang] || j.en; }).catch(function () {});

    var seen = {};
    if (commEl) {
      commEl.querySelectorAll('li').forEach(function (li) { seen[(li.textContent || '').trim()] = 1; });
    }

    function line(ev, ctx) {
      if (!tpl) return '';
      var m = ev.clock && ev.clock.displayValue || '';
      var team = disp((ev.team && ev.team.displayName) || '');
      var p = (ev.participants || [])[0];
      var player = p && p.athlete ? p.athlete.displayName : '';
      var p2 = (ev.participants || [])[1];
      var player2 = p2 && p2.athlete ? p2.athlete.displayName : '—';
      var type = (ev.type && (ev.type.text || ev.type.type) || '').toLowerCase();
      var kind = null;
      if (ev.type && ev.type.type === 'own-goal') kind = 'ownGoal';
      else if (/goal/.test(type) && !/miss|attempt|disallow|no goal/.test(type)) kind = 'goal';
      else if (/penalty/.test(type) && ev.scoringPlay) kind = 'penalty';
      else if (/penalty.*(miss|saved)/.test(type)) kind = 'penaltyMissed';
      else if (/yellow/.test(type)) kind = 'yellow';
      else if (/red/.test(type)) kind = 'red';
      else if (/substitution/.test(type)) kind = 'sub';
      else if (/kickoff/.test(type)) kind = 'kickoff';
      else if (/halftime|half time/.test(type)) kind = 'halfTime';
      else if (/full time|match ends/.test(type)) kind = 'fullTime';
      else if (/var/.test(type)) kind = 'var';
      else if (/delay|interrupted/.test(type)) kind = 'delay';
      else if (/extra time/.test(type)) kind = 'extra';
      if (!kind) return '';
      try {
        switch (kind) {
          case 'kickoff': return tpl.kickoff(ctx.home, ctx.away);
          case 'halfTime': return tpl.halfTime(ctx.home, ctx.away, ctx.score);
          case 'fullTime': return tpl.fullTime(ctx.home, ctx.away, ctx.score);
          case 'goal': return tpl.goal(player || team, team, ctx.score, m);
          case 'ownGoal': return tpl.ownGoal(player || team, team, ctx.score, m);
          case 'penalty': return tpl.penalty(player || team, team, ctx.score, m);
          case 'penaltyMissed': return tpl.penaltyMissed(player || team, team, m);
          case 'yellow': return tpl.yellow(player || team, team, m);
          case 'red': return tpl.red(player || team, team, m);
          case 'sub': return tpl.sub(player || '—', player2, team, m);
          case 'var': return tpl.var(team, m);
          case 'delay': return tpl.delay(m);
          case 'extra': return tpl.extra();
        }
      } catch (e) {}
      return '';
    }

    function refreshMatch() {
      fetch(ESPN + '/' + league + '/summary?event=' + id)
        .then(function (r) { return r.json(); })
        .then(function (d) {
          var comp = (d.header && d.header.competitions && d.header.competitions[0]) || {};
          var comps = comp.competitors || [];
          var h = comps.filter(function (c) { return c.homeAway === 'home'; })[0];
          var a = comps.filter(function (c) { return c.homeAway === 'away'; })[0];
          var hs = document.querySelector('[data-role="hs"]');
          var as = document.querySelector('[data-role="as"]');
          var st = document.querySelector('.status');
          if (h && hs) hs.textContent = h.score;
          if (a && as) as.textContent = a.score;
          var status = (comp.status || {});
          var type = status.type || {};
          if (st) {
            st.textContent = type.state === 'in' ? (status.displayClock || 'LIVE') : (type.completed ? ((st.textContent || '').trim() || 'FT') : st.textContent);
            st.classList.toggle('live', type.state === 'in');
          }
          var scoreTxt = (h ? h.team.displayName : '') + ' ' + (h ? h.score : '') + '-' + (a ? a.score : '') + ' ' + (a ? a.team.displayName : '');
          var ctx = { home: homeName, away: awayName, score: scoreTxt };
          var ke = d.keyEvents || [];
          if (commEl) {
            var added = 0;
            ke.forEach(function (ev) {
              var text = line(ev, ctx);
              if (!text || seen[text]) return;
              seen[text] = 1;
              var li = document.createElement('li');
              var min = document.createElement('span');
              min.className = 'min';
              min.textContent = (ev.clock && ev.clock.displayValue) || '';
              var sp = document.createElement('span');
              sp.textContent = text;
              li.appendChild(min); li.appendChild(sp);
              commEl.insertBefore(li, commEl.firstChild);
              added++;
            });
            if (added && commEl.firstElementChild && commEl.firstElementChild.classList.contains('muted')) {
              commEl.removeChild(commEl.lastElementChild);
            }
          }
        })
        .catch(function () {});
    }
    refreshMatch();
    setInterval(refreshMatch, 45000);
  }
})();

// keep the current language pill in view inside the horizontally scrolling row
(function () {
  var on = document.querySelector('.langs .on');
  if (on && on.scrollIntoView && window.innerWidth <= 640) {
    try { on.scrollIntoView({ block: 'nearest', inline: 'center' }); } catch (e) { /* older engines */ }
  }
})();

// ---- pinned team ----
// A visitor picks one club and the home page shows it at the top from then on. Stored in
// this browser only (localStorage): no account, no cookie, nothing sent anywhere. The
// page it links to is built from the edition's own team base, so the pin follows the
// language the visitor is reading rather than the one they pinned in.
(function () {
  var KEY = 'mn_pin_team';
  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function save(v) {
    try {
      if (v) localStorage.setItem(KEY, JSON.stringify(v));
      else localStorage.removeItem(KEY);
    } catch (e) { /* private mode: the button simply does nothing */ }
  }

  var btn = document.querySelector('[data-pin-slug]');
  if (btn) {
    var slug = btn.getAttribute('data-pin-slug');
    var name = btn.getAttribute('data-pin-name') || '';
    var labelPin = btn.getAttribute('data-label-pin') || btn.textContent;
    var labelPinned = btn.getAttribute('data-label-pinned') || labelPin;
    var cur = read();
    var on = !!(cur && cur.slug === slug);
    btn.textContent = on ? labelPinned : labelPin;
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.addEventListener('click', function () {
      var now = read();
      var isOn = !!(now && now.slug === slug);
      save(isOn ? null : { slug: slug, name: name });
      btn.textContent = isOn ? labelPin : labelPinned;
      btn.setAttribute('aria-pressed', isOn ? 'false' : 'true');
    });
  }

  var slot = document.querySelector('[data-pinned-slot]');
  var pin = read();
  if (!slot || !pin || !pin.slug) return;
  var base = slot.getAttribute('data-team-base') || '';
  var label = slot.getAttribute('data-label') || '';
  var sec = document.createElement('section');
  sec.className = 'block pinnedteam';
  var h = document.createElement('h2');
  h.textContent = label;
  var a = document.createElement('a');
  a.className = 'pinrow';
  a.href = base + pin.slug + '/';
  a.textContent = pin.name || pin.slug;
  sec.appendChild(h);
  sec.appendChild(a);
  slot.appendChild(sec);
})();
