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
  const base = { d: () => day(), c: () => S.compass, r: () => S.reset.answers, G: () => S.goals, K: () => S.checks, P: () => S.patterns, R: () => S.reminders, S: () => S, I: () => iv().cfg,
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
  out += `<div id="claimbar" class="claims"></div><div id="ivslot">${ivCardHTML()}</div>` + installCard();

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
        ${claim('reflect', `<div class="badge">${esc(cat)}</div><div class="q">${esc(q)}</div>${vta('d:ev.reflect', 'A sentence is enough. Tap the mic to talk instead.', 2, 'reflect')}`)}
        <label>Noticed today <span class="dim">(just noticing, not scoring)</span></label>
        <div class="chips">${S.patterns.map(a => `<button class="chip ${d.ap[a.id] ? 'on soft' : ''}" data-a="ap" data-id="${a.id}">${a.icon} ${esc(a.name)}</button>`).join('')}</div>
        ${claim('tomorrow', `<label>Tomorrow's first output</label>${inp('d:ev.tomorrow', 'Decide now, start without deliberating')}`)}
        <button class="btn" data-a="close" data-q="${esc(q)}">Close the day</button></div>`;
  }

  // 5 · Quiet extras: thread principles, available but out of the way
  const iq = INTERRUPTS[(parse(k).getDate() + d.ints.length + altQ) % INTERRUPTS.length];
  out += `<details class="card fold"><summary>Direction · rules · autopilot</summary>
      ${C.vision ? `<div class="small dim">How you win</div><div class="win">${esc(C.vision)}</div>` : ''}
      ${C.antiVision ? `<div class="small dim">What you're moving away from</div><div class="stake">${esc(C.antiVision)}</div>` : ''}
      ${C.month.title ? `<div class="small dim">Current project</div><p><b>${esc(C.month.title)}</b></p>` : ''}
      ${C.rules.length ? `<h3>Rules kept today</h3>${C.rules.map((x, i) => `<button class="check" data-a="rule" data-i="${i}"><span class="box ${d.rules[i] ? 'on' : ''}">${d.rules[i] ? '✓' : ''}</span><span>${esc(x)}</span></button>`).join('')}` : ''}
      <h3>Autopilot check</h3>
      <div class="row between"><div class="q grow">${esc(iq)}</div><button class="link" data-a="nextq">Another</button></div>
      <div class="vfield"><textarea id="int-ans" rows="2" placeholder="One honest line"></textarea>${micBtn('', 'int-ans')}</div><button class="btn ghost" data-a="int" data-q="${esc(iq)}">Log</button>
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

/* ---------- Progress: grouped into Overview · This week · Patterns ---------- */
let ptab = null;
function toneCounts(end = dkey(), n = 7) { const c = { pos: 0, mix: 0, heavy: 0 }; for (let i = 0; i < n; i++) { const d = peek(addDays(end, -i)); if (d && c[d.ev.tone] !== undefined) c[d.ev.tone]++; } return c; }
const toneChips = t => `<div class="tones"><span class="tone t-pos">${t.pos} positive</span><span class="tone t-mix">${t.mix} to change</span><span class="tone t-heavy">${t.heavy} heavy</span></div>`;
function vProgress() {
  const k = dkey(), L = lifetime();
  const stat = (kind, v, unit, label) => { const m = nextMilestone(kind, v);
    return `<div class="stat"><b>${v}${unit}</b><span>${label}</span>${m ? `<div class="bar"><i style="width:${m.pct}%"></i></div><small>next · ${m.goal}${unit}</small>` : '<small>every milestone reached</small>'}</div>`; };
  const keys = Object.keys(S.days).sort().filter(kk => kk <= k && status(kk) !== 'none');
  const bricks = keys.map((kk, i) => { const d = peek(kk), st = status(kk);
    return `<i class="b-${st} ${d.deliv.length ? 'gold' : ''} ${i === keys.length - 1 && kk === k ? 'new' : ''}" title="${kk}"></i>`; }).join('');
  const r = rolling(), pc = patternCounts(), topP = Object.entries(pc).sort((a, b) => b[1] - a[1]), tc = toneCounts();
  let wk = { focus: 0, deliv: [], uncomf: 0, checks: 0, reflections: 0 };
  for (let i = 0; i < 7; i++) { const d = peek(addDays(k, -i)); if (!d) continue; wk.focus += d.focus; wk.deliv.push(...d.deliv); wk.uncomf += d.uncomf; wk.checks += doneCount(d); if (d.ev.reflect) wk.reflections++; }
  const eligibleDays = Math.max(1, r.eligible);
  const align = S.goals.map((g, i) => ({ g, i, n: goalDays(g.id) }));
  const drift = align.slice(0, 3).filter(a => a.n < Math.min(3, eligibleDays)).sort((a, b) => a.n - b.n)[0];
  const rec = recommend(r, topP, wk, drift, tc);
  const PN = id => S.patterns.find(p => p.id === id);
  const weekPending = claimList().some(c => c.tab === 'progress' && !c.done);
  const cur = ptab || (weekPending ? 'week' : 'overview');
  const recCard = `<div class="rec"><div class="badge">One adjustment for this week</div><p>${esc(rec)}</p></div>`;
  const views = {
    overview: `<div class="stats">${stat('hours', L.hours, 'h', 'focused hours')}${stat('deliv', L.deliv, '', 'deliverables shipped')}
        ${stat('days', L.days, '', 'active days')}${stat('uncomf', L.uncomf, '', 'hard things done')}${stat('projects', L.projects, '', 'projects completed')}
        <div class="stat"><b>${r.wins}/${r.eligible}</b><span>rolling 7-day consistency</span><div class="bar"><i style="width:${r.eligible ? r.wins / r.eligible * 100 : 0}%"></i></div><small>${r.rest} rest day${r.rest === 1 ? '' : 's'}, not counted against you</small></div></div>
      ${recCard}
      <div class="card"><div class="row between"><h2>Foundation</h2><span class="small muted">${keys.length} brick${keys.length === 1 ? '' : 's'}</span></div>
        ${keys.length ? `<div class="wall">${bricks}</div>` : '<p class="muted small">Your first brick appears with your first check-in.</p>'}
        <div class="legend"><span><i class="b-win"></i>counted</span><span><i class="b-active"></i>showed up</span><span><i class="b-rest"></i>rest</span><span><i class="b-win gold"></i>shipped</span></div></div>`,
    week: `<div class="card"><h2>🗓 Weekly review · last 7 days</h2>
        <h3>Actually accomplished</h3>
        <div class="sum"><span><b>${Math.round(wk.focus / 6) / 10}h</b> focused</span><span><b>${wk.deliv.length}</b> shipped</span><span><b>${wk.uncomf}</b> hard things</span><span><b>${wk.checks}</b> checks</span></div>
        ${wk.deliv.length ? `<div class="chips">${wk.deliv.slice(0, 12).map(x => `<span class="chip">📦 ${esc(x)}</span>`).join('')}</div>` : ''}
        <h3>Consistency</h3><p>${r.wins} of ${r.eligible} days counted${r.rest ? `, plus ${r.rest} planned rest` : ''}.</p>
        <h3>How the week felt</h3>${(tc.pos + tc.mix + tc.heavy) ? toneChips(tc) : '<p class="muted small">No reflections read yet this week.</p>'}
        <h3>Most common obstacles</h3>
        ${topP.length ? `<div class="chips">${topP.slice(0, 3).map(([id, c]) => { const p = PN(id); return p ? `<span class="chip">${p.icon} ${esc(p.name)} · ${c}×</span>` : ''; }).join('')}</div>` : '<p class="muted small">None noticed this week.</p>'}
        <h3>Alignment with priorities</h3>
        ${align.map(a => `<div class="al"><span>${a.g.icon} ${esc(a.g.name)}${a.i < 3 ? ' <em>priority</em>' : ''}</span><div class="bar"><i style="width:${a.n / 7 * 100}%"></i></div><b>${a.n}/7</b></div>`).join('')}
        <p class="small muted">${drift ? `You're drifting from ${drift.g.icon} ${esc(drift.g.name)}, one of your top priorities.` : 'Your actions match your top priorities.'}</p>
        ${recCard}
        ${claim('week-why', `<label>My own note on the week</label>${vta('w:why', 'What helped, what got in the way', 2, 'reflect')}`)}
        ${claim('week-change', `<label>My adjustment, in my words</label>${vta('w:change', 'When, where, how much', 2, 'plan')}`)}</div>`,
    patterns: `<div class="card"><h2>Noticed patterns · 30 days</h2><p class="small muted">Awareness only. These don't affect anything else.</p>
        ${(() => { const c30 = patternCounts(k, 30); return S.patterns.map(p => `<div class="al"><span>${p.icon} ${esc(p.name)}</span><div class="bar soft"><i style="width:${Math.min(100, (c30[p.id] || 0) / 10 * 100)}%"></i></div><b>${c30[p.id] || 0}</b></div>`).join(''); })()}</div>
      <div class="card"><h2>Reflection tone · 30 days</h2>${(() => { const t = toneCounts(k, 30); return (t.pos + t.mix + t.heavy) ? toneChips(t) : '<p class="muted small">Write an evening reflection to start seeing this.</p>'; })()}</div>
      ${reflections(k)}`,
  };
  return `<h1>Progress</h1><p class="muted">Everything here accumulates. A missed day never takes anything away.</p>
    <div class="subnav" role="tablist">${[['overview', 'Overview'], ['week', 'This week'], ['patterns', 'Patterns']].map(([id, l]) =>
      `<button role="tab" aria-selected="${cur === id}" class="${cur === id ? 'on' : ''}" data-a="ptab" data-id="${id}">${l}${id === 'week' && weekPending ? '<i class="dot" aria-hidden="true"></i>' : ''}</button>`).join('')}</div>
    ${ivInsightCard()}${views[cur]}`;
}
function recommend(r, topP, wk, drift, tc = { heavy: 0 }) {
  if (r.eligible >= 3 && r.wins / r.eligible < 0.4) return 'Expectations are too high for this season. Choose Low energy on hard days on purpose: three checks done is better than a skipped day.';
  if (tc.heavy >= 3) return 'Several heavy days this week. Before adding output, plan one restorative thing: time outside, people you like, or a full night of sleep.';
  if (topP.length && topP[0][1] >= 2 && PATTERN_FIX[topP[0][0]]) return PATTERN_FIX[topP[0][0]];
  if (r.eligible >= 3 && wk.deliv.length === 0) return 'Pick one small deliverable and ship it by Wednesday, even if it isn\'t finished-finished.';
  if (drift) return `${drift.g.name} got attention on ${drift.n} of 7 days. Attach one small action to something you already do daily.`;
  if (r.eligible < 3) return 'Keep it simple: check in once a day, even on Low energy. Consistency first, intensity later.';
  return 'The structure is working. Raise one expectation slightly. Don\'t add anything new.';
}
function reflections(k) {
  const list = [...Array(14)].map((_, i) => addDays(k, -i)).map(kk => [kk, peek(kk)]).filter(([, d]) => d && d.ev.reflect);
  return list.length ? `<div class="card"><h2>Recent reflections</h2>${list.map(([kk, d]) => `<div class="log">${d.ev.tone ? `<i class="tdot t-${d.ev.tone}"></i>` : ''}<span class="dim">${kk} · ${esc(d.ev.rq)}</span><br>${esc(d.ev.reflect)}</div>`).join('')}</div>` : '';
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
        </div><div class="acts">${staleIdea(x) ? `<button class="btn ghost sm" data-a="idea-keep" data-i="${i}">Keep</button>` : ''}<button class="btn ghost sm" data-a="idea-del" data-i="${i}">Let go</button>${active ? '' : `<button class="btn sm" data-a="idea-up" data-i="${i}">Make it the project</button>`}</div></div>`; }).join('')}
      ${active ? '<p class="small dim">Ideas can be promoted once the current project is complete.</p>' : ''}</div>` : ''}
    ${S.projects.length ? `<div class="card"><h2>Completed projects</h2>${S.projects.slice().reverse().map(p => `<div class="log">✓ ${esc(p.t)} <span class="dim">· ${esc(p.d)}</span></div>`).join('')}</div>` : ''}
    ${S.lettingGo ? `<p class="small dim center">${S.lettingGo} idea${S.lettingGo === 1 ? '' : 's'} let go. That's focus too.</p>` : ''}`;
}

