'use strict';
/* Levers — cumulative progress, personal alignment, sustainable discipline.
   Built on Dan Koe's "How to fix your entire life in 1 day":
   anti-vision = stakes · vision = how you win · 1-year goal = mission
   current project = the boss fight · daily check-in = the quests · rules = constraints.
   Nothing here resets because of a missed day. */

const KEY = 'levers.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return dkey(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 864e5);
const uid = () => Math.random().toString(36).slice(2, 9);
const buzz = () => navigator.vibrate?.(8);

/* ---------- defaults ---------- */
const DEFAULT_GOALS = [
  { id: 'money', icon: '💸', name: 'Financial freedom' },
  { id: 'place', icon: '🌍', name: 'Location independence' },
  { id: 'body', icon: '💪', name: 'Physical fitness' },
  { id: 'mind', icon: '📚', name: 'Intellectual development' },
  { id: 'heart', icon: '🌱', name: 'Emotional maturity' },
  { id: 'joy', icon: '☀️', name: 'Enjoying life now' },
];
// lvl = lowest energy level at which this is expected. Low expects 3, Normal 6, High all 8.
const DEFAULT_CHECKS = [
  { id: 'build', icon: '🧱', name: 'Built my future', q: 'Did I spend at least 30 minutes building something for my future?', goal: 'money', lvl: 'low' },
  { id: 'despite', icon: '🪨', name: 'Did it anyway', q: 'Did I do something useful despite not feeling motivated?', goal: 'heart', lvl: 'low' },
  { id: 'move', icon: '🏃', name: 'Moved my body', q: 'Did I intentionally move my body?', goal: 'body', lvl: 'low' },
  { id: 'produce', icon: '✍️', name: 'Produced > consumed', q: 'Did I produce something rather than just consume information?', goal: 'mind', lvl: 'normal' },
  { id: 'project', icon: '🎯', name: 'Moved the project', q: 'Did I move my existing project forward?', goal: 'place', lvl: 'normal' },
  { id: 'outside', icon: '🌤', name: 'Time outside', q: 'Did I spend time outside?', goal: 'body', lvl: 'normal' },
  { id: 'moment', icon: '✨', name: 'A good moment', q: 'Did I have a meaningful or enjoyable moment?', goal: 'joy', lvl: 'high' },
  { id: 'future', icon: '🎁', name: 'Gift to tomorrow', q: 'Did I do something tomorrow\'s version of me will appreciate?', goal: 'heart', lvl: 'high' },
];
const DEFAULT_PATTERNS = [
  { id: 'overthink', icon: '🌀', name: 'Overthinking' },
  { id: 'novelty', icon: '✨', name: 'Novelty chasing' },
  { id: 'research', icon: '📚', name: 'Excessive research' },
  { id: 'perfect', icon: '🔍', name: 'Perfectionism' },
  { id: 'overplan', icon: '🗺', name: 'Overplanning' },
  { id: 'allnothing', icon: '⚖️', name: 'All-or-nothing' },
];
const PATTERN_FIX = {
  overthink: 'Give each decision 10 minutes, then act on the best option you have.',
  novelty: 'Every new idea goes to the parking lot for 7 days before you touch it.',
  research: 'Produce first. Research only when you\'re blocked, and cap it at 25% of focus time.',
  perfect: 'Ship one thing at 80% this week and write down what actually happened.',
  overplan: 'No planning session longer than 15 minutes until today\'s output exists.',
  allnothing: 'On hard days choose Low energy instead of skipping. Three checks is a real day.',
};
const DEFAULT_RULES = [
  'No phone for the first 30 minutes',
  'Output before input: make something before consuming',
  'No new project until the current one ships',
];
const ENERGY = [
  { id: 'rest', icon: '🛌', name: 'Rest', rank: 0 },
  { id: 'low', icon: '🌙', name: 'Low', rank: 1 },
  { id: 'normal', icon: '☀️', name: 'Normal', rank: 2 },
  { id: 'high', icon: '⚡', name: 'High', rank: 3 },
];
const RANK = Object.fromEntries(ENERGY.map(e => [e.id, e.rank]));
const REFLECT = [ // [category, questions] — rotates one per evening, cycling categories
  ['Intellectual procrastination', ['What did I research or think about today instead of doing?', 'Which thing I learned recently did I actually apply?', 'What am I "preparing" for that I could simply start this week?']],
  ['Execution', ['What did I finish today, however small?', 'What is the smallest next action on my project?', 'Where did I lose momentum, and what happened just before?']],
  ['Perfectionism', ['What would "good enough" have looked like today?', 'What did I hold back because it didn\'t feel ready?', 'Whose judgement was I imagining when I hesitated?']],
  ['Emotional avoidance', ['What feeling did I avoid today, and what did I do instead?', 'What conversation or task am I postponing because it\'s uncomfortable?', 'When did I reach for distraction, and what came just before?']],
  ['Values', ['Did today reflect what I say matters to me?', 'Which choice today am I quietly proud of?', 'What would I do differently if no one would ever know?']],
  ['Gratitude', ['What is one thing today I\'d miss if it were gone?', 'Who made today better, and do they know?', 'What do I have now that I once wished for?']],
  ['Presence', ['When was I fully present today?', 'What did I notice today that I usually miss?', 'What did I rush through that deserved more attention?']],
];
const INTERRUPTS = [
  'What am I avoiding right now by doing what I\'m doing?',
  'If someone filmed the last 2 hours, what would they conclude I want from my life?',
  'Am I moving toward the life I hate, or the life I want?',
  'Am I producing right now, or just consuming?',
  'Did I just act to protect an old identity, or from what I actually want?',
  'What would the person in my vision do in the next hour?',
];
const RESET_STEPS = [
  { sec: 'Anti-vision · the stakes', id: 'dull', q: 'What is the dull, persistent dissatisfaction you\'ve learned to live with?', hint: 'Not what\'s unbearable — what\'s tolerable. That\'s the trap.' },
  { sec: 'Anti-vision · the stakes', id: 'complain', q: 'What do you complain about repeatedly but never actually change?' },
  { sec: 'Anti-vision · the stakes', id: 'tue5', q: 'If nothing changes, describe an average Tuesday 5 years from now.', hint: 'Where do you wake up? How does your body feel? Who\'s around you? What do you do all day?' },
  { sec: 'Anti-vision · the stakes', id: 'tue10', q: 'Now 10 years. What did you miss? Which doors closed?' },
  { sec: 'Anti-vision · the stakes', id: 'oldid', q: 'What identity would you have to give up to actually change?', hint: '"I\'m a thinker, not a doer." "I\'ll start when I know enough." "It has to be perfect."' },
  { sec: 'Vision · how you win', id: 'ideal', q: 'Describe an average Tuesday 3 years from now, exactly how you\'d want it.', hint: 'Money, place, body, mind, relationships, how the day feels.' },
  { sec: 'Vision · how you win', id: 'believe', q: 'What would you have to believe about yourself for that life to feel natural?' },
  { sec: 'Vision · how you win', id: 'thisweek', q: 'What would you do THIS WEEK if you were already that person?' },
  { sec: 'Synthesis', bind: 'c:antiVision', q: 'Your ANTI-VISION in a few lines: the life you refuse to drift into.' },
  { sec: 'Synthesis', bind: 'c:vision', q: 'Your VISION in a few lines: the life you\'re building, and enjoying on the way.' },
  { sec: 'Synthesis', bind: 'c:identity', q: 'Identity: "I am the type of person who…"', input: true },
  { sec: 'The mission', bind: 'c:yearGoal', q: '1-year goal: one outcome that proves the old pattern is broken.', input: true },
  { sec: 'The current project', bind: 'c:month.title', q: 'Your one current project: the thing you finish before starting anything new.', input: true, hint: 'New ideas go to the parking lot. Edit the daily check-in and goals in Compass anytime.' },
];
const MILESTONES = {
  hours: [5, 10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000],
  deliv: [1, 5, 10, 25, 50, 100, 250, 500, 1000],
  days: [7, 30, 50, 100, 200, 365, 500, 1000],
  uncomf: [1, 5, 10, 25, 50, 100, 250, 500],
  projects: [1, 3, 5, 10, 25, 50],
};

