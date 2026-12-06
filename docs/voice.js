'use strict';
/* Inner Voice: short, context-aware nudges in the voice of a drier, more disciplined you.
   Library: voice-lib.js (IV_LIB). Everything here reads the same state as the rest of the app (S, day, status…),
   which app.js defines; these functions only run after it has loaded. Nothing leaves the device. */

const IV_PERS = {
  roast: { name: 'Intellectual roast', share: 25 },
  negotiator: { name: 'Rational negotiator', share: 25 },
  future: { name: 'Future self', share: 20 },
  interrupt: { name: 'Psychological interrupt', share: 15 },
  support: { name: 'Supportive', share: 15 },
};
const IV_PAT = {
  embedded_command: 'Embedded command', presupposition: 'Presupposition', pace_lead: 'Pacing & leading', double_bind: 'Double bind',
  future_pace: 'Future pacing', pattern_interrupt: 'Pattern interrupt', identity: 'Identity', yes_set: 'Yes-set', open_loop: 'Open loop',
  artfully_vague: 'Artful vagueness', reframe: 'Reframe', negation: 'Negation', truism: 'Truism', permission: 'Permission',
};
const IV_CTX = { not_started: 'Not started', not_logged: 'Not logged yet', in_progress: 'In progress', done: 'Done', missed_days: 'Missed days', rest_day: 'Rest day', low_energy: 'Low energy' };
const IV_HABIT = { build: 'building time', despite: 'one useful thing', move: 'movement', produce: 'making something', project: 'the project', outside: 'time outside', moment: 'a good moment', future: 'a gift to tomorrow' };
const IV_POSITIVE = new Set(['start', 'done', 'log']);
const IV_GENTLE = new Set(['permission', 'truism', 'pattern_interrupt']); // rest and low-energy days
const IV_RESTART = new Set(['reframe', 'permission', 'presupposition', 'double_bind', 'future_pace', 'identity', 'yes_set', 'artfully_vague', 'open_loop', 'truism']); // after missed days: small restarts, no pressure
const IV_NO_PRESSURE = new Set(['permission', 'identity', 'pace_lead', 'truism', 'future_pace', 'open_loop', 'artfully_vague']); // priorities done
const IV_WINDOW = 60 * 6e4, IV_REPEAT_DAYS = 14, IV_FLOOR = 0.4;