/* ---------- Compass: grouped, collapsible; groups with something waiting open themselves ---------- */
const openGroups = new Set(['direction']), closedGroups = new Set();
function vCompass() {
  const C = S.compass, claims = claimList(), goalOpts = S.goals.map(g => [g.id, `${g.icon} ${g.name}`]), lvlOpts = [['low', 'Expected from Low energy'], ['normal', 'Expected from Normal'], ['high', 'Only on High energy']];
  const list = (items, ns, extra = () => '') => items.map((x, i) => `<div class="lv"><div class="row"><input class="ic" type="text" data-bind="${ns}:${i}.icon" value="${esc(x.icon)}" aria-label="Icon"><input type="text" data-bind="${ns}:${i}.name" value="${esc(x.name)}" aria-label="Name">
      <button class="btn ghost sm" data-a="mv" data-l="${ns}" data-i="${i}" aria-label="Move up">↑</button><button class="btn danger sm" data-a="del" data-l="${ns}" data-i="${i}" aria-label="Delete">✕</button></div>${extra(x, i)}</div>`).join('');
  const grp = (id, icon, title, sub, ids, inner) => {
    const pending = claims.filter(c => ids.includes(c.id) && !c.done).length;
    const open = !closedGroups.has(id) && (openGroups.has(id) || pending > 0);
    return `<details class="card grp" data-g="${id}" data-ids="${ids.join(' ')}" ${open ? 'open' : ''}><summary><span class="gi" aria-hidden="true">${icon}</span><span class="grow"><b>${title}</b><small>${esc(sub)}</small></span>${pending ? `<span class="gbadge" aria-label="${pending} waiting">${pending}</span>` : '<span class="gbadge" hidden></span>'}</summary><div class="gbody">${inner}</div></details>`;
  };
  return `<h1>Compass</h1><p class="muted">Direction first. Setup and settings when you need them.</p>
    ${grp('direction', '🧭', 'Direction', 'Vision · anti-vision · identity · mission', ['c-vision', 'c-anti', 'c-identity', 'c-year'], `
      <button class="btn ghost" data-a="reset" style="margin-top:0">${S.onboarded ? 'Revisit the direction questions' : 'Answer the direction questions'}</button>
      <h3 style="color:var(--good)">Vision · how you win</h3>${claim('c-vision', vta('c:vision', 'The life you\'re building, and enjoying on the way', 4, 'plan'))}
      <h3 style="color:#e59a9a">Anti-vision · what's at stake</h3>${claim('c-anti', vta('c:antiVision', 'The life you refuse to drift into', 4, 'plan'))}
      ${claim('c-identity', `<label>Identity</label>${inp('c:identity', 'I am the type of person who…')}`)}
      ${claim('c-year', `<label>1-year goal · the mission</label>${inp('c:yearGoal', 'One outcome that proves the old pattern is broken')}`)}`)}
    ${grp('project', '🎯', 'Current project', C.month.title || 'None yet: one at a time', ['c-project'], `
      ${claim('c-project', inp('c:month.title', 'What are you finishing?'))}
      <label>Deadline</label>${inp('c:month.due', '', 'date')}<label>Milestones</label>
      ${C.month.milestones.map((m, i) => `<div class="row" style="margin:6px 0"><button class="box ${m.done ? 'on' : ''}" data-a="ms" data-i="${i}" aria-label="Toggle milestone">${m.done ? '✓' : ''}</button>
        <input type="text" data-bind="c:month.milestones.${i}.t" value="${esc(m.t)}"><button class="link" data-a="ms-del" data-i="${i}" aria-label="Delete milestone">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-a="ms-add" style="margin-top:6px">+ Milestone</button>`)}
    ${grp('setup', '🛠', 'Daily setup', `${S.goals.length} goals · ${S.checks.length} checks · ${S.patterns.length} patterns · ${C.rules.length} rules`, [], `
      <h3>Long-term goals · by priority</h3><p class="small muted">The top three are checked for alignment in your weekly review.</p>${list(S.goals, 'G')}
      <button class="btn ghost sm" data-a="add" data-l="G">+ Goal</button>
      <h3>Daily check-in</h3><p class="small muted">Low energy expects ${target('low')}, Normal ${target('normal')}, High ${target('high')}.</p>
      ${list(S.checks, 'K', (x, i) => `<label>Question</label><input type="text" data-bind="K:${i}.q" value="${esc(x.q)}">
        <div class="row" style="margin-top:8px">${sel(`K:${i}.goal`, goalOpts)}${sel(`K:${i}.lvl`, lvlOpts)}</div>`)}
      <button class="btn ghost sm" data-a="add" data-l="K">+ Check</button>
      <h3>Patterns to notice</h3><p class="small muted">Shown in the evening. Never scored.</p>${list(S.patterns, 'P')}
      <button class="btn ghost sm" data-a="add" data-l="P">+ Pattern</button>
      <h3>Rules · constraints</h3>
      ${C.rules.map((r, i) => `<div class="row" style="margin:6px 0"><input type="text" data-bind="c:rules.${i}" value="${esc(r)}"><button class="link" data-a="rule-del" data-i="${i}" aria-label="Delete rule">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-a="rule-add" style="margin-top:6px">+ Rule</button>`)}
    ${grp('voice', '🗣', 'Inner voice', iv().cfg.on ? `On · up to ${iv().cfg.perDay} a day` : 'Off', [], ivSettingsHTML())}
    ${grp('settings', '⚙️', 'Settings', 'Reminders · voice · backup', [], `
      <h3>Reminders</h3><p class="small muted">Two quiet nudges a day by default. Downloads a calendar file; open it on your phone to add it.</p>
      <div class="row"><div class="grow"><label>Morning</label>${inp('R:morning', '', 'time')}</div><div class="grow"><label>Evening</label>${inp('R:evening', '', 'time')}</div></div>
      <label>Optional autopilot checks (comma-separated times)</label>${inp('R:interrupts', 'leave empty for none')}
      <button class="btn" data-a="ics">Download reminders (.ics)</button>
      <h3>Voice input</h3><p class="small muted">${SR ? 'Language for the 🎙 button in reflection fields.' : 'This browser has no built-in voice input here. Use the microphone key on your keyboard instead.'}</p>
      ${SR ? sel('S:voiceLang', [['', 'Phone default'], ['en-US', 'English (US)'], ['en-GB', 'English (UK)'], ['fr-FR', 'Français'], ['ar-MA', 'العربية (المغرب)'], ['es-ES', 'Español']]) : ''}
      <h3>Data</h3><p class="small muted">Everything lives on this device only. Back it up now and then.</p>
      <div class="row"><button class="btn ghost" data-a="export">Export backup</button><button class="btn ghost" data-a="import">Import</button></div>
      <input type="file" id="imp" accept="application/json" hidden>
      <details style="margin-top:12px"><summary>Danger zone</summary><button class="btn danger" data-a="wipe">Erase all data</button></details>`)}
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
    ${s.input ? inp(bind) : vta(bind, 'Write, or tap the mic and talk. Don\'t edit yourself.', 7, 'plan')}
    <div class="row" style="margin-top:6px">${i ? '<button class="btn ghost" data-a="reset-back">Back</button>' : ''}<button class="btn" data-a="${last ? 'reset-done' : 'reset-next'}">${last ? 'Finish' : 'Next →'}</button></div></div>`;
}

/* ---------- claims: inputs waiting for you, like daily rewards spread across the tabs ---------- */
const staleIdea = x => !!x && daysBetween(x.d, dkey()) >= 7 && (!x.kept || daysBetween(x.kept, dkey()) >= 7);
const TAB_NAMES = { today: 'Today', progress: 'Progress', ideas: 'Ideas', compass: 'Compass' };
function claimList() {
  const k = dkey(), d = peek(k) || blankDay(), C = S.compass, h = new Date().getHours(), dow = parse(k).getDay(), w = S.weeks[weekKey()] || {};
  const has = v => !!String(v ?? '').trim(), rest = d.energy === 'rest';
  const L = [{ id: 'energy', tab: 'today', icon: '🔋', label: 'Energy', done: !!d.energy, daily: true }];
  if (!rest) { // a rest day asks for nothing beyond choosing rest
    if (d.energy) L.push({ id: 'checkin', tab: 'today', icon: '✅', label: 'Check-in', done: doneCount(d) >= target(d.energy), daily: true });
    L.push({ id: 'output', tab: 'today', icon: '📦', label: 'Output', done: has(d.out), daily: true });
    if (h >= 17 || d.closed) L.push({ id: 'reflect', tab: 'today', icon: '🌙', label: 'Reflect', done: has(d.ev.reflect) || d.closed, daily: true },
      { id: 'tomorrow', tab: 'today', icon: '🌅', label: 'Tomorrow', done: has(d.ev.tomorrow) || d.closed, daily: true });
    if (dow === 0 || dow >= 5) L.push({ id: 'week-why', tab: 'progress', icon: '🗓', label: 'Week note', done: has(w.why), daily: true },
      { id: 'week-change', tab: 'progress', icon: '🧭', label: 'Adjustment', done: has(w.change), daily: true });
    if (S.ideas.some(staleIdea) || S.ideasReviewed === k) L.push({ id: 'ideas', tab: 'ideas', icon: '💡', label: 'Keep or let go', done: !S.ideas.some(staleIdea), daily: true });
  }
  // One-time direction fields: highlighted in place on Compass, never as a nav badge.
  [['c-vision', '🌄', 'Vision', C.vision], ['c-anti', '⚠️', 'Anti-vision', C.antiVision], ['c-identity', '🪪', 'Identity', C.identity],
    ['c-year', '🎯', '1-year goal', C.yearGoal], ['c-project', '🧱', 'Project', C.month.title]]
    .forEach(([id, icon, label, v]) => L.push({ id, tab: 'compass', icon, label, done: has(v), quiet: true }));
  return L;
}
let lastDone = null, lastDay = null, syncT = null, barHTML = '';
const claimedNow = new Set(), celebrated = new Set();
function untilMidnight() { const n = new Date(), m = new Date(n); m.setHours(24, 0, 0, 0); const mins = Math.ceil((m - n) / 6e4); return `${Math.floor(mins / 60)}h ${pad(mins % 60)}m`; }
function claimBarHTML(list) {
  const today = list.filter(c => c.tab === 'today'), got = today.filter(c => c.done).length, all = got === today.length;
  const others = ['progress', 'ideas'].map(t => [t, list.filter(c => c.tab === t && !c.done).length]).filter(([, n]) => n);
  const chips = today.filter(c => !c.done).map(c => `<button class="chip glow" data-a="goto" data-id="${c.id}">${c.icon} ${esc(c.label)}</button>`).join('')
    + others.map(([t, n]) => `<button class="chip away" data-tab="${t}">${TAB_NAMES[t]} · ${n}</button>`).join('');
  return `<div class="row between"><span class="badge">${all ? 'All of today\'s claims collected' : 'Today\'s claims'}</span><span class="small muted">${got}/${today.length}${all ? ` · new in <span class="countdown">${untilMidnight()}</span>` : ''}</span></div>
    <div class="meter" role="progressbar" aria-valuemin="0" aria-valuemax="${today.length}" aria-valuenow="${got}" aria-label="Today's claims">${today.map(c => `<i class="${c.done ? 'on' : ''}"></i>`).join('')}</div>
    ${chips ? `<div class="chips">${chips}</div>` : ''}`;
}
function announce(t) { let sr = $('#sr'); if (!sr) { sr = document.createElement('div'); sr.id = 'sr'; sr.className = 'sr'; sr.setAttribute('aria-live', 'polite'); document.body.appendChild(sr); } sr.textContent = t; }
function syncClaims() {
  clearTimeout(syncT);
  const k = dkey(); if (k !== lastDay) { lastDone = null; claimedNow.clear(); celebrated.clear(); lastDay = k; } // a new day never celebrates by itself
  const list = claimList(), now = {};
  for (const c of list) {
    now[c.id] = c.done;
    const el = document.querySelector(`[data-claim="${c.id}"]`); if (!el) continue;
    const just = lastDone && lastDone[c.id] === false && c.done;
    if (just) claimedNow.add(c.id);
    el.classList.toggle('claimable', !c.done);
    el.classList.toggle('claimed', c.done && (c.daily || claimedNow.has(c.id)));
    if (just && !celebrated.has(c.id)) { celebrated.add(c.id); celebrate(el); announce(`${c.label} claimed`); } // once per claim per day
  }
  document.querySelectorAll('[data-claim]').forEach(el => { if (!(el.dataset.claim in now)) el.classList.remove('claimable', 'claimed'); });
  for (const t in TAB_NAMES) {
    const n = list.filter(c => c.tab === t && !c.done && !c.quiet).length, b = $(`#tabs [data-tab=${t}]`);
    if (b) { b.dataset.badge = n || ''; b.setAttribute('aria-label', n ? `${TAB_NAMES[t]}, ${n} waiting` : TAB_NAMES[t]); }
  }
  document.querySelectorAll('.grp[data-ids]').forEach(g => { const ids = g.dataset.ids.split(' '), n = list.filter(c => ids.includes(c.id) && !c.done).length, gb = g.querySelector('.gbadge');
    if (gb) { gb.hidden = !n; gb.textContent = n || ''; gb.setAttribute('aria-label', `${n} waiting`); } });
  const bar = $('#claimbar'), html = claimBarHTML(list);
  if (bar && (bar.innerHTML === '' || html !== barHTML)) bar.innerHTML = html; // left alone when unchanged, so a tap on it is never lost
  barHTML = html; lastDone = now;
}
// Blurring a field fires 'change' on the same tap that may land on a claim chip: run the sync after that click.
let pointerDown = false;
document.addEventListener('pointerdown', () => { pointerDown = true; }, true);
['pointerup', 'pointercancel'].forEach(ev => document.addEventListener(ev, () => setTimeout(() => { pointerDown = false; }, 0), true));
function syncSoon() { clearTimeout(syncT); syncT = setTimeout(syncClaims, 320); }
function celebrate(el) {
  buzz(); el.classList.remove('burst'); void el.offsetWidth; el.classList.add('burst');
  const fx = document.createElement('span'); fx.className = 'fx'; fx.setAttribute('aria-hidden', 'true');
  fx.innerHTML = '<b>+1</b>' + [...Array(10)].map((_, i) => { const a = i / 10 * Math.PI * 2; return `<i style="--dx:${Math.round(Math.cos(a) * 46)}px;--dy:${Math.round(Math.sin(a) * 34)}px"></i>`; }).join('');
  el.appendChild(fx); setTimeout(() => { fx.remove(); el.classList.remove('burst'); }, 1100);
}

/* ---------- voice input + a reading of what you wrote (on-device: nothing leaves the phone) ---------- */
const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
const MIC = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z"/></svg>';
const STOP = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/></svg>';
const micBtn = (bind, id = '') => SR ? `<button type="button" class="micbtn" data-a="mic" ${bind ? `data-for="${bind}"` : `data-id="${id}"`} aria-label="Dictate">${MIC}</button>` : '';
const vta = (bind, ph = '', rows = 3, mode = 'plan') => `<div class="vfield">${ta(bind, ph, rows)}${micBtn(bind)}</div><div class="read" data-read-for="${bind}" data-mode="${mode}" aria-live="polite">${readHTML(getBind(bind), mode)}</div>`;
let rec = null, recKey = null, readT = null;
function startMic(b) {
  const key = b.dataset.for || '#' + b.dataset.id;
  if (rec) { const same = recKey === key; rec.stop(); if (same) return; }
  const target = () => (b.dataset.for ? document.querySelector(`[data-bind="${b.dataset.for}"]`) : document.getElementById(b.dataset.id));
  const el = target(); if (!el) return;
  const base = el.value.trim() ? el.value.trim() + ' ' : ''; let fin = '';
  // Re-query on every write: a re-render may have replaced the field while listening.
  const write = (txt, done) => { const t = target(); if (t) { t.value = txt; t.dispatchEvent(new Event('input', { bubbles: true })); if (done) t.dispatchEvent(new Event('change', { bubbles: true })); } else if (b.dataset.for) setBind(b.dataset.for, txt); };
  const setUI = on => { const t = target(), btn = document.querySelector(b.dataset.for ? `.micbtn[data-for="${b.dataset.for}"]` : `.micbtn[data-id="${b.dataset.id}"]`);
    t?.closest('.vfield')?.classList.toggle('rec', on); if (btn) { btn.classList.toggle('rec', on); btn.innerHTML = on ? STOP : MIC; btn.setAttribute('aria-label', on ? 'Stop dictation' : 'Dictate'); } };
  const r = new SR(); r.lang = S.voiceLang || navigator.language || 'en-US'; r.continuous = true; r.interimResults = true;
  r.onresult = e => { let interim = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const x = e.results[i]; if (x.isFinal) fin += x[0].transcript.trim() + ' '; else interim += x[0].transcript; } write((base + fin + interim).trim(), false); };
  r.onerror = e => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') toast('Allow the microphone to use voice input'); else if (!['aborted', 'no-speech'].includes(e.error)) toast('Voice input stopped'); };
  r.onend = () => { setUI(false); const cur = (target()?.value ?? '').trim(); write((base + fin).trim() || cur, true); rec = null; recKey = null; };
  try { r.start(); rec = r; recKey = key; setUI(true); buzz(); } catch (err) { toast('Voice input is unavailable here'); }
}

const LEX = {
  pos: 'proud grateful thankful enjoyed enjoy enjoying fun finished shipped published completed built made wrote created calm present happy good great progress learned focused alive energized energised strong love loved peaceful clear won better connected rested satisfied excited laughed beautiful helped content glad relieved free fier fière heureux heureuse contente calme fini bien progrès',
  neg: 'avoided avoid avoiding procrastinated procrastinate procrastinating anxious anxiety stressed stress tired exhausted lazy failed fail failing wasted scrolled scrolling guilty guilt overwhelmed stuck afraid scared fear angry sad bored distracted lonely frustrated frustrating behind worried worry hate regret ashamed numb drained useless hopeless fatigué fatiguée stressé stressée triste peur bloqué bloquée perdu',
};
const POS = new Set(LEX.pos.split(' ')), NEG = new Set(LEX.neg.split(' '));
const NEGATORS = new Set(['not', 'no', 'never', "didn't", "don't", "wasn't", "isn't", "couldn't", 'without', 'pas', 'jamais']);
// [kind, pattern, push-back]. First two matches are shown.
const PUSH = [
  ['harsh', /\b(i'?m|i am|so|such a|feel)\s+(lazy|useless|stupid|worthless|a failure|pathetic|hopeless)\b|\bhate myself\b/i, 'That\'s harsh. Would you say it to a friend who had your day? Name one thing you did do.'],
  ['vague', /\b(should|try to|trying to|maybe|hopefully|someday|at some point|i guess|kind of|sort of)\b/i, '"Should" and "try" aren\'t plans. What exactly will you do, and when?'],
  ['defer', /\b(tomorrow|later|next week|once i|when i have|when i'?m ready)\b/i, 'Watch the "once I…". What\'s the smallest version you could do before then?'],
  ['blame', /\b(no time|too busy|because of (them|him|her|work)|they made me|not my fault)\b/i, 'Some of this was outside your control. Which part wasn\'t?'],
  ['perfect', /\b(perfect|not ready|not good enough|one more (pass|tweak|round))\b/i, 'Ready is a feeling, not a fact. What would shipping it at 80% look like?'],
  ['absolute', /\b(always|never|nothing|everything|everyone|nobody)\b/i, 'You used an absolute. Is it literally true? Name one exception.'],
];
const INPUT_RE = /\b(read|reading|watched|watching|researched|researching|research|course|video|youtube|podcast|article|tutorial|learning about|studied)\b/i;
const OUTPUT_RE = /\b(wrote|built|shipped|made|published|sent|created|launched|drafted|recorded|designed|coded|posted|finished|called|pitched)\b/i;
function readText(text, mode) {
  const t = String(text || '').trim(), words = t.toLowerCase().match(/[\p{L}']+/gu) || [];
  if (words.length < 4) return null;
  let pos = 0, neg = 0;
  words.forEach((w, i) => { const flip = NEGATORS.has(words[i - 1]) || NEGATORS.has(words[i - 2]); if (POS.has(w)) flip ? neg++ : pos++; else if (NEG.has(w)) flip ? pos++ : neg++; });
  const push = []; let harsh = false, vague = false;
  for (const [kind, re, msg] of PUSH) if (re.test(t)) { if (kind === 'harsh') harsh = true; if (kind === 'vague') vague = true; if (push.length < 2) push.push(msg); }
  if (push.length < 2 && INPUT_RE.test(t) && !OUTPUT_RE.test(t)) push.push('A lot of input here. What did you produce from it?');
  const specific = /\d|\b(am|pm|minutes?|hours?|monday|tuesday|wednesday|thursday|friday|saturday|sunday|morning|evening|today|tonight)\b/i.test(t);
  const action = OUTPUT_RE.test(t) || /\b(ran|walked|trained|cooked|met|talked|fixed|planned|cleaned|lifted|stretched|meditated)\b/i.test(t);
  const clarity = Math.max(1, Math.min(5, 1 + (words.length >= 12) + specific + action + /\b(because|so that|next|instead)\b/i.test(t) - vague));
  if (push.length < 2 && clarity <= 2 && mode === 'plan') push.push('Make it concrete: a number, a place, a time, a person.');
  const score = pos - neg - (harsh ? 2 : 0);
  const tone = harsh || score <= -2 ? 'heavy' : score >= 1 && neg <= pos / 2 ? 'pos' : 'mix';
  return { tone, clarity, push };
}
const TONE_LABEL = { pos: 'Positive', mix: 'Something to change', heavy: 'Heavy' };
function readHTML(text, mode) {
  const r = readText(text, mode); if (!r) return '';
  const dots = [1, 2, 3, 4, 5].map(i => `<i class="${i <= r.clarity ? 'on' : ''}"></i>`).join('');
  const keep = r.tone === 'pos' && !r.push.length && mode === 'reflect' ? `<div class="keep"><b>Keep this</b><p>What made it work? Name it so you can repeat it.</p></div>` : '';
  return `<div class="read-row">${mode === 'reflect' ? `<span class="tone t-${r.tone}">${TONE_LABEL[r.tone]}</span>` : ''}<span class="clar" role="img" aria-label="Clarity ${r.clarity} of 5">Clarity <span class="cdots">${dots}</span></span></div>
    ${r.push.length ? `<div class="push"><b>Push back</b>${r.push.map(p => `<p>${esc(p)}</p>`).join('')}</div>` : keep}`;
}
function updateRead(bind, value) {
  const box = document.querySelector(`.read[data-read-for="${bind}"]`); if (!box) return;
  const html = readHTML(value, box.dataset.mode); if (box.innerHTML !== html) { box.innerHTML = html; box.classList.remove('fresh'); void box.offsetWidth; box.classList.add('fresh'); }
  if (bind === 'd:ev.reflect') { const r = readText(value, 'reflect'), d = day(), tone = r ? r.tone : ''; if (d.ev.tone !== tone) { d.ev.tone = tone; save(); } }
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
    if (ivOnCheck(d.checks[id])) return; // a nudge just led here: the acknowledgment carries the real numbers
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
  'idea-keep'(b) { S.ideas[b.dataset.i].kept = dkey(); S.ideasReviewed = dkey(); save(); render(); },
  mic(b) { startMic(b); },
  ptab(b) { ptab = b.dataset.id; render(); },
  goto(b) {
    const el = document.querySelector(`[data-claim="${b.dataset.id}"]`) || document.querySelector('[data-claim="energy"]'); if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash');
    const f = el.querySelector('input,textarea'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 350);
  },
  'idea-del'(b) { if (staleIdea(S.ideas[b.dataset.i])) S.ideasReviewed = dkey(); S.ideas.splice(b.dataset.i, 1); S.lettingGo++; save(); render(); },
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

Object.assign(A, IV_ACTIONS);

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
  const t = e.target.closest('[data-tab]'); if (t) { tab = t.dataset.tab; ptab = null; render(); scrollTo(0, 0); return; }
  const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) { e.preventDefault(); A[b.dataset.a](b); }
});
document.addEventListener('input', e => {
  const el = e.target; if (!el.dataset.bind) return;
  setBind(el.dataset.bind, el.dataset.num ? +el.value : el.value);
  if (el.dataset.bind === 'd:out') day().seeded = true; // a manual edit (even clearing it) wins over last night's plan
  if (document.querySelector(`.read[data-read-for="${el.dataset.bind}"]`)) { clearTimeout(readT); readT = setTimeout(() => updateRead(el.dataset.bind, el.value), 650); }
});
document.addEventListener('change', e => {
  if (e.target.dataset.rerender || e.target.type === 'date') render();
  else if (e.target.dataset.bind) { if (e.target.closest('[data-claim]')) (pointerDown ? syncSoon() : syncClaims()); if (document.querySelector(`.read[data-read-for="${e.target.dataset.bind}"]`)) { clearTimeout(readT); updateRead(e.target.dataset.bind, e.target.value); } }
  if (e.target.id === 'imp' && e.target.files[0]) {
    e.target.files[0].text().then(t => { const s = JSON.parse(t); if (!s.v) throw 0; S = migrate(s); save(); render(); toast('Backup restored'); })
      .catch(() => toast('That file isn\'t a Levers backup'));
  }
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229) return; // never interrupt predictive/IME keyboards
  const t = e.target; if (t.matches('input[type=text][data-bind]') || (t.matches('textarea[data-bind]') && t.rows <= 2 && !e.shiftKey)) { e.preventDefault(); t.blur(); }
});
document.addEventListener('toggle', e => { const g = e.target.dataset && e.target.dataset.g; if (!g) return; if (e.target.open) { openGroups.add(g); closedGroups.delete(g); } else { openGroups.delete(g); closedGroups.add(g); } }, true);
setInterval(() => {
  if (lastDay && dkey() !== lastDay && !document.activeElement?.dataset?.bind && $('#modal').hidden && !rec) return render(); // the day rolled over while open
  document.querySelectorAll('.countdown').forEach(c => { c.textContent = untilMidnight(); });
  ivTick();
}, 30000);
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (tab === 'today') render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.activeElement?.dataset?.bind && $('#modal').hidden) render(); if (!document.hidden) ivTick(); });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
save(); // persist any v1 → v2 migration
ivBoot();
render();
ivTick();