/* ---------- state ---------- */
function fresh() {
  return {
    v: 2, created: dkey(), onboarded: false,
    compass: { antiVision: '', vision: '', identity: '', yearGoal: '', month: { title: '', due: addDays(dkey(), 30), milestones: [] }, rules: [...DEFAULT_RULES] },
    goals: DEFAULT_GOALS.map(g => ({ ...g })), checks: DEFAULT_CHECKS.map(c => ({ ...c })), patterns: DEFAULT_PATTERNS.map(p => ({ ...p })),
    ideas: [], projects: [], lettingGo: 0,
    reminders: { morning: '08:00', interrupts: '', evening: '21:30' },
    days: {}, weeks: {}, reset: { answers: {}, step: 0 },
  };
}
function migrate(s) {
  const f = fresh(), out = { ...f, ...s };
  if ((s.v || 1) < 2) { out.v = 2; out.reminders = { ...f.reminders, ...s.reminders, interrupts: '' }; } // v1 → v2: keep everything, add new pieces, quieter reminders
  out.compass = { ...f.compass, ...s.compass, month: { ...f.compass.month, ...(s.compass || {}).month } };
  return out;
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return migrate(s); } catch (e) { /* corrupted: start fresh */ }
  return fresh();
}
let S = load();
let tab = 'today', altQ = 0, altR = 0, installEvt = null, pop = null, ringFrom = null;
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

const blankDay = () => ({ energy: null, checks: {}, out: '', focus: 0, deliv: [], uncomf: 0, ap: {}, rules: {}, ints: [], ev: { reflect: '', rq: '', tomorrow: '' }, closed: false });
function day(k = dkey()) { const d = S.days[k]; S.days[k] = d ? { ...blankDay(), ...d, ev: { ...blankDay().ev, ...d.ev } } : blankDay(); return S.days[k]; }
const peek = k => S.days[k] ? { ...blankDay(), ...S.days[k] } : null;

/* ---------- progress maths (cumulative, never punitive) ---------- */
const doneCount = d => S.checks.filter(c => d.checks[c.id]).length;
const target = e => e === 'rest' ? 0 : Math.max(1, S.checks.filter(c => (RANK[c.lvl] ?? 2) <= (RANK[e] ?? 2)).length);
const expected = (c, e) => e && e !== 'rest' && (RANK[c.lvl] ?? 2) <= RANK[e];
const legacyActive = d => Object.values(d.levers || {}).some(v => v > 0); // v1 days
const isActive = d => !!d && (doneCount(d) > 0 || d.focus > 0 || d.deliv.length > 0 || d.uncomf > 0 || legacyActive(d));
function status(k) {
  const d = peek(k); if (!d) return 'none';
  if (d.energy === 'rest') return 'rest';
  if (d.energy && doneCount(d) >= target(d.energy)) return 'win';
  if (!d.energy && legacyActive(d) && d.priority && (d.levers[d.priority] || 0) === 2) return 'win';
  return isActive(d) ? 'active' : 'none';
}
function rolling(n = 7, end = dkey()) { // today only counts once it's a win — it's never held against you mid-day
  let wins = 0, eligible = 0, rest = 0;
  for (let i = 0; i < n; i++) { const k = addDays(end, -i), st = status(k);
    if (st === 'rest') { rest++; continue; } if (i === 0 && end === dkey() && st !== 'win') continue;
    if (k < S.created) continue; eligible++; if (st === 'win') wins++; }
  return { wins, eligible, rest };
}
function lifetime() {
  let mins = 0, deliv = 0, uncomf = 0, days = 0;
  for (const k in S.days) { const d = peek(k); mins += d.focus || 0; deliv += d.deliv.length; uncomf += d.uncomf || 0; if (isActive(d)) days++; }
  return { hours: Math.round(mins / 6) / 10, deliv, uncomf, days, projects: S.projects.length };
}
function nextMilestone(kind, v) { const m = MILESTONES[kind], i = m.findIndex(x => x > v); if (i < 0) return null; const prev = i ? m[i - 1] : 0; return { goal: m[i], pct: Math.min(100, (v - prev) / (m[i] - prev) * 100) }; }
const goal = id => S.goals.find(g => g.id === id);
function goalDays(id, end = dkey(), n = 7) { let c = 0; for (let i = 0; i < n; i++) { const d = peek(addDays(end, -i)); if (d && S.checks.some(x => x.goal === id && d.checks[x.id])) c++; } return c; }
function patternCounts(end = dkey(), n = 7) {
  const c = {}; for (let i = 0; i < n; i++) { const d = peek(addDays(end, -i)); if (d) for (const id in d.ap) if (d.ap[id]) c[id] = (c[id] || 0) + 1; } return c;
}

