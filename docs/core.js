'use strict';
/* Levers core: constants, state and progress maths. No DOM work at load, so the service worker can import it too.
   Levers — cumulative progress, personal alignment, sustainable discipline.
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
// Saved to localStorage (the source of truth) and mirrored to IndexedDB so the service worker can read it when a push arrives.
function save() { if (typeof localStorage === 'undefined') return; localStorage.setItem(KEY, JSON.stringify(S)); mirrorSoon(); if (typeof ivPushSoon === 'function') ivPushSoon(); }
let mirrorT = null;
function mirrorSoon() { clearTimeout(mirrorT); mirrorT = setTimeout(mirrorNow, 400); }
function mirrorNow() { clearTimeout(mirrorT); return idb.set('state', S).catch(() => {}); }
const idb = { // tiny key/value store shared by the page and the service worker
  open() { return this.p ||= new Promise((res, rej) => { const r = indexedDB.open('levers', 1); r.onupgradeneeded = () => r.result.createObjectStore('kv'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); },
  async get(k) { const db = await this.open(); return new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async set(k, v) { const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => res(); t.onerror = () => rej(t.error); }); },
};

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