const ivFresh = () => ({
  cfg: { on: true, perDay: 4, wake: '07:30', sleep: '22:30', quietFrom: '', quietTo: '', roast: 2,
    pers: Object.fromEntries(Object.keys(IV_PERS).map(k => [k, true])), pats: Object.fromEntries(Object.keys(IV_PAT).map(k => [k, true])) },
  plan: {}, log: [], cur: null, snooze: 0, session: null,
});
function iv() {
  const f = ivFresh(), s = (S.iv ||= f);
  s.cfg = { ...f.cfg, ...s.cfg, pers: { ...f.cfg.pers, ...(s.cfg || {}).pers }, pats: { ...f.cfg.pats, ...(s.cfg || {}).pats } };
  s.plan ||= {}; s.log ||= [];
  return s;
}
const toMin = t => { const m = /^(\d{1,2}):(\d{2})$/.exec(String(t || '').trim()); return m ? +m[1] * 60 + +m[2] : null; };
const nowMin = (n = new Date()) => n.getHours() * 60 + n.getMinutes();
const clock = (n = new Date()) => { const h = n.getHours(), m = n.getMinutes(); return `${h % 12 || 12}${m ? ':' + pad(m) : ''}${h < 12 ? 'am' : 'pm'}`; };
const cap1 = s => s.charAt(0).toUpperCase() + s.slice(1);
function hash(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
// Waking window as [start, length] in minutes; a bedtime after midnight is treated as 23:59 so slots stay on their own day.
function ivSpan(c) { const w = toMin(c.wake) ?? 450, z = toMin(c.sleep) ?? 1350; return [w, Math.max(60, (z > w ? z : 1439) - w)]; }
function inQuiet(m, c = iv().cfg) {
  const a = toMin(c.quietFrom), b = toMin(c.quietTo); if (a == null || b == null || a === b) return false;
  return a < b ? m >= a && m < b : m >= a || m < b;
}

/* ---------- what's true right now (only real data) ---------- */
function ivFacts(now = new Date()) {
  const k = dkey(now), d = peek(k) || blankDay(), e = d.energy, c = iv().cfg;
  const n = doneCount(d), t = e && e !== 'rest' ? target(e) : 0;
  let streak = 0; for (let i = status(k) === 'none' ? 1 : 0; i < 1000; i++) { if (status(addDays(k, -i)) === 'none') break; streak++; }
  let missed = 0; for (let i = 1; i < 90; i++) { const kk = addDays(k, -i); if (kk < S.created || status(kk) !== 'none') break; missed++; }
  const recent = [1, 2, 3, 4, 5, 6, 7].filter(i => isActive(peek(addDays(k, -i)))).length;
  const [w, span] = ivSpan(c);
  const frac = Math.max(0, Math.min(1, ((nowMin(now) - w + 1440) % 1440) / span));
  const undone = S.checks.filter(x => !d.checks[x.id] && (!e || e === 'rest' || expected(x, e)));
  return { now, k, d, e, n, t, streak, missed, recent, frac, undone, active: isActive(d), st: status(k) };
}
function ivContext(f) {
  if (f.e === 'rest') return ['rest_day'];
  if (f.st === 'win') return ['done'];
  if (f.e === 'low') return ['low_energy'];
  const c = [];
  if (!f.active && f.missed >= 2) c.push('missed_days');
  const unticked = (f.d.focus > 0 && !f.d.checks.build) || (f.d.deliv.length > 0 && !f.d.checks.produce);
  if (unticked || (!f.active && f.frac >= 0.55 && f.recent >= 3 && f.missed < 2)) c.push('not_logged');
  c.push(f.active ? 'in_progress' : 'not_started');
  return c;
}
// What the person is probably doing, so the pattern fits the moment.
function ivState(f, ctx) {
  if (ctx[0] === 'done') return ['permission', 'identity'];
  if (ctx[0] === 'missed_days' || (f.recent <= 2 && f.k > addDays(S.created, 6))) return ['future_pace', 'identity', 'reframe'];
  const pc = patternCounts(f.k, 7), drifting = ['overthink', 'research', 'novelty', 'overplan'].some(p => (pc[p] || 0) >= 2);
  if ((!f.active && f.frac >= 0.5) || drifting) return ['pattern_interrupt', 'reframe'];
  return ['double_bind', 'presupposition', 'embedded_command'];
}

/* ---------- open loops only point at something real on the screen they open ---------- */
function ivInsight(key, k = dkey()) {
  if (key === 'best_weekday') {
    if (daysBetween(S.created, k) < 21) return null;
    const names = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], w = names.map(() => ({ win: 0, n: 0 }));
    for (let i = 1; i <= 56; i++) { const kk = addDays(k, -i); if (kk < S.created) break; const st = status(kk); if (st === 'rest') continue; const x = w[parse(kk).getDay()]; x.n++; if (st === 'win') x.win++; }
    const ranked = w.map((x, i) => ({ ...x, i, r: x.n ? x.win / x.n : 0 })).filter(x => x.n >= 2).sort((a, b) => b.r - a.r);
    if (ranked.length < 3 || ranked[0].win < 2 || ranked[0].r <= ranked[ranked.length - 1].r) return null;
    const b = ranked[0], lo = ranked[ranked.length - 1];
    return { title: `Your days count most on ${names[b.i]}s`, text: `${names[b.i]}: ${b.win} of ${b.n} counted. ${names[lo.i]}: ${lo.win} of ${lo.n}. Put the hard thing where the evidence says you show up.` };
  }
  if (key === 'top_pattern') {
    const [top] = Object.entries(patternCounts(k, 7)).sort((a, b) => b[1] - a[1]); const p = top && S.patterns.find(x => x.id === top[0]);
    if (!p || top[1] < 2) return null;
    return { title: `${p.icon} ${p.name}, ${top[1]} times this week`, text: PATTERN_FIX[p.id] || 'Name it when it happens. Then do the smallest version of the real thing.' };
  }
  if (key === 'drift_goal') {
    const r = rolling(7, k); if (r.eligible < 3) return null;
    const g = S.goals.slice(0, 3).map(g => ({ g, n: goalDays(g.id, k) })).filter(a => a.n < 3).sort((a, b) => a.n - b.n)[0]; if (!g) return null;
    const cs = S.checks.filter(c => c.goal === g.g.id);
    return { title: `${g.g.icon} ${g.g.name}: ${g.n} of the last 7 days`, text: `${cs.length ? `It's fed by ${cs.map(c => c.name.toLowerCase()).join(' and ')}. ` : ''}One 10-minute version today moves it from ${g.n} to ${g.n + 1}.` };
  }
  if (key === 'next_milestone') {
    const L = lifetime(), label = { hours: 'focused hours', deliv: 'deliverables shipped', days: 'active days', uncomf: 'hard things done' };
    for (const kind in label) { const m = nextMilestone(kind, L[kind]); if (m && m.pct >= 70 && L[kind] > 0) {
      const left = Math.round((m.goal - L[kind]) * 10) / 10;
      return { title: `${L[kind]} ${label[kind]}. Next milestone: ${m.goal}`, text: `${left} to go${kind === 'hours' ? `, about ${Math.ceil(left * 6)} ten-minute sessions` : ''}. Close enough to see from here.` }; } }
    return null;
  }
  if (key === 'week_vs_last') {
    let a = 0, b = 0; for (let i = 0; i < 7; i++) { a += (peek(addDays(k, -i)) || {}).focus || 0; b += (peek(addDays(k, -7 - i)) || {}).focus || 0; }
    if (!a && !b) return null;
    const h = x => `${Math.round(x / 6) / 10}h`;
    return { title: `Focus: ${h(a)} this week, ${h(b)} the week before`, text: a >= b ? 'Same direction as last week or better. Ten more minutes keeps it that way.' : `${Math.round((b - a))} minutes behind last week. Two short sessions close most of it.` };
  }
  return null;
}

/* ---------- variables: only real values, otherwise the fallback line ---------- */
function ivHabit(f, m, ctx) {
  const ids = new Set(S.checks.map(c => c.id)), undone = f.undone.map(c => c.id);
  if (ctx === 'not_logged') { if (f.d.focus > 0 && !f.d.checks.build && ids.has('build')) return 'build'; if (f.d.deliv.length && !f.d.checks.produce && ids.has('produce')) return 'produce'; }
  const tags = (m.habit_tags || []).filter(id => ids.has(id));
  if (tags.length) return tags.find(id => undone.includes(id)) || null;
  return undone[0] || null;
}
function ivRender(m, f, ctx) {
  const habit = ivHabit(f, m, ctx), chk = S.checks.find(c => c.id === habit);
  const proj = S.compass.month.title.trim();
  const V = {
    habit: chk ? IV_HABIT[chk.id] || chk.name.toLowerCase() : null,
    project: proj ? (proj.length > 28 ? proj.slice(0, 27) + '…' : proj) : null,
    minutes_today: f.d.focus > 0 ? f.d.focus : null,
    streak: f.streak >= 3 ? f.streak : null,
    done_count: f.t && f.n > 0 ? f.n : null, total_count: f.t || null,
    time_of_day: clock(f.now), energy: f.e && f.e !== 'rest' ? f.e : null,
    days_missed: f.missed >= 2 ? f.missed : null,
  };
  const fill = s => { let ok = true; const out = String(s || '').replace(/\{(\w+)\}/g, (_, v) => { if (V[v] == null) ok = false; return V[v] ?? ''; }); return ok && out.trim() ? cap1(out.trim()) : null; };
  const text = fill(m.text) || fill(m.fallback_text);
  if (!text) return null;
  const tagNeeded = (m.habit_tags || []).length && !['done', 'rest_day'].includes(ctx);
  if (tagNeeded && !habit) return null; // about a habit that's already done or not in the check-in
  return { text, habit };
}

/* ---------- choosing: safety first, then state fit, then what has worked on you ---------- */
function ivAllowed(m, ctx, c = iv().cfg, ignoreCfg = false) {
  if (!ignoreCfg && (!c.pers[m.personality] || !c.pats[m.pattern] || (m.secondary_pattern && !c.pats[m.secondary_pattern]))) return false;
  if (!m.contexts.includes(ctx)) return false;
  const pats = [m.pattern, m.secondary_pattern].filter(Boolean);
  if (ctx === 'rest_day' || ctx === 'low_energy') return pats.every(p => IV_GENTLE.has(p)) && m.intensity <= 1;
  if (ctx === 'missed_days') return IV_RESTART.has(m.pattern) && m.intensity <= Math.min(1, c.roast);
  if (ctx === 'done') return IV_NO_PRESSURE.has(m.pattern) && !pats.some(p => p === 'double_bind' || p === 'embedded_command') && m.intensity <= c.roast;
  return m.intensity <= c.roast;
}
function ivStats() {
  const now = Date.now(), by = { pat: {}, pers: {} };
  for (const e of iv().log) {
    if (e.via === 'test') continue;
    const pos = IV_POSITIVE.has(e.o) && e.ot - e.t <= IV_WINDOW, resolved = e.o || now - e.t > IV_WINDOW; if (!resolved) continue;
    for (const [g, key] of [['pat', e.p], ['pers', e.y]]) { const x = (by[g][key] ||= { n: 0, s: 0, nr: 0 }); x.n++; if (pos) x.s++; if (e.o === 'nr' || e.o === 'dismiss') x.nr++; }
  }
  return by;
}
// Bandit with a floor: (successes+1)/(trials+2) relative to an even prior, never below IV_FLOOR, so every pattern keeps appearing.
const ivArm = x => x ? Math.min(2, Math.max(IV_FLOOR, ((x.s + 1) / (x.n + 2)) / 0.5)) : 1;
function ivCandidates(now = new Date(), opt = {}) {
  const s = iv(), c = s.cfg, f = ivFacts(now), ctxs = opt.ctx ? [opt.ctx] : ivContext(f), st = ivState(f, ctxs), stats = ivStats();
  const today = s.log.filter(e => e.t >= new Date(now).setHours(0, 0, 0, 0) && e.via !== 'test');
  const usedToday = {}; today.forEach(e => { usedToday[e.p] = (usedToday[e.p] || 0) + 1; });
  const last = s.log.filter(e => e.via !== 'test').at(-1), recentIds = new Set(s.log.filter(e => now - e.t < IV_REPEAT_DAYS * 864e5).map(e => e.m));
  for (const ctx of ctxs) { // a primary safety context never falls through to a pushier one
    let list = IV_LIB.filter(m => ivAllowed(m, ctx, c, opt.ignoreCfg) && (!opt.pers || m.personality === opt.pers) && (!opt.pat || m.pattern === opt.pat))
      .filter(m => !m.requires || ivInsight(m.requires, f.k))
      .map(m => { const r = ivRender(m, f, ctx); return r && { m, ctx, ...r }; }).filter(Boolean);
    if (!opt.preview) {
      const rot = list.filter(x => x.m.pattern !== (last && last.p) && (usedToday[x.m.pattern] || 0) < 2); if (rot.length) list = rot;
      const unseen = list.filter(x => !recentIds.has(x.m.id)); if (unseen.length) list = unseen;
    }
    list.forEach(x => { x.w = (IV_PERS[x.m.personality].share / 20) * ivArm(stats.pers[x.m.personality]) * ivArm(stats.pat[x.m.pattern]) * (st.includes(x.m.pattern) ? 1.8 : 1); });
    if (list.length) return list;
    if (['rest_day', 'done', 'low_energy', 'missed_days'].includes(ctx)) return [];
  }
  return [];
}
function ivPick(now, opt) {
  const list = ivCandidates(now, opt); if (!list.length) return null;
  let r = Math.random() * list.reduce((a, x) => a + x.w, 0);
  for (const x of list) { r -= x.w; if (r <= 0) return x; } return list.at(-1);
}

/* ---------- schedule: up to N a day inside waking hours, a random minute inside each window ---------- */
// Pure: the minutes (from midnight) a day's lines are due. Stable for a given day and settings.
function ivSlots(k, c = iv().cfg) {
  const sig = ivSig(c), [w, span] = ivSpan(c), n = Math.max(0, Math.min(4, +c.perDay || 0)), slots = [];
  for (let i = 0; i < n; i++) {
    const a = Math.round(w + span * i / n + 20), b = Math.round(w + span * (i + 1) / n - 20); if (b <= a) continue;
    let at = Math.round(a + hash(`${k}|${i}|${sig}`) * (b - a));
    while (at <= b && inQuiet(at, c)) at += 5; // slide out of quiet hours, but only within its own window
    if (at <= b) slots.push(at);
  }
  return slots;
}
const ivSig = c => [c.wake, c.sleep, c.quietFrom, c.quietTo, c.perDay].join('|');
function ivPlan(k = dkey()) {
  const s = iv(), c = s.cfg, sig = ivSig(c);
  if (s.plan[k] && s.plan[k].sig === sig) return s.plan[k];
  const slots = ivSlots(k, c), old = s.plan[k];
  s.plan[k] = { sig, slots, done: old ? old.done.filter(i => i < slots.length) : [] };
  for (const kk in s.plan) if (kk < addDays(dkey(), -2)) delete s.plan[kk];
  return s.plan[k];
}
const ivAt = (k, at) => { const [y, mo, d] = k.split('-').map(Number); return +new Date(y, mo - 1, d, Math.floor(at / 60), at % 60); };
const ivToday = (now = new Date()) => iv().log.filter(e => e.t >= new Date(now).setHours(0, 0, 0, 0) && e.t < +now + 1 && e.via !== 'test');
const ivSuppressed = (ctx, today) => (ctx === 'rest_day' && today.length >= 1) || (ctx === 'done' && today.some(e => e.c === 'done'));

/* ---------- delivery: one decision, shared by the page and the service worker ---------- */
let ivTimer = null, ivSessT = null;
const IS_PAGE = typeof document !== 'undefined';
// Marks due slots as handled and says whether a line should go out now ('slot' | 'snooze' | null).
function ivDue(now = new Date(), opt = {}) {
  const s = iv(), c = s.cfg; if (!c.on || !(+c.perDay)) return null;
  const k = dkey(now), m = nowMin(now), plan = ivPlan(k), ctx = ivContext(ivFacts(now))[0], today = ivToday(now);
  const cur = s.log.find(e => e.i === s.cur), quiet = inQuiet(m, c), busy = !opt.push && !!(cur && !cur.o && now - cur.t < 45 * 6e4), held = quiet || busy || ivSuppressed(ctx, today);
  let via = null;
  const ahead = opt.push ? 1 : 0; // minutes
  if (s.snooze && +now + ahead * 6e4 >= s.snooze && !quiet) { s.snooze = 0; if (!held) via = 'snooze'; }
  const due = plan.slots.map((at, i) => ({ at, i })).filter(x => x.at <= m + ahead - (opt.grace || 0) && !plan.done.includes(x.i));
  if (due.length) {
    due.forEach(x => plan.done.push(x.i));
    const latest = due.at(-1); // slots missed while nothing was running are skipped, not stacked
    if (!via && m - latest.at <= 120 && !held && today.length < +c.perDay) via = 'slot';
  }
  return via;
}
function ivMakeEntry(via, now = new Date()) {
  const s = iv(), pick = ivPick(now); if (!pick) return null;
  const e = { i: uid(), m: pick.m.id, p: pick.m.pattern, s: pick.m.secondary_pattern || '', y: pick.m.personality, c: pick.ctx, h: pick.habit || '', text: pick.text, link: pick.m.deep_link || 'today', t: +now, o: null, ot: 0, via };
  s.log.push(e); if (s.log.length > 600) s.log.splice(0, s.log.length - 600);
  s.cur = e.i;
  return e;
}
const ivNotifActions = ctx => ivActionsFor(ctx).filter(([a]) => a !== 'nr').slice(0, 2).map(([action, title]) => ({ action, title }));
const ivNotifOpts = e => ({ body: e.text, tag: 'inner-voice', renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data: { id: e.i }, actions: ivNotifActions(e.c) });
async function ivSystem(title, body, data, actions = []) {
  if (!('Notification' in self) || Notification.permission !== 'granted') return false;
  try {
    const reg = IS_PAGE ? await navigator.serviceWorker?.getRegistration() : self.registration;
    const opts = { body, tag: 'inner-voice', renotify: true, icon: 'icon-192.png', badge: 'icon-192.png', data };
    if (reg) { await reg.showNotification(title, { ...opts, actions: actions.slice(0, Notification.maxActions || 2) }); return true; }
    new Notification(title, opts); return true;
  } catch (e) { return false; }
}
function ivActionsFor(ctx) {
  if (ctx === 'rest_day') return [['rest', 'Resting, on purpose'], ['nr', 'Not this one']];
  if (ctx === 'done') return [['log', 'Log one more'], ['nr', 'Not this one']];
  const base = [['start', 'Start 10 min'], ['done', 'Already did it'], ['log', 'Log it'], ['snooze', 'In 30 min'], ['rest', 'Resting today'], ['nr', 'Not this one']];
  return ctx === 'low_energy' ? [base[1], base[2], base[0], base[4], base[5]] : base;
}
function ivDeliver(via = 'slot', now = new Date()) {
  const e = ivMakeEntry(via, now); if (!e) return null;
  save();
  if (document.hidden) ivSystem('Levers', e.text, { id: e.i }, ivNotifActions(e.c));
  ivRefresh();
  return e;
}
function ivTick(now = new Date(), fromPush = false) {
  const s = iv(), c = s.cfg; ivSessionCheck();
  clearTimeout(ivTimer);
  if (!c.on || !(+c.perDay)) return;
  // In the background with push connected, the service worker delivers; the page would only double it.
  if (document.hidden && ivPushOn() && !iv().push.err) return; // the push server has it (unless the last sync failed)
  // With push on, the server's knock goes first; the page's own timer only steps in 3 minutes later if it never came.
  const via = ivDue(now, { grace: ivPushOn() && !fromPush ? 3 : 0 }); save();
  if (via) ivDeliver(via, now);
  const m = nowMin(now), plan = ivPlan(dkey(now)), grace = ivPushOn() ? 3 : 0, next = plan.slots.filter((at, i) => at + grace > m && !plan.done.includes(i))[0];
  const nextAt = Math.min(next != null ? (next + grace - m) * 6e4 - now.getSeconds() * 1e3 : Infinity, s.snooze ? ivSnoozeAt(now) - now : Infinity); // a held snooze waits for quiet hours to end, not a busy loop
  if (nextAt < 864e5) ivTimer = setTimeout(() => ivTick(), Math.max(1000, nextAt + 500)); // fires if the page is still alive
}

/* ---------- background push: a tiny timer server wakes the service worker at the times below ---------- */
const IV_PUSH_URL = ''; // set after deploying /push (Cloudflare Worker); can be overridden in settings
const ivPushOn = () => !!(iv().push && iv().push.endpoint);
// Every time a line could go out in the next few days, as epoch ms. Today honours what's already been sent and suppression.
// When a snooze will actually fire: ivDue holds it through quiet hours, so then it's the end of them.
function ivSnoozeAt(now = new Date()) {
  const s = iv(), c = s.cfg; if (!s.snooze) return 0;
  const from = new Date(Math.max(s.snooze, +now)); if (!inQuiet(nowMin(from), c)) return s.snooze; // past and not held: due now
  const qe = toMin(c.quietTo); if (qe == null) return 0;
  const e = new Date(from); e.setHours(0, qe, 0, 0); if (+e <= +from) e.setDate(e.getDate() + 1); return +e;
}
function ivUpcoming(now = new Date(), days = 3) {
  const s = iv(), c = s.cfg; if (!c.on || !(+c.perDay)) return [];
  const k0 = dkey(now), m = nowMin(now), ctx = ivContext(ivFacts(now))[0], today = ivToday(now), plan = ivPlan(k0), out = [];
  let left = ivSuppressed(ctx, today) ? 0 : +c.perDay - today.length;
  if (ctx === 'rest_day' || ctx === 'done') left = Math.min(left, 1);
  plan.slots.forEach((at, i) => { if (at > m && !plan.done.includes(i) && left-- > 0) out.push(ivAt(k0, at)); });
  for (let dd = 1; dd <= days; dd++) { const k = addDays(k0, dd); ivSlots(k, c).forEach(at => out.push(ivAt(k, at))); }
  const sz = ivSnoozeAt(now); if (sz && !(dkey(new Date(sz)) === k0 && ivSuppressed(ctx, today))) out.push(sz);
  return [...new Set(out)].sort((a, b) => a - b).slice(0, 40);
}
const b64u = buf => btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64u = str => { const s = str.replace(/-/g, '+').replace(/_/g, '/'), b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, ch => ch.charCodeAt(0)); };
const ivPushReg = async () => IS_PAGE ? navigator.serviceWorker?.ready : self.registration;
async function ivPushPost(path, body) {
  const url = (iv().push && iv().push.url || IV_PUSH_URL).replace(/\/+$/, '');
  const r = await fetch(url + path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) throw new Error(`${r.status} ${await r.text().catch(() => '')}`.trim());
  return r.json().catch(() => ({}));
}
// Sends the schedule when it changed (or every 12 hours). Returns true when the server has the latest.
let ivPushBusy = Promise.resolve();
function ivPushSync(force = false) { return (ivPushBusy = ivPushBusy.then(() => ivPushSyncNow(force), () => ivPushSyncNow(force))); }
async function ivPushSyncNow(force) {
  if (!IS_PAGE && !await ivWorkerState()) return false; // the app may have changed things (or turned push off) since
  const s = iv(); if (!ivPushOn()) return false;
  const reg = await ivPushReg(), sub = await reg?.pushManager?.getSubscription();
  if (!sub) { s.push.endpoint = ''; s.push.err = 'The subscription was removed. Connect again.'; if (IS_PAGE) save(); return false; }
  const times = s.cfg.on ? ivUpcoming() : [], sig = sub.endpoint + '|' + times.join(',');
  if (!force && s.push.sig === sig && Date.now() - (s.push.at || 0) < 12 * 36e5) return true;
  try { await ivPushPost('/schedule', { subscription: sub.toJSON(), times }); s.push.sig = sig; s.push.at = Date.now(); s.push.err = ''; s.push.endpoint = sub.endpoint; }
  catch (err) { s.push.err = `Couldn't reach the push server (${err.message || err}).`; }
  if (IS_PAGE) save();
  return !s.push.err;
}
let ivPushT = null;
function ivPushSoon() { if (!IS_PAGE || !ivPushOn()) return; clearTimeout(ivPushT); ivPushT = setTimeout(() => ivPushSync(), 2500); }
async function ivPushConnect(url) {
  const s = iv(); s.push = { ...(s.push || {}), url: (url || IV_PUSH_URL).trim(), err: '' };
  if (!s.push.url) throw new Error('Add the push server address first.');
  if (!('PushManager' in self)) throw new Error('This browser has no web push here. On iPhone, open Levers from the home screen icon (iOS 16.4+).');
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') throw new Error('Notifications are blocked for Levers in system settings.');
  const base = s.push.url.replace(/\/+$/, ''), r = await fetch(base + '/vapid'); if (!r.ok) throw new Error(`The server answered ${r.status}.`);
  const { key } = await r.json(), reg = await ivPushReg();
  let sub = await reg.pushManager.getSubscription();
  if (sub && sub.options && sub.options.applicationServerKey && b64u(sub.options.applicationServerKey) !== key) { await sub.unsubscribe(); sub = null; }
  sub ||= await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: unb64u(key) });
  s.push.endpoint = sub.endpoint; s.push.sig = ''; save();
  if (!await ivPushSync(true)) throw new Error(s.push.err);
  return true;
}
async function ivPushDisconnect() {
  clearTimeout(ivPushT); await ivPushBusy.catch(() => {}); // a sync already on its way must land before the unsubscribe
  const s = iv(), reg = await ivPushReg(), sub = await reg?.pushManager?.getSubscription();
  if (sub) { await ivPushPost('/unsubscribe', { endpoint: sub.endpoint }).catch(() => {}); await sub.unsubscribe().catch(() => {}); }
  s.push = { url: s.push ? s.push.url : '' }; save(); await mirrorNow();
}