/* ---------- bindings: d: today | c: compass | r: reset | G: goals | K: checks | P: patterns | R: reminders | w: this week ---------- */
const weekKey = (k = dkey()) => { const d = parse(k); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return dkey(d); };
function root(p) {
  const [ns, path] = p.split(':');
  const base = { d: () => day(), c: () => S.compass, r: () => S.reset.answers, G: () => S.goals, K: () => S.checks, P: () => S.patterns, R: () => S.reminders,
    w: () => (S.weeks[weekKey()] ||= { why: '', change: '' }) }[ns]();
  return [base, path.split('.')];
}
function setBind(p, v) { const [b, parts] = root(p); let o = b; for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]]; o[parts.at(-1)] = v; save(); }
function getBind(p) { const [b, parts] = root(p); return parts.reduce((o, k) => (o == null ? o : o[k]), b) ?? ''; }
const ta = (bind, ph = '', rows = 3) => `<textarea data-bind="${bind}" rows="${rows}" placeholder="${esc(ph)}">${esc(getBind(bind))}</textarea>`;
const inp = (bind, ph = '', type = 'text') => `<input type="${type}" data-bind="${bind}" placeholder="${esc(ph)}" value="${esc(getBind(bind))}">`;
const claim = (id, inner, cls = '') => `<div class="claim ${cls}" data-claim="${id}"><span class="ctag" aria-hidden="true"></span>${inner}</div>`;
const sel = (bind, opts) => `<select data-bind="${bind}" data-rerender="1">${opts.map(([v, l]) => `<option value="${esc(v)}" ${getBind(bind) === v ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`;

/* ---------- shared pieces ---------- */
function weekStrip() {
  const k = dkey(), labels = 'SMTWTFS';
  return `<div class="week">${[...Array(7)].map((_, i) => { const kk = addDays(k, i - 6), st = status(kk);
    return `<div class="wd ${kk === k ? 'today' : ''}"><i class="st-${st}"></i><span>${labels[parse(kk).getDay()]}</span></div>`; }).join('')}</div>`;
}
const ring = (p, label, sub, cls = '') => `<div class="ring ${cls}" data-p="${p}" style="--p:${ringFrom ?? p}"><div><b>${label}</b>${sub ? `<span>${sub}</span>` : ''}</div></div>`;

/* ---------- Today: the < 2 minute check-in ---------- */
function vToday() {
  const k = dkey(), d = day(k), C = S.compass, h = new Date().getHours();
  if (!d.out && !d.seeded) { const y = peek(addDays(k, -1)); if (y && y.ev.tomorrow) { d.out = y.ev.tomorrow; d.seeded = true; save(); } } // carry last night's plan even if the day wasn't closed
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  const t = d.energy ? target(d.energy) : 0, n = doneCount(d), st = status(k), r = rolling();
  const p = d.energy === 'rest' ? 100 : t ? Math.min(100, n / t * 100) : 0;
  let out = `<div class="top"><div class="grow"><div class="date">${esc(dateStr)}</div><h1>${h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'}</h1>
      ${C.identity ? `<div class="ident">${esc(C.identity)}</div>` : ''}</div>
      ${ring(p, d.energy === 'rest' ? '🛌' : st === 'win' ? '✓' : d.energy ? `${n}/${t}` : '—', st === 'win' ? 'counts' : d.energy === 'rest' ? 'rest' : '', st === 'win' ? 'done' : '')}</div>
    <div class="card flat">${weekStrip()}<div class="small muted center">${r.eligible ? `${r.wins} of ${r.eligible} days counted this week` : 'Your rolling week starts here'}${r.rest ? ` · ${r.rest} rest` : ''}</div></div>`;

  if (!S.onboarded) out += `<div class="card hero"><h2>Set your direction first</h2>
    <p class="muted">20–40 honest minutes: what you're moving away from, what you're building, and your one current project.</p>
    <button class="btn" data-a="reset">Begin →</button><button class="btn ghost" data-a="skip-onboard">Skip for now</button></div>`;
  out += `<div id="claimbar" class="claims"></div>` + installCard();

  // 1 · Energy
  out += `<div class="card claim" data-claim="energy"><span class="ctag" aria-hidden="true"></span><div class="row between"><h2>Energy today</h2>${d.energy ? `<span class="small muted">${d.energy === 'rest' ? 'Rest is part of the plan' : `${t} check${t === 1 ? '' : 's'} = a day that counts`}</span>` : ''}</div>
    <div class="seg">${ENERGY.map(e => `<button class="${d.energy === e.id ? 'on' : ''}" data-a="energy" data-id="${e.id}"><span>${e.icon}</span>${e.name}<small>${e.id === 'rest' ? 'recover' : target(e.id)}</small></button>`).join('')}</div></div>`;

  // 2 · Check-in tiles
  if (d.energy && d.energy !== 'rest') {
    out += `<div class="claim bare" data-claim="checkin"><span class="ctag" aria-hidden="true"></span><div class="tiles">${S.checks.map(c => { const on = !!d.checks[c.id], ex = expected(c, d.energy), g = goal(c.goal);
      return `<button class="tile ${on ? 'on' : ''} ${ex ? 'exp' : 'bonus'} ${pop === c.id ? 'pop' : ''}" data-a="check" data-id="${c.id}" aria-pressed="${on}" title="${esc(c.q)}">
        <span class="ti">${c.icon}</span><span class="tn">${esc(c.name)}</span><span class="tg">${ex ? '' : 'bonus · '}${g ? g.icon : ''}</span><span class="tick">${on ? '✓' : ''}</span></button>`; }).join('')}</div></div>
      <p class="small dim center">Tap what's true. Long titles explain each one.</p>`;
  }

  // 3 · Output (prioritise tangible output over planning)
  out += `<div class="card"><h2>Output</h2>
    ${claim('output', `<label>What will I produce today?</label>${inp('d:out', 'One tangible thing, e.g. "Publish the pricing page"')}`)}
    <div class="counters">
      <div class="ctr ${pop === 'focus' ? 'pop' : ''}"><b>${Math.round(d.focus / 6) / 10}h</b><span>focused</span><div class="row"><button class="mini" data-a="focus" data-v="-30">−</button><button class="mini add" data-a="focus" data-v="30">+30m</button></div></div>
      <div class="ctr ${pop === 'deliv' ? 'pop' : ''}"><b>${d.deliv.length}</b><span>shipped</span><button class="mini add" data-a="deliv">+1</button></div>
      <div class="ctr ${pop === 'uncomf' ? 'pop' : ''}"><b>${d.uncomf}</b><span>hard things</span><div class="row"><button class="mini" data-a="uncomf" data-v="-1">−</button><button class="mini add" data-a="uncomf" data-v="1">+1</button></div></div>
    </div>
    ${d.deliv.length ? `<div class="chips" style="margin-top:10px">${d.deliv.map((x, i) => `<span class="chip on">📦 ${esc(x)} <button class="x" data-a="deliv-del" data-i="${i}" aria-label="Remove">×</button></span>`).join('')}</div>` : ''}</div>`;

  // 4 · Evening (optional, brief)
  if (h >= 17 || d.closed || n >= t && t > 0) {
    const ri = (daysBetween('2026-01-01', k) + altR), [cat, qs] = REFLECT[((ri % 7) + 7) % 7], q = qs[Math.floor(ri / 7) % qs.length];
    out += d.closed ? `<div class="card"><div class="row between"><h2>🌙 Day closed</h2><button class="link" data-a="reopen">Edit</button></div>
        ${d.ev.reflect ? `<p class="small dim">${esc(d.ev.rq)}</p><p>${esc(d.ev.reflect)}</p>` : '<p class="muted small">No reflection today, and that\'s fine.</p>'}
        <button class="btn ghost" data-a="share">Share today with an accountability partner</button></div>`
      : `<div class="card"><div class="row between"><h2>🌙 Evening · optional</h2><button class="link" data-a="nextr">Another</button></div>
        ${claim('reflect', `<div class="badge">${esc(cat)}</div><div class="q">${esc(q)}</div>${ta('d:ev.reflect', 'A sentence is enough', 2)}`)}
        <label>Noticed today <span class="dim">(just noticing, not scoring)</span></label>
        <div class="chips">${S.patterns.map(a => `<button class="chip ${d.ap[a.id] ? 'on soft' : ''}" data-a="ap" data-id="${a.id}">${a.icon} ${esc(a.name)}</button>`).join('')}</div>
        ${claim('tomorrow', `<label>Tomorrow's first output</label>${inp('d:ev.tomorrow', 'Decide now, start without deliberating')}`)}
        <button class="btn" data-a="close" data-q="${esc(q)}">Close the day</button></div>`;
  }

  // 5 · Quiet extras: thread principles, available but out of the way
  const iq = INTERRUPTS[(parse(k).getDate() + d.ints.length + altQ) % INTERRUPTS.length];
  out += `<details class="card fold"><summary>Direction & rules</summary>
      ${C.vision ? `<div class="small dim">How you win</div><div class="win">${esc(C.vision)}</div>` : ''}
      ${C.antiVision ? `<div class="small dim">What you're moving away from</div><div class="stake">${esc(C.antiVision)}</div>` : ''}
      ${C.month.title ? `<div class="small dim">Current project</div><p><b>${esc(C.month.title)}</b></p>` : ''}
      ${C.rules.map((x, i) => `<button class="check" data-a="rule" data-i="${i}"><span class="box ${d.rules[i] ? 'on' : ''}">${d.rules[i] ? '✓' : ''}</span><span>${esc(x)}</span></button>`).join('')}</details>
    <details class="card fold"><summary>Autopilot check</summary>
      <div class="row between"><div class="q grow">${esc(iq)}</div><button class="link" data-a="nextq">Another</button></div>
      <textarea id="int-ans" rows="2" placeholder="One honest line"></textarea><button class="btn ghost" data-a="int" data-q="${esc(iq)}">Log</button>
      ${d.ints.map(i => `<div class="log"><span class="dim">${esc(i.t)} · ${esc(i.q)}</span><br>${esc(i.a)}</div>`).join('')}</details>`;
  return out;
}

function installCard() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone || localStorage.getItem('levers.hideInstall')) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="card"><div class="row between"><h2>📲 Add to home screen</h2><button class="link" data-a="hide-install">Hide</button></div>
    <p class="small muted">${ios ? 'In Safari tap <b>Share</b> → <b>Add to Home Screen</b>.' : 'Chrome: <b>⋮</b> → <b>Install app</b>.'} Opens full-screen, works offline.</p>
    ${installEvt ? '<button class="btn sm" data-a="install">Install now</button>' : ''}</div>`;
}

/* ---------- Progress: lifetime + weekly review ---------- */
function vProgress() {
  const k = dkey(), L = lifetime();
  const stat = (kind, v, unit, label) => { const m = nextMilestone(kind, v);
    return `<div class="stat"><b>${v}${unit}</b><span>${label}</span>${m ? `<div class="bar"><i style="width:${m.pct}%"></i></div><small>next · ${m.goal}${unit}</small>` : '<small>every milestone reached</small>'}</div>`; };
  // Foundation: one brick per active or rest day, ever. It only grows.
  const keys = Object.keys(S.days).sort().filter(kk => kk <= k && status(kk) !== 'none');
  const bricks = keys.map((kk, i) => { const d = peek(kk), st = status(kk);
    return `<i class="b-${st} ${d.deliv.length ? 'gold' : ''} ${i === keys.length - 1 && kk === k ? 'new' : ''}" title="${kk}"></i>`; }).join('');

  // Weekly review — last 7 days
  const r = rolling(), pc = patternCounts(), topP = Object.entries(pc).sort((a, b) => b[1] - a[1]);
  let wk = { focus: 0, deliv: [], uncomf: 0, checks: 0, reflections: 0 };
  for (let i = 0; i < 7; i++) { const d = peek(addDays(k, -i)); if (!d) continue; wk.focus += d.focus; wk.deliv.push(...d.deliv); wk.uncomf += d.uncomf; wk.checks += doneCount(d); if (d.ev.reflect) wk.reflections++; }
  const eligibleDays = Math.max(1, r.eligible);
  const align = S.goals.map((g, i) => ({ g, i, n: goalDays(g.id) }));
  const drift = align.slice(0, 3).filter(a => a.n < Math.min(3, eligibleDays)).sort((a, b) => a.n - b.n)[0];
  const rec = recommend(r, topP, wk, drift);
  const PN = id => S.patterns.find(p => p.id === id);

  return `<h1>Progress</h1><p class="muted">Everything here accumulates. A missed day never takes anything away.</p>
    <div class="stats">${stat('hours', L.hours, 'h', 'focused hours')}${stat('deliv', L.deliv, '', 'deliverables shipped')}
      ${stat('days', L.days, '', 'active days')}${stat('uncomf', L.uncomf, '', 'hard things done')}${stat('projects', L.projects, '', 'projects completed')}
      <div class="stat"><b>${r.wins}/${r.eligible}</b><span>rolling 7-day consistency</span><div class="bar"><i style="width:${r.eligible ? r.wins / r.eligible * 100 : 0}%"></i></div><small>${r.rest} rest day${r.rest === 1 ? '' : 's'}, not counted against you</small></div></div>
    <div class="card"><div class="row between"><h2>Foundation</h2><span class="small muted">${keys.length} brick${keys.length === 1 ? '' : 's'}</span></div>
      ${keys.length ? `<div class="wall">${bricks}</div>` : '<p class="muted small">Your first brick appears with your first check-in.</p>'}
      <div class="legend"><span><i class="b-win"></i>counted</span><span><i class="b-active"></i>showed up</span><span><i class="b-rest"></i>rest</span><span><i class="b-win gold"></i>shipped</span></div></div>
    <div class="card"><h2>🗓 Weekly review · last 7 days</h2>
      <h3>Actually accomplished</h3>
      <div class="sum"><span><b>${Math.round(wk.focus / 6) / 10}h</b> focused</span><span><b>${wk.deliv.length}</b> shipped</span><span><b>${wk.uncomf}</b> hard things</span><span><b>${wk.checks}</b> checks</span></div>
      ${wk.deliv.length ? `<div class="chips">${wk.deliv.slice(0, 12).map(x => `<span class="chip">📦 ${esc(x)}</span>`).join('')}</div>` : ''}
      <h3>Consistency</h3><p>${r.wins} of ${r.eligible} days counted${r.rest ? `, plus ${r.rest} planned rest` : ''}.</p>
      <h3>Most common obstacles</h3>
      ${topP.length ? `<div class="chips">${topP.slice(0, 3).map(([id, c]) => { const p = PN(id); return p ? `<span class="chip">${p.icon} ${esc(p.name)} · ${c}×</span>` : ''; }).join('')}</div>` : '<p class="muted small">None noticed this week.</p>'}
      <h3>Alignment with priorities</h3>
      ${align.map(a => `<div class="al"><span>${a.g.icon} ${esc(a.g.name)}${a.i < 3 ? ' <em>priority</em>' : ''}</span><div class="bar"><i style="width:${a.n / 7 * 100}%"></i></div><b>${a.n}/7</b></div>`).join('')}
      <p class="small muted">${drift ? `You're drifting from ${drift.g.icon} ${esc(drift.g.name)}, one of your top priorities.` : 'Your actions match your top priorities.'}</p>
      <div class="rec"><div class="badge">One adjustment for next week</div><p>${esc(rec)}</p></div>
      ${claim('week-why', `<label>My own note on the week</label>${ta('w:why', 'What helped, what got in the way', 2)}`)}
      ${claim('week-change', `<label>My adjustment, in my words</label>${ta('w:change', 'When, where, how much', 2)}`)}</div>
    <div class="card"><h2>Noticed patterns · 30 days</h2><p class="small muted">Awareness only. These don't affect anything else.</p>
      ${(() => { const c30 = patternCounts(k, 30); return S.patterns.map(p => `<div class="al"><span>${p.icon} ${esc(p.name)}</span><div class="bar soft"><i style="width:${Math.min(100, (c30[p.id] || 0) / 10 * 100)}%"></i></div><b>${c30[p.id] || 0}</b></div>`).join(''); })()}</div>
    ${reflections(k)}`;
}
function recommend(r, topP, wk, drift) {
  if (r.eligible >= 3 && r.wins / r.eligible < 0.4) return 'Expectations are too high for this season. Choose Low energy on hard days on purpose: three checks done is better than a skipped day.';
  if (topP.length && topP[0][1] >= 2 && PATTERN_FIX[topP[0][0]]) return PATTERN_FIX[topP[0][0]];
  if (r.eligible >= 3 && wk.deliv.length === 0) return 'Pick one small deliverable and ship it by Wednesday, even if it isn\'t finished-finished.';
  if (drift) return `${drift.g.name} got attention on ${drift.n} of 7 days. Attach one small action to something you already do daily.`;
  if (r.eligible < 3) return 'Keep it simple: check in once a day, even on Low energy. Consistency first, intensity later.';
  return 'The structure is working. Raise one expectation slightly. Don\'t add anything new.';
}
function reflections(k) {
  const list = [...Array(14)].map((_, i) => addDays(k, -i)).map(kk => [kk, peek(kk)]).filter(([, d]) => d && d.ev.reflect);
  return list.length ? `<div class="card"><h2>Recent reflections</h2>${list.map(([kk, d]) => `<div class="log"><span class="dim">${kk} · ${esc(d.ev.rq)}</span><br>${esc(d.ev.reflect)}</div>`).join('')}</div>` : '';
}

/* ---------- Ideas: the parking lot ---------- */
function vIdeas() {
  const C = S.compass, ms = C.month.milestones, done = ms.filter(m => m.done).length, active = !!C.month.title.trim();
  return `<h1>Ideas</h1><p class="muted">Capture the idea, then let it wait. Finishing beats starting.</p>
    <div class="card ${active ? 'hero' : ''}"><div class="badge">Current commitment</div>
      ${active ? `<h2 style="margin:6px 0 4px">${esc(C.month.title)}</h2>
        <div class="small muted">${ms.length ? `${done}/${ms.length} milestones` : 'Add milestones in Compass'}${C.month.due ? ` · due ${esc(C.month.due)}` : ''}</div>
        <div class="bar"><i style="width:${ms.length ? done / ms.length * 100 : 0}%"></i></div>
        <button class="btn" data-a="proj-done">Mark project complete ✓</button>`
      : `<p class="muted">No active project. Promote one parked idea when you're ready, just one.</p>`}</div>
    <div class="card"><h2>💡 Park an idea</h2><textarea id="idea" rows="2" placeholder="What's the idea? Why does it excite you?"></textarea>
      <button class="btn ghost" data-a="idea-add">Park it</button></div>
    ${S.ideas.length ? `<div class="card claim" data-claim="ideas"><span class="ctag" aria-hidden="true"></span><h2>Parked · ${S.ideas.length}</h2>${S.ideas.map((x, i) => { const age = daysBetween(x.d, dkey());
      return `<div class="idea"><p>${esc(x.t)}</p><div class="row between"><span class="small dim">parked ${age ? age + ' day' + (age === 1 ? '' : 's') + ' ago' : 'today'}${staleIdea(x) ? ' · still exciting?' : ''}</span>
        <span class="row">${staleIdea(x) ? `<button class="link" data-a="idea-keep" data-i="${i}">Keep</button>` : ''}<button class="link" data-a="idea-del" data-i="${i}">Let go</button>${active ? '' : `<button class="link" data-a="idea-up" data-i="${i}">Make it the project</button>`}</span></div></div>`; }).join('')}
      ${active ? '<p class="small dim">Ideas can be promoted once the current project is complete.</p>' : ''}</div>` : ''}
    ${S.projects.length ? `<div class="card"><h2>Completed projects</h2>${S.projects.slice().reverse().map(p => `<div class="log">✓ ${esc(p.t)} <span class="dim">· ${esc(p.d)}</span></div>`).join('')}</div>` : ''}
    ${S.lettingGo ? `<p class="small dim center">${S.lettingGo} idea${S.lettingGo === 1 ? '' : 's'} let go. That's focus too.</p>` : ''}`;
}

/* ---------- Compass: direction + customisation ---------- */
function vCompass() {
  const C = S.compass, goalOpts = S.goals.map(g => [g.id, `${g.icon} ${g.name}`]), lvlOpts = [['low', 'Expected from Low energy'], ['normal', 'Expected from Normal'], ['high', 'Only on High energy']];
  const list = (items, ns, extra = () => '') => items.map((x, i) => `<div class="lv"><div class="row"><input class="ic" type="text" data-bind="${ns}:${i}.icon" value="${esc(x.icon)}"><input type="text" data-bind="${ns}:${i}.name" value="${esc(x.name)}">
      <button class="btn ghost sm" data-a="mv" data-l="${ns}" data-i="${i}" aria-label="Move up">↑</button><button class="btn danger sm" data-a="del" data-l="${ns}" data-i="${i}" aria-label="Delete">✕</button></div>${extra(x, i)}</div>`).join('');
  return `<h1>Compass</h1><p class="muted">Direction, priorities and the daily check-in, all editable.</p>
    <button class="btn ghost" data-a="reset">${S.onboarded ? 'Revisit the direction questions' : 'Set your direction'}</button>
    <div class="card"><h2 style="color:var(--good)">Vision · how you win</h2>${claim('c-vision', ta('c:vision', 'The life you\'re building, and enjoying on the way', 4))}
      <h2 style="color:#e59a9a;margin-top:16px">Anti-vision · what's at stake</h2>${claim('c-anti', ta('c:antiVision', 'The life you refuse to drift into', 4))}
      ${claim('c-identity', `<label>Identity</label>${inp('c:identity', 'I am the type of person who…')}`)}
      ${claim('c-year', `<label>1-year goal · the mission</label>${inp('c:yearGoal', 'One outcome that proves the old pattern is broken')}`)}</div>
    <div class="card"><h2>🎯 Current project</h2><p class="small muted">One at a time. New ideas wait in the parking lot.</p>${claim('c-project', inp('c:month.title', 'What are you finishing?'))}
      <label>Deadline</label>${inp('c:month.due', '', 'date')}<label>Milestones</label>
      ${C.month.milestones.map((m, i) => `<div class="row" style="margin:6px 0"><button class="box ${m.done ? 'on' : ''}" data-a="ms" data-i="${i}">${m.done ? '✓' : ''}</button>
        <input type="text" data-bind="c:month.milestones.${i}.t" value="${esc(m.t)}"><button class="link" data-a="ms-del" data-i="${i}">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-a="ms-add" style="margin-top:6px">+ Milestone</button></div>
    <div class="card"><h2>🧭 Long-term goals</h2><p class="small muted">Ordered by priority. The top three are checked for alignment in your weekly review.</p>${list(S.goals, 'G')}
      <button class="btn ghost sm" data-a="add" data-l="G">+ Goal</button></div>
    <div class="card"><h2>✅ Daily check-in</h2><p class="small muted">Keep it short. Each item serves a goal and is expected from a certain energy level. Low energy expects ${target('low')}, Normal ${target('normal')}, High ${target('high')}.</p>
      ${list(S.checks, 'K', (x, i) => `<label>Question</label><input type="text" data-bind="K:${i}.q" value="${esc(x.q)}">
        <div class="row" style="margin-top:8px">${sel(`K:${i}.goal`, goalOpts)}${sel(`K:${i}.lvl`, lvlOpts)}</div>`)}
      <button class="btn ghost sm" data-a="add" data-l="K">+ Check</button></div>
    <div class="card"><h2>🌀 Patterns to notice</h2><p class="small muted">Shown in the evening. Tracked for awareness, never scored.</p>${list(S.patterns, 'P')}
      <button class="btn ghost sm" data-a="add" data-l="P">+ Pattern</button></div>
    <div class="card"><h2>📏 Rules · constraints</h2>
      ${C.rules.map((r, i) => `<div class="row" style="margin:6px 0"><input type="text" data-bind="c:rules.${i}" value="${esc(r)}"><button class="link" data-a="rule-del" data-i="${i}">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-a="rule-add" style="margin-top:6px">+ Rule</button></div>
    <div class="card"><h2>⏰ Reminders</h2><p class="small muted">Two quiet nudges a day by default. Downloads a calendar file; open it on your phone to add it.</p>
      <div class="row"><div class="grow"><label>Morning</label>${inp('R:morning', '', 'time')}</div><div class="grow"><label>Evening</label>${inp('R:evening', '', 'time')}</div></div>
      <label>Optional autopilot checks (comma-separated times)</label>${inp('R:interrupts', 'leave empty for none')}
      <button class="btn" data-a="ics">Download reminders (.ics)</button></div>
    <div class="card"><h2>💾 Data</h2><p class="small muted">Everything lives on this device only. Back it up now and then.</p>
      <div class="row"><button class="btn ghost" data-a="export">Export backup</button><button class="btn ghost" data-a="import">Import</button></div>
      <input type="file" id="imp" accept="application/json" hidden>
      <details style="margin-top:12px"><summary>Danger zone</summary><button class="btn danger" data-a="wipe">Erase all data</button></details></div>
    <p class="small dim center">Framework from Dan Koe, "How to fix your entire life in 1 day".</p>`;
}

function vReset() {
  const i = S.reset.step, s = RESET_STEPS[i], bind = s.bind || `r:${s.id}`, last = i === RESET_STEPS.length - 1;
  let preview = '';
  if (s.bind === 'c:antiVision') preview = ['dull', 'tue5', 'tue10', 'oldid'].map(x => S.reset.answers[x]).filter(Boolean).map(esc).join('<br><br>');
  if (s.bind === 'c:vision') preview = ['ideal', 'believe'].map(x => S.reset.answers[x]).filter(Boolean).map(esc).join('<br><br>');
  return `<div class="inner"><div class="row between"><span class="small muted">${esc(s.sec)} · ${i + 1}/${RESET_STEPS.length}</span><button class="link" data-a="reset-x">Save & exit</button></div>
    <div class="progress"><i style="width:${(i + 1) / RESET_STEPS.length * 100}%"></i></div>
    <div class="q" style="font-size:22px">${esc(s.q)}</div>${s.hint ? `<p class="muted small">${esc(s.hint)}</p>` : ''}
    ${preview ? `<details><summary>Your earlier answers</summary><p class="small muted">${preview}</p></details>` : ''}
    ${s.input ? inp(bind) : ta(bind, 'Write without editing yourself…', 7)}
    <div class="row" style="margin-top:6px">${i ? '<button class="btn ghost" data-a="reset-back">Back</button>' : ''}<button class="btn" data-a="${last ? 'reset-done' : 'reset-next'}">${last ? 'Finish' : 'Next →'}</button></div></div>`;
}

/* ---------- claims: inputs waiting for you, like daily rewards spread across the tabs ---------- */
const staleIdea = x => daysBetween(x.d, dkey()) >= 7 && x.kept !== weekKey();
const TAB_NAMES = { today: 'Today', progress: 'Progress', ideas: 'Ideas', compass: 'Compass' };
function claimList() {
  const k = dkey(), d = peek(k) || blankDay(), C = S.compass, h = new Date().getHours(), dow = parse(k).getDay(), w = S.weeks[weekKey()] || {};
  const has = v => !!String(v ?? '').trim(), rest = d.energy === 'rest';
  const L = [{ id: 'energy', tab: 'today', icon: '🔋', label: 'Energy', done: !!d.energy, daily: true }];
  if (!rest) L.push({ id: 'checkin', tab: 'today', icon: '✅', label: 'Check-in', done: !!d.energy && doneCount(d) >= target(d.energy), daily: true },
    { id: 'output', tab: 'today', icon: '📦', label: 'Output', done: has(d.out), daily: true });
  if ((h >= 17 || d.closed) && !rest) L.push({ id: 'reflect', tab: 'today', icon: '🌙', label: 'Reflect', done: has(d.ev.reflect) || d.closed, daily: true },
    { id: 'tomorrow', tab: 'today', icon: '🌅', label: 'Tomorrow', done: has(d.ev.tomorrow) || d.closed, daily: true });
  if (dow === 0 || dow >= 5) L.push({ id: 'week-why', tab: 'progress', icon: '🗓', label: 'Week note', done: has(w.why), daily: true },
    { id: 'week-change', tab: 'progress', icon: '🧭', label: 'Adjustment', done: has(w.change), daily: true });
  if (S.ideas.some(staleIdea)) L.push({ id: 'ideas', tab: 'ideas', icon: '💡', label: 'Keep or let go', done: false, daily: true });
  [['c-vision', '🌄', 'Vision', C.vision], ['c-anti', '⚠️', 'Anti-vision', C.antiVision], ['c-identity', '🪪', 'Identity', C.identity],
    ['c-year', '🎯', '1-year goal', C.yearGoal], ['c-project', '🧱', 'Project', C.month.title]]
    .forEach(([id, icon, label, v]) => L.push({ id, tab: 'compass', icon, label, done: has(v) }));
  return L;
}
let lastDone = null; const claimedNow = new Set();
function untilMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const mins = Math.ceil((m - n) / 6e4); return `${Math.floor(mins / 60)}h ${pad(mins % 60)}m`; }
function claimBarHTML(list) {
  const today = list.filter(c => c.tab === 'today'), got = today.filter(c => c.done).length, all = got === today.length;
  const others = ['progress', 'ideas', 'compass'].map(t => [t, list.filter(c => c.tab === t && !c.done).length]).filter(([, n]) => n);
  return `<div class="row between"><span class="badge">${all ? 'All of today\'s claims collected' : 'Today\'s claims'}</span><span class="small muted">${got}/${today.length}</span></div>
    <div class="meter">${today.map(c => `<i class="${c.done ? 'on' : ''}"></i>`).join('')}</div>
    ${all ? `<p class="small muted">✓ Nicely done. New claims in <span class="countdown">${untilMidnight()}</span>.</p>`
      : `<div class="chips">${today.filter(c => !c.done).map(c => `<button class="chip glow" data-a="goto" data-id="${c.id}">${c.icon} ${esc(c.label)}</button>`).join('')}</div>`}
    ${others.length ? `<div class="chips" style="margin-top:8px">${others.map(([t, n]) => `<button class="chip away" data-tab="${t}">+${n} waiting on ${TAB_NAMES[t]}</button>`).join('')}</div>` : ''}`;
}
function syncClaims() {
  const list = claimList(), now = {};
  for (const c of list) {
    now[c.id] = c.done;
    const el = document.querySelector(`[data-claim="${c.id}"]`); if (!el) continue;
    const just = lastDone && lastDone[c.id] === false && c.done;
    if (just) claimedNow.add(c.id);
    el.classList.toggle('claimable', !c.done);
    el.classList.toggle('claimed', c.done && (c.daily || claimedNow.has(c.id)));
    if (just) celebrate(el);
  }
  document.querySelectorAll('[data-claim]').forEach(el => { if (!(el.dataset.claim in now)) el.classList.remove('claimable', 'claimed'); });
  for (const t in TAB_NAMES) { const n = list.filter(c => c.tab === t && !c.done).length, b = $(`#tabs [data-tab=${t}]`); if (b) b.dataset.badge = n || ''; }
  const bar = $('#claimbar'); if (bar) bar.innerHTML = claimBarHTML(list);
  lastDone = now;
}
function celebrate(el) {
  buzz(); el.classList.remove('burst'); void el.offsetWidth; el.classList.add('burst');
  const fx = document.createElement('span'); fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = '<b>+1</b>' + [...Array(10)].map((_, i) => { const a = i / 10 * Math.PI * 2; return `<i style="--dx:${Math.round(Math.cos(a) * 46)}px;--dy:${Math.round(Math.sin(a) * 34)}px"></i>`; }).join('');
  el.appendChild(fx); setTimeout(() => { fx.remove(); el.classList.remove('burst'); }, 1100);
}

/* ---------- render ---------- */
function render() {
  $('#view').innerHTML = { today: vToday, progress: vProgress, ideas: vIdeas, compass: vCompass }[tab]();
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  // Animate rings from their previous value, so progress visibly fills.
  requestAnimationFrame(() => document.querySelectorAll('.ring[data-p]').forEach(r => { r.style.setProperty('--p', r.dataset.p); }));
  ringFrom = null; pop = null;
  syncClaims();
}
function rerender(popId) { const r = $('.ring[data-p]'); ringFrom = r ? r.dataset.p : null; pop = popId; render(); }
function openModal() { const m = $('#modal'); m.hidden = false; m.innerHTML = vReset(); m.scrollTop = 0; const f = m.querySelector('textarea,input'); if (f) f.focus(); }
function closeModal() { $('#modal').hidden = true; render(); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2400); }
function milestoneToast(before) { // one quiet line when a lifetime milestone is crossed
  const after = lifetime(), names = { hours: ['focused hour', 'focused hours'], deliv: ['deliverable shipped', 'deliverables shipped'], days: ['active days', 'active days'], uncomf: ['hard thing done', 'hard things done'], projects: ['project completed', 'projects completed'] };
  for (const kind in names) { const crossed = MILESTONES[kind].filter(m => before[kind] < m && after[kind] >= m).pop(); if (crossed) { toast(`Milestone · ${crossed} ${names[kind][crossed === 1 ? 0 : 1]}`); return true; } }
  return false;
}

/* ---------- actions ---------- */
const LISTS = { G: () => S.goals, K: () => S.checks, P: () => S.patterns };
const NEW_ITEM = { G: () => ({ id: uid(), icon: '⭐', name: 'New goal' }), K: () => ({ id: uid(), icon: '⭐', name: 'New check', q: '', goal: S.goals[0]?.id, lvl: 'normal' }), P: () => ({ id: uid(), icon: '•', name: 'New pattern' }) };
const A = {
  reset() { openModal(); },
  'reset-next'() { S.reset.step++; save(); openModal(); },
  'reset-back'() { S.reset.step--; save(); openModal(); },
  'reset-x'() { closeModal(); },
  'reset-done'() { S.reset.step = 0; S.onboarded = true; save(); closeModal(); tab = 'today'; render(); toast('Direction set.'); },
  'skip-onboard'() { S.onboarded = true; save(); render(); },
  'hide-install'() { localStorage.setItem('levers.hideInstall', '1'); render(); },
  async install() { if (installEvt) { installEvt.prompt(); installEvt = null; render(); } },
  energy(b) {
    const d = day(), k = dkey(), was = status(k); d.energy = d.energy === b.dataset.id ? null : b.dataset.id; save(); buzz(); rerender();
    if (d.energy === 'rest') toast('Rest day. Recovery is part of the plan.'); else if (status(k) === 'win' && was !== 'win') toast('This day counts.');
  },
  check(b) {
    const d = day(), k = dkey(), was = status(k), before = lifetime(), id = b.dataset.id; d.checks[id] = !d.checks[id]; save(); buzz(); rerender(d.checks[id] ? id : null);
    if (status(k) === 'win' && was !== 'win') toast(d.energy === 'low' ? 'Low-energy day, done. It counts fully.' : 'This day counts.'); else milestoneToast(before);
  },
  focus(b) { const d = day(), before = lifetime(); d.focus = Math.max(0, d.focus + +b.dataset.v); save(); buzz(); rerender(+b.dataset.v > 0 ? 'focus' : null); milestoneToast(before); },
  uncomf(b) { const d = day(), before = lifetime(); d.uncomf = Math.max(0, d.uncomf + +b.dataset.v); save(); buzz(); rerender(+b.dataset.v > 0 ? 'uncomf' : null); milestoneToast(before); },
  deliv() {
    const name = prompt('What did you ship? (a few words)', day().out || ''); if (name === null) return;
    const before = lifetime(); day().deliv.push(name.trim() || 'Deliverable'); save(); buzz(); rerender('deliv'); milestoneToast(before) || toast('Shipped. Added to your foundation.');
  },
  'deliv-del'(b) { day().deliv.splice(b.dataset.i, 1); save(); rerender(); },
  ap(b) { const d = day(); d.ap[b.dataset.id] = !d.ap[b.dataset.id]; save(); rerender(); },
  rule(b) { const d = day(), i = b.dataset.i; d.rules[i] = !d.rules[i]; save(); render(); },
  nextq() { altQ++; render(); },
  nextr() { altR++; render(); },
  int(b) {
    const a = $('#int-ans').value.trim(); if (!a) return toast('Write a line first');
    const n = new Date(); day().ints.unshift({ t: `${pad(n.getHours())}:${pad(n.getMinutes())}`, q: b.dataset.q, a }); altQ = 0; save(); render(); toast('Logged');
  },
  close(b) {
    const d = day(); d.ev.rq = d.ev.reflect ? b.dataset.q : ''; d.closed = true;
    if (d.ev.tomorrow) { const t = day(addDays(dkey(), 1)); if (!t.out) t.out = d.ev.tomorrow; }
    save(); render(); toast('Day closed. Rest well.');
  },
  reopen() { day().closed = false; save(); render(); },
  async share() {
    const k = dkey(), d = day(), r = rolling(), L = lifetime();
    const lines = [`Levers · ${k} · ${d.energy === 'rest' ? 'Rest day' : status(k) === 'win' ? '✅ Day counted' : 'In progress'}${d.energy ? ` (${d.energy} energy)` : ''}`,
      S.checks.map(c => `${c.icon}${d.checks[c.id] ? '✓' : '·'}`).join(' '),
      d.out ? `Output: ${d.out}` : '', d.deliv.length ? `Shipped: ${d.deliv.join(', ')}` : '',
      `This week: ${r.wins}/${r.eligible} · Lifetime: ${L.hours}h focused, ${L.deliv} shipped`].filter(Boolean).join('\n');
    try { if (navigator.share) await navigator.share({ text: lines }); else { await navigator.clipboard.writeText(lines); toast('Copied. Paste it to your partner'); } }
    catch (e) { if (e.name !== 'AbortError') { await navigator.clipboard?.writeText(lines).catch(() => {}); toast('Copied'); } }
  },
  'idea-add'() { const t = $('#idea').value.trim(); if (!t) return toast('Write the idea first'); S.ideas.unshift({ t, d: dkey() }); save(); render(); toast('Parked. It will keep.'); },
  'idea-keep'(b) { S.ideas[b.dataset.i].kept = weekKey(); save(); render(); },
  goto(b) {
    const el = document.querySelector(`[data-claim="${b.dataset.id}"]`); if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    const f = el.querySelector('input,textarea'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 350);
  },
  'idea-del'(b) { S.ideas.splice(b.dataset.i, 1); S.lettingGo++; save(); render(); },
  'idea-up'(b) {
    if (S.compass.month.title.trim()) return toast('Finish the current project first');
    const [x] = S.ideas.splice(b.dataset.i, 1); S.compass.month = { title: x.t.split('\n')[0].slice(0, 120), due: addDays(dkey(), 30), milestones: [] }; save(); render(); toast('New project. Add milestones in Compass.');
  },
  'proj-done'() {
    const C = S.compass; if (!confirm(`Mark "${C.month.title}" complete?`)) return;
    const before = lifetime(); S.projects.push({ t: C.month.title, d: dkey() }); C.month = { title: '', due: addDays(dkey(), 30), milestones: [] }; save(); buzz(); render();
    milestoneToast(before) || toast('Project complete. Now you can choose what\'s next.');
  },
  ms(b) { const m = S.compass.month.milestones[b.dataset.i]; m.done = !m.done; save(); buzz(); render(); },
  'ms-add'() { S.compass.month.milestones.push({ t: '', done: false }); save(); render(); },
  'ms-del'(b) { S.compass.month.milestones.splice(b.dataset.i, 1); save(); render(); },
  'rule-add'() { S.compass.rules.push(''); save(); render(); },
  'rule-del'(b) { S.compass.rules.splice(b.dataset.i, 1); Object.values(S.days).forEach(d => { d.rules = {}; }); save(); render(); },
  add(b) { LISTS[b.dataset.l]().push(NEW_ITEM[b.dataset.l]()); save(); render(); },
  del(b) { const l = LISTS[b.dataset.l](); if (l.length > 1 && confirm(`Delete "${l[b.dataset.i].name}"? Past history is kept.`)) { l.splice(b.dataset.i, 1); save(); render(); } },
  mv(b) { const l = LISTS[b.dataset.l](), i = +b.dataset.i; if (i > 0) { [l[i - 1], l[i]] = [l[i], l[i - 1]]; save(); render(); } },
  ics() { download('levers-reminders.ics', buildICS(), 'text/calendar'); toast('Open the file to add it to your calendar'); },
  export() { download(`levers-backup-${dkey()}.json`, JSON.stringify(S, null, 2), 'application/json'); },
  import() { $('#imp').click(); },
  wipe() { if (confirm('Erase everything on this device? This cannot be undone.')) { localStorage.removeItem(KEY); S = fresh(); render(); } },
};

function download(name, text, type) {
  const url = URL.createObjectURL(new Blob([text], { type })); const a = document.createElement('a');
  a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function buildICS() {
  const R = S.reminders, start = dkey().replace(/-/g, ''), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const ev = [], icsText = x => String(x).replace(/\\/g, '\\\\').replace(/[,;]/g, m => '\\' + m).replace(/\n/g, '\\n');
  const add = (time, title, desc) => {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(time).trim()); if (!m) return;
    const t = pad(m[1]) + m[2] + '00';
    ev.push(['BEGIN:VEVENT', `UID:levers-${uid()}@levers.app`, `DTSTAMP:${stamp}`, `DTSTART:${start}T${t}`, 'DURATION:PT5M', 'RRULE:FREQ=DAILY',
      `SUMMARY:${icsText(title)}`, `DESCRIPTION:${icsText(desc)}`, 'TRANSP:TRANSPARENT',
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'TRIGGER:PT0M', `DESCRIPTION:${icsText(title)}`, 'END:VALARM', 'END:VEVENT'].join('\r\n'));
  };
  add(R.morning, 'Levers · energy + today\'s output', 'Pick your energy level and the one thing you\'ll produce.');
  String(R.interrupts).split(',').forEach((t, i) => add(t, INTERRUPTS[i % INTERRUPTS.length], 'One honest line in Levers.'));
  add(R.evening, 'Levers · check in', 'Tap what\'s true. Reflection optional.');
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Levers//EN', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].join('\r\n');
}

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; render(); scrollTo(0, 0); return; }
  const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) { e.preventDefault(); A[b.dataset.a](b); }
});
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset.bind) return;
  setBind(el.dataset.bind, el.dataset.num ? +el.value : el.value);
});
document.addEventListener('change', e => {
  if (e.target.dataset.rerender || e.target.type === 'date') render();
  else if (e.target.dataset.bind && e.target.closest('[data-claim]')) syncClaims();
  if (e.target.id === 'imp' && e.target.files[0]) {
    e.target.files[0].text().then(t => { const s = JSON.parse(t); if (!s.v) throw 0; S = migrate(s); save(); render(); toast('Backup restored'); })
      .catch(() => toast('That file isn\'t a Levers backup'));
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.matches('input[type=text][data-bind]')) { e.preventDefault(); e.target.blur(); } });
setInterval(() => document.querySelectorAll('.countdown').forEach(c => { c.textContent = untilMidnight(); }), 30000);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (tab === 'today') render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.activeElement?.dataset?.bind && $('#modal').hidden) render(); });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
save(); // persist any v1 → v2 migration
render();