/* ---------- what the service worker did while the app was closed ---------- */
// Outbox records: { k, done[], snooze, entry? }. Applied in order; entries the page already has are skipped.
function ivApplyOutbox(out) {
  const s = iv(); let last = null;
  for (const r of out || []) {
    if (r.k) { const plan = ivPlan(r.k); (r.done || []).forEach(i => { if (!plan.done.includes(i)) plan.done.push(i); }); }
    if (r.snz && s.snooze === r.snz[0]) s.snooze = r.snz[1]; // only if the app hasn't set a newer snooze since
    if (r.close) { const e = s.log.find(x => x.i === r.close); if (e && !e.o) { e.o = 'dismiss'; e.ot = r.t || Date.now(); } if (s.cur === r.close) s.cur = null; }
    if (r.entry && !s.log.some(e => e.i === r.entry.i)) { s.log.push(r.entry); last = r.entry; }
  }
  const held = s.log.find(e => e.i === s.cur);
  if (last && !last.o && Date.now() - last.t < 3 * 36e5 && !(held && !held.o && held.t > last.t)) s.cur = last.i;
  return !!(out && out.length);
}
async function ivMergeOutbox() {
  let out; try { out = await idb.get('iv-outbox'); } catch (e) { return false; }
  if (!out || !out.length) return false;
  ivApplyOutbox(out); save(); await mirrorNow(); // the worker must see the merged state before the records go
  const ids = new Set(out.map(r => r.id)); // remove only what was merged, in case the worker appended meanwhile
  try { const now = (await idb.get('iv-outbox')) || []; await idb.set('iv-outbox', now.filter(r => !ids.has(r.id))); } catch (e) { /* retried next time */ }
  return true;
}
// Service worker side of a push: same rules as the page, using the mirrored state.
// Worker side: the latest state the app mirrored, plus what earlier pushes already did.
async function ivWorkerState() {
  const snap = await idb.get('state').catch(() => null); if (!snap) return null;
  S = migrate(snap);
  const out = (await idb.get('iv-outbox').catch(() => null)) || [];
  ivApplyOutbox(out); return out;
}
async function ivOnPush(now = new Date()) {
  const out = await ivWorkerState(); if (!out) return null;
  const snz0 = iv().snooze;
  const via = ivDue(now, { push: true }), e = via ? ivMakeEntry(via, now) : null, k = dkey(now);
  out.push({ id: uid(), k, done: ivPlan(k).done.slice(), entry: e, ...(iv().snooze !== snz0 ? { snz: [snz0, iv().snooze] } : {}) });
  await idb.set('iv-outbox', out.slice(-200));
  return e;
}

/* ---------- responses ---------- */
const IV_ACK = ['Filed.', 'Evidence, not intention.', 'Boring. Correct.', 'The ledger noticed.', 'Quietly done.', 'That one\'s real now.'];
function ivAck(extra = '') {
  const f = ivFacts(), line = IV_ACK[Math.floor(Math.random() * IV_ACK.length)];
  const nums = f.t ? (f.st === 'win' ? `${f.n} of ${f.t}. The day counts.` : `${f.n} of ${f.t}. ${line}`) : `${f.n} logged today. ${line}`;
  toast(extra ? `${extra} ${nums}` : nums);
}
function ivResolve(id, o) { const e = iv().log.find(x => x.i === id); if (e && !e.o) { e.o = o; e.ot = Date.now(); } if (iv().cur === id) iv().cur = null; save(); return e; }
function ivDo(id, act) {
  const e = iv().log.find(x => x.i === id) || iv().log.find(x => x.i === iv().cur); if (!e) return;
  const d = day();
  if (act === 'done') {
    const h = e.h && S.checks.some(c => c.id === e.h) && d.energy !== 'rest' ? e.h : null;
    ivResolve(e.i, 'done');
    if (h && !d.checks[h]) { d.checks[h] = true; save(); buzz(); tab = 'today'; rerender(h);
      if (d.energy) ivAck(); else { toast(`${cap1(IV_HABIT[h] || S.checks.find(c => c.id === h).name)}: logged. Pick today's energy and it counts toward the day.`); A.goto({ dataset: { id: 'energy' } }); }
      return; }
    tab = 'today'; render(); A.goto({ dataset: { id: d.energy ? 'checkin' : 'energy' } }); iv().awaitLog = Date.now(); return;
  }
  if (act === 'log') { ivResolve(e.i, 'log'); iv().awaitLog = Date.now(); tab = 'today'; render(); A.goto({ dataset: { id: d.energy ? 'checkin' : 'energy' } }); return; }
  if (act === 'start') { ivResolve(e.i, 'start'); ivSessionStart(e.i); return; }
  if (act === 'snooze') { ivResolve(e.i, 'snooze'); iv().snooze = Math.ceil((Date.now() + 30 * 6e4) / 6e4) * 6e4; save(); ivTick(); ivRefresh(); toast('Back in 30 minutes.'); return; }
  if (act === 'rest') { ivResolve(e.i, 'rest'); if (d.energy !== 'rest') { d.energy = 'rest'; save(); } tab = 'today'; rerender(); toast('Rest day. Recovery is part of the plan.'); return; }
  if (act === 'nr') { ivResolve(e.i, 'nr'); ivRefresh(); toast('Noted. Fewer like that.'); return; }
  if (act === 'dismiss') { ivResolve(e.i, 'dismiss'); ivRefresh(); }
}
// Ticking a tile soon after a nudge counts as logging, with a one-line acknowledgment.
function ivOnCheck(on) {
  if (!on) return false;
  const s = iv(), cur = s.log.find(e => e.i === s.cur), now = Date.now();
  if (cur && !cur.o && now - cur.t <= IV_WINDOW) { ivResolve(cur.i, 'log'); ivAck(); return true; }
  if (s.awaitLog && now - s.awaitLog <= IV_WINDOW) { s.awaitLog = 0; save(); ivAck(); return true; }
  return false;
}
function ivOpen(link) {
  if (link.startsWith('insight:')) { ivInsightKey = link.slice(8); tab = 'progress'; ptab = 'overview'; render(); scrollTo(0, 0); return; }
  if (link === 'progress' || link === 'ideas') { tab = link; render(); scrollTo(0, 0); return; }
  tab = 'today'; render();
  const id = { 'today#checkin': day().energy ? 'checkin' : 'energy', 'today#output': 'output' }[link];
  if (id) A.goto({ dataset: { id } });
}

/* ---------- 10-minute session ---------- */
function ivSessionStart(logId = '') {
  const s = iv(); s.session = { end: Date.now() + 10 * 6e4, start: Date.now(), k: dkey(), log: logId }; save();
  tab = 'today'; render(); scrollTo(0, 0); ivSessionLoop(); toast('Ten minutes. Just this.');
}
function ivSessionLoop() {
  clearInterval(ivSessT); if (!iv().session) return;
  ivSessT = setInterval(() => { if (!ivSessionCheck()) clearInterval(ivSessT); }, 1000);
}
function ivSessionCheck() {
  const s = iv(), x = s.session; if (!x) return false;
  const left = x.end - Date.now();
  if (left <= 0) { ivSessionEnd(10); return false; }
  const el = $('#ivclock'); if (el) el.textContent = `${Math.floor(left / 6e4)}:${pad(Math.floor(left / 1e3) % 60)}`;
  return true;
}
function ivSessionEnd(mins) {
  const s = iv(), x = s.session; if (!x) return; s.session = null; clearInterval(ivSessT);
  if (mins > 0) { const d = S.days[x.k] ? day(x.k) : day(); d.focus += mins; }
  save(); buzz();
  const total = day().focus;
  if (tab === 'today') rerender(mins > 0 ? 'focus' : null);
  if (mins > 0) { toast(`${mins} minutes banked. ${total} today.`); if (document.hidden) ivSystem('Levers', `${mins} minutes banked. ${total} today.`, {}); }
}

/* ---------- views ---------- */
let ivInsightKey = null;
function ivCardHTML() {
  const s = iv(); let html = '';
  if (s.session) { const left = Math.max(0, s.session.end - Date.now());
    html += `<div class="card ivsess"><div class="row between"><div><div class="badge">Focus session</div><b id="ivclock">${Math.floor(left / 6e4)}:${pad(Math.floor(left / 1e3) % 60)}</b></div>
      <button class="btn ghost sm" data-a="iv-stop">Stop and keep it</button></div><div class="ivbar"><i style="animation-duration:${Math.round(left / 1e3)}s"></i></div></div>`; }
  const e = s.log.find(x => x.i === s.cur);
  if (e && !e.o && Date.now() - e.t < 3 * 36e5 && e.via !== 'test') {
    const acts = ivActionsFor(e.c), [p1, p2, ...rest] = acts;
    html += `<div class="card iv" data-iv="${e.i}"><div class="row between"><span class="badge">Inner voice · ${esc(clock(new Date(e.t)))}</span><button class="link x" data-a="iv-act" data-act="dismiss" data-id="${e.i}" aria-label="Dismiss">✕</button></div>
      <button class="ivtext" data-a="iv-open" data-id="${e.i}">${esc(e.text)}</button>
      <div class="row ivacts"><button class="btn sm" data-a="iv-act" data-act="${p1[0]}" data-id="${e.i}">${p1[1]}</button>${p2 ? `<button class="btn ghost sm" data-a="iv-act" data-act="${p2[0]}" data-id="${e.i}">${p2[1]}</button>` : ''}</div>
      ${rest.length ? `<div class="ivmore">${rest.map(([a, l]) => `<button class="link" data-a="iv-act" data-act="${a}" data-id="${e.i}">${l}</button>`).join('')}</div>` : ''}</div>`;
  }
  return html;
}
function ivRefresh() { const el = $('#ivslot'); if (el) el.innerHTML = ivCardHTML(); }
function ivInsightCard() {
  if (!ivInsightKey) return '';
  const x = ivInsight(ivInsightKey);
  return `<div class="card iv insight"><div class="row between"><span class="badge">From your log</span><button class="link x" data-a="iv-insight-x" aria-label="Close">✕</button></div>
    ${x ? `<h2>${esc(x.title)}</h2><p>${esc(x.text)}</p>` : '<p class="muted">Not enough data for this one yet.</p>'}</div>`;
}
const ivPerm = () => !('Notification' in window) ? 'unsupported' : Notification.permission;
let ivPrev = { pers: '', pat: '', ctx: '', list: null };
function ivSettingsHTML() {
  const s = iv(), c = s.cfg, perm = ivPerm(), stats = ivStats(), f = ivFacts(), ctxNow = ivContext(f)[0];
  const tog = (kind, id, label) => `<button class="chip ${c[kind][id] ? 'on' : ''}" data-a="iv-tog" data-kind="${kind}" data-id="${id}" aria-pressed="${!!c[kind][id]}">${esc(label)}</button>`;
  const opt = (v, l, cur) => `<option value="${esc(v)}" ${cur === v ? 'selected' : ''}>${esc(l)}</option>`;
  const statRows = (g, names) => Object.keys(names).map(id => { const x = stats[g][id]; return x && x.n
    ? `<div class="al"><span>${esc(names[id].name || names[id])}</span><div class="bar"><i style="width:${x.s / x.n * 100}%"></i></div><b title="${x.s} of ${x.n}">${Math.round(x.s / x.n * 100)}%</b></div>` : ''; }).join('');
  const anyStats = Object.keys(stats.pat).length;
  const today = s.log.filter(e => e.t >= new Date().setHours(0, 0, 0, 0) && e.via !== 'test').length, plan = ivPlan();
  const nextAt = plan.slots.find((at, i) => at > nowMin() && !plan.done.includes(i));
  return `<p class="small muted">Up to ${c.perDay} short lines a day, written to make one small action easier. They read your energy, what's done and what isn't, and back off on rest days.</p>
    <div class="row between"><b>${c.on ? 'On' : 'Off'}</b><button class="btn ${c.on ? 'ghost' : ''} sm" data-a="iv-on">${c.on ? 'Turn off' : 'Turn on'}</button></div>
    ${c.on ? `<p class="small dim">${today} today${nextAt != null ? ` · next around ${clock(new Date(new Date().setHours(Math.floor(nextAt / 60), nextAt % 60)))}` : ''}</p>` : ''}
    <h3>Delivery</h3>
    ${ivPushOn() ? `<p class="small muted">Background notifications are on: lines arrive on this phone even when Levers is closed. The server only knows when to knock, never what you did.</p>
      ${s.push.err ? `<p class="small" style="color:var(--bad)">${esc(s.push.err)}</p>` : `<p class="small dim">Synced ${s.push.at ? clock(new Date(s.push.at)) : '—'} · next ${(() => { const t = ivUpcoming()[0]; return t ? `${new Date(t).toDateString() === new Date().toDateString() ? '' : new Date(t).toLocaleDateString(undefined, { weekday: 'short' }) + ' '}${clock(new Date(t))}` : 'none scheduled'; })()}</p>`}
      <div class="row"><button class="btn ghost sm" data-a="iv-push-sync">Sync now</button><button class="btn ghost sm" data-a="iv-test">Send a test</button><button class="btn danger sm" data-a="iv-push-off">Turn off</button></div>`
    : `<p class="small muted">${perm === 'unsupported' ? 'This browser can\'t show notifications for web apps. On iPhone, add Levers to the home screen and open it from there (iOS 16.4+). Lines still appear on Today.'
      : 'Lines appear on Today while you use the app. Turn on background notifications to get them when Levers is closed.'}</p>
      ${perm === 'unsupported' ? '' : `<label>Push server</label><input type="url" id="iv-push-url" inputmode="url" placeholder="https://levers-push.<you>.workers.dev" value="${esc((s.push && s.push.url) || IV_PUSH_URL)}">
      ${s.push && s.push.err ? `<p class="small" style="color:var(--bad)">${esc(s.push.err)}</p>` : ''}
      <div class="row"><button class="btn sm" data-a="iv-push-on">Turn on background notifications</button></div>`}`}
    <p class="small muted">Calendar version: 14 days of lines as calendar alerts, a fallback that needs no server. It can't see today's data, so it only uses lines that don't need any.</p>
    <button class="btn ghost sm" data-a="iv-ics">Download 14 days (.ics)</button>
    <h3>Timing</h3>
    <div class="row"><div class="grow"><label>Per day</label><select data-bind="I:perDay" data-rerender="1">${[1, 2, 3, 4].map(n => opt(String(n), String(n), String(c.perDay))).join('')}</select></div>
      <div class="grow"><label>Awake from</label>${inp('I:wake', '', 'time')}</div><div class="grow"><label>Until</label>${inp('I:sleep', '', 'time')}</div></div>
    <div class="row"><div class="grow"><label>Quiet from</label>${inp('I:quietFrom', '', 'time')}</div><div class="grow"><label>Quiet until</label>${inp('I:quietTo', '', 'time')}</div></div>
    <h3>Voices</h3><div class="chips">${Object.entries(IV_PERS).map(([id, p]) => tog('pers', id, `${p.name} · ${p.share}%`)).join('')}</div>
    <label>Roast intensity · <b id="ivroast">${['gentle', 'dry', 'sharp', 'direct'][c.roast]}</b></label>
    <input type="range" min="0" max="3" step="1" value="${c.roast}" data-bind="I:roast" data-num="1" data-rerender="1" aria-label="Roast intensity 0 to 3">
    <p class="small dim">Changes directness and humour only. Capped at dry after missed days, and on rest or low days.</p>
    <h3>Language patterns</h3><div class="chips">${Object.entries(IV_PAT).map(([id, n]) => tog('pats', id, n)).join('')}</div>
    <h3>Preview</h3><p class="small muted">Tags show here only, never on a real line.</p>
    <div class="row"><select id="iv-p-pers" aria-label="Voice"><option value="">Any voice</option>${Object.entries(IV_PERS).map(([id, p]) => opt(id, p.name, ivPrev.pers)).join('')}</select>
      <select id="iv-p-pat" aria-label="Pattern"><option value="">Any pattern</option>${Object.entries(IV_PAT).map(([id, n]) => opt(id, n, ivPrev.pat)).join('')}</select></div>
    <div class="row" style="margin-top:8px"><select id="iv-p-ctx" aria-label="Situation"><option value="">Right now (${esc(IV_CTX[ctxNow])})</option>${Object.entries(IV_CTX).map(([id, n]) => opt(id, n, ivPrev.ctx)).join('')}</select>
      <button class="btn sm" data-a="iv-preview">Preview 3</button></div>
    ${ivPrev.list ? `<div class="ivprev">${ivPrev.list.length ? ivPrev.list.map(x => `<div class="pv"><p>${esc(x.text)}</p><div class="tags"><span>${esc(IV_PERS[x.m.personality].name)}</span><span>${esc(x.m.pattern)}${x.m.secondary_pattern ? ` + ${esc(x.m.secondary_pattern)}` : ''}</span><span>intensity ${x.m.intensity}</span><span>${esc(x.ctx)}</span></div></div>`).join('')
      : '<p class="small muted">Nothing fits that combination. Rest and low-energy days only use permission, truism and gentle interrupts; missed days cap the roast.</p>'}</div>` : ''}
    <h3>What works on you</h3>
    ${anyStats ? `<p class="small muted">Share of lines followed within an hour by Start, Already did it or Log it. Lines that work get picked a little more often; every pattern keeps a floor.</p>
      <h4 class="small dim">Voices</h4>${statRows('pers', IV_PERS)}<h4 class="small dim">Patterns</h4>${statRows('pat', IV_PAT)}`
      : '<p class="small muted">Shows up after a few days of lines. Roughly five per pattern before it means much.</p>'}`;
}

/* ---------- calendar fallback: data-free lines only, so nothing it says can be false ---------- */
function ivICS() {
  const s = iv(), c = s.cfg, base = location.origin + location.pathname, stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const icsText = x => String(x).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const plain = m => !/\{/.test(m.text) ? m.text : m.fallback_text && !/\{/.test(m.fallback_text) ? m.fallback_text : null;
  const pool = IV_LIB.filter(m => c.pers[m.personality] && c.pats[m.pattern] && (!m.secondary_pattern || c.pats[m.secondary_pattern]) && m.intensity <= c.roast
    && !m.requires && m.pattern !== 'pace_lead' && m.pattern !== 'open_loop' && m.contexts.some(x => x === 'not_started' || x === 'in_progress')
    && plain(m));
  const order = pool.slice().sort((a, b) => hash(a.id + stamp.slice(0, 8)) - hash(b.id + stamp.slice(0, 8)));
  const ev = [], used = new Set(); let lastP = '';
  const perDay = Math.max(1, Math.min(+c.perDay || 1, Math.ceil(order.length / 14))); // fewer per day rather than repeats within 14 days
  for (let dd = 0; dd < 14; dd++) {
    const k = addDays(dkey(), dd), all = ivSlots(k, c), slots = all.filter((_, i) => i % Math.ceil(all.length / perDay) === 0).slice(0, perDay);
    for (const at of slots) {
      if (dd === 0 && at <= nowMin()) continue;
      const m = order.find(x => !used.has(x.id) && x.pattern !== lastP) || order.find(x => !used.has(x.id)); if (!m) break; // never repeats inside the 14 days
      used.add(m.id); lastP = m.pattern;
      const text = plain(m), t = `${k.replace(/-/g, '')}T${pad(Math.floor(at / 60))}${pad(at % 60)}00`;
      ev.push(['BEGIN:VEVENT', `UID:levers-iv-${k}-${at}@levers.app`, `DTSTAMP:${stamp}`, `DTSTART:${t}`, 'DURATION:PT5M', `SUMMARY:${icsText(text)}`,
        `DESCRIPTION:${icsText(base + '?ivm=' + m.id)}`, `URL:${base}?ivm=${m.id}`, 'TRANSP:TRANSPARENT',
        'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${icsText(text)}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'));
    }
  }
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Levers//Inner Voice//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}

/* ---------- actions (merged into A by app.js) ---------- */
const IV_ACTIONS = {
  'iv-act'(b) { ivDo(b.dataset.id, b.dataset.act); },
  'iv-open'(b) { const e = iv().log.find(x => x.i === b.dataset.id); if (e) ivOpen(e.link); },
  'iv-stop'() { const x = iv().session; if (x) ivSessionEnd(Math.floor((Date.now() - x.start) / 6e4)); },
  'iv-insight-x'() { ivInsightKey = null; render(); },
  'iv-on'() { const c = iv().cfg; c.on = !c.on; save(); render(); if (c.on) ivTick(); },
  async 'iv-perm'() { try { await Notification.requestPermission(); } catch (e) { /* ignored */ } render(); },
  'iv-tog'(b) { const c = iv().cfg, set = c[b.dataset.kind], id = b.dataset.id; set[id] = !set[id];
    if (!Object.values(set).some(Boolean)) { set[id] = true; toast('Keep at least one on'); } save(); render(); },
  'iv-preview'() {
    ivPrev = { pers: $('#iv-p-pers').value, pat: $('#iv-p-pat').value, ctx: $('#iv-p-ctx').value, list: [] };
    const all = ivCandidates(new Date(), { pers: ivPrev.pers, pat: ivPrev.pat, ctx: ivPrev.ctx || undefined, preview: true, ignoreCfg: true });
    const pool = all.slice(); while (pool.length && ivPrev.list.length < 3) ivPrev.list.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    render();
  },
  async 'iv-test'() {
    const x = ivPick(new Date(), { preview: true }) || ivPick(new Date(), { preview: true, ignoreCfg: true }); if (!x) return toast('No line fits right now');
    if (ivPerm() === 'default') { try { await Notification.requestPermission(); } catch (e) { /* ignored */ } }
    const shown = await ivSystem('Levers', x.text, { test: 1 }, [{ action: 'start', title: 'Start 10 min' }, { action: 'done', title: 'Already did it' }]);
    toast(shown ? 'Sent. Tests don\'t count in the stats.' : x.text); render();
  },
  async 'iv-push-on'(b) {
    const url = ($('#iv-push-url') || {}).value || IV_PUSH_URL; b.disabled = true; b.textContent = 'Connecting…';
    try { await ivPushConnect(url); toast('Background notifications on.'); }
    catch (err) { const msg = err.message || String(err); await ivPushDisconnect().catch(() => {}); iv().push = { url, err: msg }; save(); } // half-connected is worse than off: the app keeps delivering itself
    render();
  },
  async 'iv-push-off'() { await ivPushDisconnect(); render(); toast('Background notifications off.'); },
  async 'iv-push-sync'() { const okd = await ivPushSync(true); render(); toast(okd ? 'Synced.' : 'Sync failed.'); },
  'iv-ics'() { download('levers-inner-voice.ics', ivICS(), 'text/calendar'); toast('Open the file to add it to your calendar'); },
};

/* ---------- entry points: links from notifications and the calendar ---------- */
function ivBoot() {
  const q = new URLSearchParams(location.search), id = q.get('iv'), act = q.get('act'), mid = q.get('ivm'), ins = q.get('insight');
  if (id || mid || ins) history.replaceState(null, '', location.pathname);
  if (mid) { const m = IV_LIB.find(x => x.id === mid); if (m) { const e = { i: uid(), m: m.id, p: m.pattern, s: m.secondary_pattern || '', y: m.personality, c: 'not_started', h: '', text: /\{/.test(m.text) ? m.fallback_text : m.text, link: m.deep_link || 'today', t: Date.now(), o: null, ot: 0, via: 'calendar' }; iv().log.push(e); iv().cur = e.i; save(); } }
  if (ins) { ivInsightKey = ins; tab = 'progress'; ptab = 'overview'; }
  if (iv().session) ivSessionLoop();
  // Lines the service worker delivered while the app was closed come in first, so a tap on one finds it.
  const handle = (lid, a) => { if (lid && a) ivDo(lid, a); else if (lid && iv().log.some(e => e.i === lid)) { iv().cur = lid; save(); if (!a) { tab = 'today'; render(); } } };
  ivMergeOutbox().then(merged => { if (id) handle(id, act); else if (merged) { if (tab === 'today' && !document.activeElement?.dataset?.bind) render(); } ivTick(); ivPushSync(); });
  navigator.serviceWorker?.addEventListener('message', ev => { const x = ev.data || {}; if (x.type === 'iv-tick') return void ivMergeOutbox().then(() => { ivTick(new Date(), true); render(); }); if (x.type !== 'iv') return;
    ivMergeOutbox().then(() => { if (x.act === 'close') { if (x.id) ivResolve(x.id, 'dismiss'); ivRefresh(); } else handle(x.id, x.act); }); });
}
