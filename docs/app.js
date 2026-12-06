'use strict';
/* Levers — daily accountability built on Dan Koe's "How to fix your entire life in 1 day".
   Anti-vision = stakes · Vision = win condition · 1-year goal = mission
   1-month project = boss fight · Daily levers = quests · Constraints = rules */

const KEY = 'levers.v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const dkey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const parse = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = parse(k); d.setDate(d.getDate() + n); return dkey(d); };
const uid = () => Math.random().toString(36).slice(2, 9);
const WEIGHTS = { 3: 'Critical', 2: 'Grow', 1: 'Maintain' };

const DEFAULT_LEVERS = [
  { id: 'hustle', icon: '🚀', name: 'Side hustle', min: '30 min on the task that moves it', full: '2h deep work — ship something', weight: 3 },
  { id: 'money', icon: '💰', name: 'Money work', min: 'Improve 1 thing a buyer/client sees', full: '1h polishing the offer or the work that pays', weight: 3 },
  { id: 'craft', icon: '🎯', name: 'Career craft', min: '20 min deliberate practice', full: 'Deliver one standout piece of work', weight: 2 },
  { id: 'train', icon: '🏋️', name: 'Train', min: '20 min of movement', full: 'Full workout', weight: 2 },
  { id: 'health', icon: '🥗', name: 'Live healthy', min: 'No junk food + 7h in bed', full: 'Sleep, protein, water, 8k steps', weight: 2 },
  { id: 'social', icon: '🤝', name: 'Social', min: 'Reach out to 1 person', full: 'Real time with people', weight: 1 },
];
const DEFAULT_RULES = [
  'No phone for the first 30 minutes',
  'The one thing before messages & email',
  'No scrolling in bed',
  'Never miss the one thing twice in a row',
];
const INTERRUPTS = [
  'What am I avoiding right now by doing what I\'m doing?',
  'If someone filmed the last 2 hours, what would they conclude I want from my life?',
  'Am I moving toward the life I hate, or the life I want?',
  'What\'s the most important thing I\'m pretending isn\'t important?',
  'Did I just act to protect an old identity — or from what I actually want?',
  'Is this the work that pays/builds my thing, or the work that just feels productive?',
  'When did I feel most alive today? When did I feel most dead?',
  'What would the person in my vision do in the next hour?',
];
const RESET_STEPS = [
  { sec: 'Anti-vision · the stakes', id: 'dull', q: 'What is the dull, persistent dissatisfaction you\'ve learned to live with?', hint: 'Not what\'s unbearable — what\'s tolerable. That\'s the trap.' },
  { sec: 'Anti-vision · the stakes', id: 'complain', q: 'What do you complain about repeatedly but never actually change?' },
  { sec: 'Anti-vision · the stakes', id: 'tue5', q: 'If nothing changes, describe an average Tuesday 5 years from now.', hint: 'Where do you wake up? How does your body feel? What\'s your first thought? Who\'s around you? What do you do 9–6?' },
  { sec: 'Anti-vision · the stakes', id: 'tue10', q: 'Now 10 years. What did you miss? Which doors closed? Who stopped calling?' },
  { sec: 'Anti-vision · the stakes', id: 'already', q: 'Who in your life is already living that future? What does it cost them?' },
  { sec: 'Anti-vision · the stakes', id: 'oldid', q: 'What identity would you have to give up to actually change?', hint: '"I\'m not a business person." "I\'m not the gym type." "I\'m too busy to see friends."' },
  { sec: 'Vision · the win condition', id: 'ideal', q: 'Forget realistic. Describe an average Tuesday 3 years from now, exactly how you\'d want it.' },
  { sec: 'Vision · the win condition', id: 'believe', q: 'What would you have to believe about yourself for that life to feel natural?' },
  { sec: 'Vision · the win condition', id: 'thisweek', q: 'What would you do THIS WEEK if you were already that person?' },
  { sec: 'Synthesis', bind: 'c:antiVision', q: 'Write your ANTI-VISION in a few lines — the life you refuse to live. Make it sting.', hint: 'You\'ll read this every morning.' },
  { sec: 'Synthesis', bind: 'c:vision', q: 'Write your VISION in a few lines — the life you\'re building.' },
  { sec: 'Synthesis', bind: 'c:identity', q: 'Identity: "I am the type of person who…"', input: true },
  { sec: 'The mission', bind: 'c:yearGoal', q: '1-year goal: one outcome that would prove the old pattern is broken.', input: true },
  { sec: 'The boss fight', bind: 'c:month.title', q: '1-month project: what must be true in 30 days to know you\'re on track?', input: true, hint: 'Add milestones in Compass. Your daily levers (side hustle, money work, career, training, health, social) are pre-loaded — tune them there too.' },
];

function fresh() {
  return {
    v: 1, created: dkey(), onboarded: false,
    compass: { antiVision: '', vision: '', identity: '', yearGoal: '', month: { title: '', due: addDays(dkey(), 30), milestones: [] }, rules: [...DEFAULT_RULES] },
    levers: DEFAULT_LEVERS.map(l => ({ ...l })),
    reminders: { morning: '07:00', interrupts: '11:00, 14:00, 16:30', evening: '21:30' },
    days: {}, weeks: {}, reset: { answers: {}, step: 0 },
  };
}
function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v) return { ...fresh(), ...s }; } catch (e) { /* corrupted: start fresh */ }
  return fresh();
}
let S = load();
let tab = 'today', altQ = 0, installEvt = null;
const save = () => localStorage.setItem(KEY, JSON.stringify(S));

const blankDay = () => ({ levers: {}, rules: {}, priority: null, m: { intent: '', avoid: '' }, locked: false, ev: { rating: 0, avoided: '', identity: '', lesson: '', tomorrow: null }, closed: false, ints: [] });
function day(k = dkey()) { if (!S.days[k]) S.days[k] = blankDay(); return S.days[k]; }

/* ---------- scoring ---------- */
function score(k) {
  const d = S.days[k]; if (!d) return null;
  let w = 0, g = 0;
  for (const l of S.levers) { const wt = l.weight * (d.priority === l.id ? 2 : 1); w += wt; g += wt * (d.levers[l.id] || 0) / 2; }
  return w ? Math.round(g / w * 100) : 0;
}
const won = k => { const d = S.days[k]; return !!d && !!d.priority && (d.levers[d.priority] || 0) === 2 && score(k) >= 60; };
const nonZero = k => { const d = S.days[k]; return !!d && Object.values(d.levers).some(v => v > 0); };
function streak() { let k = dkey(), n = 0; if (!won(k)) k = addDays(k, -1); while (won(k)) { n++; k = addDays(k, -1); } return n; }
function hits(id, from, n) { let c = 0; for (let i = 0; i < n; i++) { const d = S.days[addDays(from, -i)]; if (d && (d.levers[id] || 0) > 0) c++; } return c; }
function neglected() {
  // Most-skipped lever over the last 7 days (ending yesterday); ties go to the higher-weight lever.
  const y = addDays(dkey(), -1); let best = null;
  for (const l of S.levers) { const c = hits(l.id, y, 7); const r = c - l.weight * 0.1; if (!best || r < best.r) best = { l, c, r }; }
  return best;
}
const hasHistory = () => Object.keys(S.days).some(k => k < dkey());
const lever = id => S.levers.find(l => l.id === id);
const orderedLevers = d => [...S.levers].sort((a, b) => (b.id === d.priority) - (a.id === d.priority) || b.weight - a.weight);
function suggestion() {
  if (hasHistory()) { const n = neglected(); if (n && n.c <= 3) return { id: n.l.id, why: `Neglected: ${n.l.name} — ${n.c}/7 days` }; }
  const top = [...S.levers].sort((a, b) => b.weight - a.weight)[0];
  return top ? { id: top.id, why: `Highest priority: ${top.name}` } : null;
}

/* ---------- bindings: data-bind="d:m.intent" (today) | c: compass | r: reset answers | L: levers | R: reminders | w: this week ---------- */
const weekKey = (k = dkey()) => { const d = parse(k); const dow = (d.getDay() + 6) % 7; d.setDate(d.getDate() - dow); return dkey(d); };
function root(p) {
  const [ns, path] = p.split(':');
  const base = { d: () => day(), c: () => S.compass, r: () => S.reset.answers, L: () => S.levers, R: () => S.reminders,
    w: () => (S.weeks[weekKey()] ||= { neglect: '', why: '', change: '' }) }[ns]();
  return [base, path.split('.')];
}
function setBind(p, v) { const [b, parts] = root(p); let o = b; for (let i = 0; i < parts.length - 1; i++) o = o[parts[i]]; o[parts.at(-1)] = v; save(); }
function getBind(p) { const [b, parts] = root(p); return parts.reduce((o, k) => (o == null ? o : o[k]), b) ?? ''; }
const ta = (bind, ph = '', rows = 3) => `<textarea data-bind="${bind}" rows="${rows}" placeholder="${esc(ph)}">${esc(getBind(bind))}</textarea>`;
const inp = (bind, ph = '', type = 'text') => `<input type="${type}" data-bind="${bind}" placeholder="${esc(ph)}" value="${esc(getBind(bind))}">`;

/* ---------- views ---------- */
function vToday() {
  const k = dkey(), d = day(k), C = S.compass, h = new Date().getHours(), sc = score(k), st = streak();
  const dateStr = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  let out = `<div class="top"><div><div class="date">${esc(dateStr)}</div><h1>${greeting(h)}</h1>
    <div class="row wrap"><span class="pill fire">🔥 ${st} day${st === 1 ? '' : 's'} won</span>${won(k) ? '<span class="pill" style="color:var(--good)">✓ Today won</span>' : ''}</div></div>
    <div class="ring" style="--p:${sc}"><div>${sc}%</div></div></div>`;

  if (!S.onboarded) out += `<div class="card hero"><h2>Start with the reset</h2>
    <p class="muted">Most people try to change habits before they change what they're running from and toward. Spend 20–40 honest minutes on the questions first: your anti-vision, vision, 1-year mission and 1-month boss fight.</p>
    <button class="btn" data-a="reset">Begin the reset →</button><button class="btn ghost" data-a="skip-onboard">Skip — use defaults</button></div>`;

  out += installCard();

  // Morning lock-in
  if (!d.locked) {
    const sug = suggestion();
    out += `<div class="card hero"><h2>🌅 Morning lock-in</h2>
      ${C.antiVision ? `<div class="small dim">What's at stake</div><div class="stake">${esc(C.antiVision)}</div>` : ''}
      ${C.vision ? `<div class="small dim">How you win</div><div class="win">${esc(C.vision)}</div>` : ''}
      ${C.identity ? `<div class="ident">${esc(C.identity)}</div>` : ''}
      <label>The ONE thing today — if only this gets done, the day counts</label>
      <div class="chips">${S.levers.map(l => `<button class="chip ${d.priority === l.id ? 'on' : ''} ${sug && sug.id === l.id && d.priority !== l.id ? 'sug' : ''}" data-a="prio" data-id="${l.id}">${l.icon} ${esc(l.name)}</button>`).join('')}</div>
      ${sug ? `<p class="small muted">Suggested · ${esc(sug.why)}</p>` : ''}
      <label>What specifically makes today a win?</label>${inp('d:m.intent', 'e.g. Publish the landing page')}
      <label>What will I be tempted to avoid — and how will I catch it?</label>${inp('d:m.avoid', 'e.g. Opening Slack before deep work')}
      <button class="btn" data-a="lock">Lock it in</button></div>`;
  } else {
    const p = lever(d.priority);
    out += `<div class="card"><div class="row between"><div class="grow"><div class="badge">The one thing</div>
      <h2 style="margin:4px 0">${p ? `${p.icon} ${esc(p.name)}` : '—'}</h2><div class="muted small">${esc(d.m.intent)}</div>
      ${d.m.avoid ? `<div class="small dim" style="margin-top:4px">Watch for: ${esc(d.m.avoid)}</div>` : ''}</div>
      <button class="link" data-a="unlock">Edit</button></div></div>`;
  }

  // Quests
  out += `<div class="card"><div class="row between"><h2>Daily levers</h2><span class="small dim">tap: minimum → full</span></div>
    ${orderedLevers(d).map(l => { const s = d.levers[l.id] || 0, one = d.priority === l.id;
      return `<button class="quest ${one ? 'one' : ''}" data-a="lever" data-id="${l.id}"><span class="ic">${l.icon}</span>
        <span class="grow">${one ? '<span class="badge">★ The one thing · ×2</span><br>' : ''}<span class="nm">${esc(l.name)}</span>
        <div class="sub">${s === 2 ? '✓ ' + esc(l.full) : 'Min: ' + esc(l.min)}</div></span>
        <span class="state s${s}">${s === 2 ? 'FULL' : s === 1 ? 'MIN' : '—'}</span></button>`; }).join('')}</div>`;

  // Rules
  if (S.compass.rules.length) out += `<div class="card"><h2>📏 Rules kept today</h2>${S.compass.rules.map((r, i) =>
    `<button class="check" data-a="rule" data-i="${i}"><span class="box ${d.rules[i] ? 'on' : ''}">${d.rules[i] ? '✓' : ''}</span><span>${esc(r)}</span></button>`).join('')}</div>`;

  // Interrupt
  const q = INTERRUPTS[(parse(k).getDate() + d.ints.length + altQ) % INTERRUPTS.length];
  out += `<div class="card"><div class="row between"><h2>⚡ Interrupt autopilot</h2><button class="link" data-a="nextq">Another</button></div>
    <div class="q">${esc(q)}</div><textarea id="int-ans" rows="2" placeholder="Answer honestly, in one line…"></textarea>
    <button class="btn ghost" data-a="int" data-q="${esc(q)}">Log answer</button>
    ${d.ints.map(i => `<div class="log"><span class="dim">${esc(i.t)} · ${esc(i.q)}</span><br>${esc(i.a)}</div>`).join('')}</div>`;

  // Evening
  if (d.closed) {
    out += `<div class="card"><h2>🌙 Day closed · ${d.ev.rating}/10</h2>${d.ev.lesson ? `<p>Lesson: ${esc(d.ev.lesson)}</p>` : ''}
      <button class="btn" data-a="share">Send to accountability partner</button><button class="btn ghost" data-a="reopen">Reopen review</button></div>`;
  } else if (h >= 17 || d.locked) {
    out += `<div class="card"><h2>🌙 Evening synthesis</h2>
      <label>Rate the day honestly</label><div class="chips">${[...Array(10)].map((_, i) => `<button class="chip ${d.ev.rating === i + 1 ? 'on' : ''}" data-a="rate" data-v="${i + 1}">${i + 1}</button>`).join('')}</div>
      <label>What did I avoid today?</label>${inp('d:ev.avoided', 'Be specific')}
      <label>Where did the old identity win?</label>${inp('d:ev.identity', 'The moment I chose comfort / the old story')}
      <label>One lesson for tomorrow</label>${inp('d:ev.lesson')}
      <label>Tomorrow's one thing</label><div class="chips">${S.levers.map(l => `<button class="chip ${d.ev.tomorrow === l.id ? 'on' : ''}" data-a="tmrw" data-id="${l.id}">${l.icon} ${esc(l.name)}</button>`).join('')}</div>
      <button class="btn" data-a="close">Close the day</button></div>`;
  }

  if (C.antiVision && d.locked) out += `<div class="card"><div class="small dim">Skipping today moves you toward</div><div class="stake">${esc(C.antiVision)}</div></div>`;
  return out;
}

function greeting(h) { return h < 12 ? 'Win the morning' : h < 17 ? 'Stay off autopilot' : 'Close the loop'; }

function installCard() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
  if (standalone || localStorage.getItem('levers.hideInstall')) return '';
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  return `<div class="card"><div class="row between"><h2>📲 Put it on your home screen</h2><button class="link" data-a="hide-install">Hide</button></div>
    <p class="small muted">${ios ? 'In Safari tap <b>Share</b> → <b>Add to Home Screen</b>.' : 'Chrome: <b>⋮</b> → <b>Install app</b> / <b>Add to Home screen</b>.'} It opens full-screen and works offline.</p>
    ${installEvt ? '<button class="btn sm" data-a="install">Install now</button>' : ''}</div>`;
}

function vProgress() {
  const k = dkey(), C = S.compass, ms = C.month.milestones, done = ms.filter(m => m.done).length;
  let won30 = 0, nz30 = 0, sum7 = 0, n7 = 0;
  for (let i = 0; i < 30; i++) { const kk = addDays(k, -i); if (won(kk)) won30++; if (nonZero(kk)) nz30++; if (i < 7) { const s = score(kk); if (s != null) { sum7 += s; n7++; } } }
  const daysLeft = C.month.due ? Math.ceil((parse(C.month.due) - parse(k)) / 864e5) : null;
  // 12-week heatmap, Monday-aligned columns ending this week
  const start = addDays(weekKey(k), -77); let heat = '';
  for (let w = 0; w < 12; w++) {
    heat += '<div class="col">';
    for (let dd = 0; dd < 7; dd++) { const kk = addDays(start, w * 7 + dd); const s = kk > k ? null : score(kk);
      heat += `<i class="${won(kk) ? 'w' : ''}" title="${kk}${s != null ? ' · ' + s + '%' : ''}" style="${s ? `background:rgba(245,181,68,${0.15 + s / 120})` : ''}"></i>`; }
    heat += '</div>';
  }
  const neg = hasHistory() ? neglected() : null;
  const recent = [...Array(14)].map((_, i) => addDays(k, -i)).filter(kk => S.days[kk] && (S.days[kk].ev.avoided || S.days[kk].ev.lesson));
  return `<h1>Progress</h1><p class="muted">Days won = the one thing done fully + day score ≥ 60%.</p>
    <div class="stats"><div class="stat"><b>🔥 ${streak()}</b><span>current streak</span></div><div class="stat"><b>${won30}/30</b><span>days won</span></div>
    <div class="stat"><b>${n7 ? Math.round(sum7 / n7) : 0}%</b><span>avg score · 7d</span></div><div class="stat"><b>${nz30}/30</b><span>non-zero days</span></div></div>
    ${C.month.title ? `<div class="card"><div class="badge">Boss fight · 1-month project</div><h2 style="margin:4px 0 2px">${esc(C.month.title)}</h2>
      <div class="small muted">${ms.length ? `${done}/${ms.length} milestones` : 'Add milestones in Compass'}${daysLeft != null ? ` · ${daysLeft >= 0 ? daysLeft + ' days left' : 'deadline passed ' + -daysLeft + 'd ago'}` : ''}</div>
      <div class="bar"><i style="width:${ms.length ? done / ms.length * 100 : 0}%"></i></div></div>` : ''}
    <div class="card"><h2>Last 12 weeks</h2><div class="heat">${heat}</div><p class="small dim">Brighter = higher score · outlined = day won</p></div>
    <div class="card"><h2>Levers · last 7 days</h2>${S.levers.map(l => `<div class="row between" style="padding:8px 0;border-bottom:1px solid var(--line)">
      <span class="grow">${l.icon} ${esc(l.name)} <span class="dim small">· ${hits(l.id, k, 30)}/30d</span></span>
      <span class="dots">${[...Array(7)].map((_, i) => { const d = S.days[addDays(k, i - 6)]; return `<span class="dot s${d ? d.levers[l.id] || 0 : 0}"></span>`; }).join('')}</span></div>`).join('')}</div>
    <div class="card"><h2>🗓 Weekly review</h2>
      ${neg ? `<div class="alert">Most neglected pillar: <b>${neg.l.icon} ${esc(neg.l.name)}</b> — done ${neg.c}/7 days.</div>` : ''}
      <label>Which pillar did I neglect, and why?</label>${ta('w:why', '', 2)}
      <label>One change for this week</label>${ta('w:change', 'Make it concrete: when, where, how much', 2)}</div>
    ${recent.length ? `<div class="card"><h2>Patterns · what I avoided</h2>${recent.map(kk => { const e = S.days[kk].ev;
      return `<div class="log"><span class="dim">${kk}</span>${e.avoided ? `<br>Avoided: ${esc(e.avoided)}` : ''}${e.lesson ? `<br>Lesson: ${esc(e.lesson)}` : ''}</div>`; }).join('')}</div>` : ''}`;
}

function vCompass() {
  const C = S.compass;
  return `<h1>Compass</h1><p class="muted">Your game: the stakes, the win, the mission, the boss fight, the quests and the rules.</p>
    <button class="btn ghost" data-a="reset">${S.onboarded ? 'Redo the reset questions' : 'Begin the reset'}</button>
    <div class="card"><h2 style="color:#ff8f8f">Anti-vision · the stakes</h2>${ta('c:antiVision', 'The life you refuse to live', 4)}
      <h2 style="color:var(--good);margin-top:16px">Vision · how you win</h2>${ta('c:vision', 'The life you\'re building', 4)}
      <label>Identity</label>${inp('c:identity', 'I am the type of person who…')}</div>
    <div class="card"><h2>🎯 1-year goal · the mission</h2>${inp('c:yearGoal', 'One outcome that breaks the old pattern')}</div>
    <div class="card"><h2>⚔️ 1-month project · the boss fight</h2>${inp('c:month.title', 'What must be true in 30 days?')}
      <label>Deadline</label>${inp('c:month.due', '', 'date')}<label>Milestones</label>
      ${C.month.milestones.map((m, i) => `<div class="row" style="margin:6px 0"><button class="box ${m.done ? 'on' : ''}" style="background-color:${m.done ? '' : 'transparent'}" data-a="ms" data-i="${i}">${m.done ? '✓' : ''}</button>
        <input type="text" data-bind="c:month.milestones.${i}.t" value="${esc(m.t)}"><button class="link" data-a="ms-del" data-i="${i}">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-a="ms-add" style="margin-top:6px">+ Milestone</button></div>
    <div class="card"><h2>📏 Rules · constraints</h2><p class="small muted">What you won't do, even to win.</p>
      ${C.rules.map((r, i) => `<div class="row" style="margin:6px 0"><input type="text" data-bind="c:rules.${i}" value="${esc(r)}"><button class="link" data-a="rule-del" data-i="${i}">✕</button></div>`).join('')}
      <button class="btn ghost sm" data-a="rule-add" style="margin-top:6px">+ Rule</button></div>
    <div class="card"><h2>🕹 Daily levers · the quests</h2><p class="small muted">Weight sets priority: Critical counts ×3 in your score, Grow ×2, Maintain ×1. Keep the minimum small enough to do on your worst day.</p>
      ${S.levers.map((l, i) => `<div class="lv"><div class="row"><input class="ic" type="text" data-bind="L:${i}.icon" value="${esc(l.icon)}"><input type="text" data-bind="L:${i}.name" value="${esc(l.name)}"></div>
        <label>Minimum (bad day)</label><input type="text" data-bind="L:${i}.min" value="${esc(l.min)}">
        <label>Full (good day)</label><input type="text" data-bind="L:${i}.full" value="${esc(l.full)}">
        <div class="row" style="margin-top:10px"><select data-bind="L:${i}.weight" data-num="1">${[3, 2, 1].map(w => `<option value="${w}" ${l.weight === w ? 'selected' : ''}>${WEIGHTS[w]} ×${w}</option>`).join('')}</select>
        <button class="btn ghost sm" data-a="lv-up" data-i="${i}">↑</button><button class="btn danger sm" data-a="lv-del" data-i="${i}">Delete</button></div></div>`).join('')}
      <button class="btn ghost sm" data-a="lv-add">+ Lever</button></div>
    <div class="card"><h2>⏰ Reminders</h2><p class="small muted">Downloads a calendar file with daily alarms. Open it on your phone and add it to your calendar.</p>
      <div class="row"><div class="grow"><label>Morning</label>${inp('R:morning', '', 'time')}</div><div class="grow"><label>Evening</label>${inp('R:evening', '', 'time')}</div></div>
      <label>Interrupts (comma-separated times)</label>${inp('R:interrupts', '11:00, 14:00, 16:30')}
      <button class="btn" data-a="ics">Download reminders (.ics)</button></div>
    <div class="card"><h2>💾 Data</h2><p class="small muted">Everything lives on this device only. Back it up now and then.</p>
      <div class="row"><button class="btn ghost" data-a="export">Export backup</button><button class="btn ghost" data-a="import">Import</button></div>
      <input type="file" id="imp" accept="application/json" hidden>
      <details style="margin-top:12px"><summary>Danger zone</summary><button class="btn danger" data-a="wipe">Erase all data</button></details></div>
    <p class="small dim" style="text-align:center">Framework from Dan Koe, "How to fix your entire life in 1 day".</p>`;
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

/* ---------- render ---------- */
function render() {
  $('#view').innerHTML = { today: vToday, progress: vProgress, compass: vCompass }[tab]();
  document.querySelectorAll('#tabs button').forEach(b => b.dataset.tab === tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
}
function openModal() { const m = $('#modal'); m.hidden = false; m.innerHTML = vReset(); m.scrollTop = 0; const f = m.querySelector('textarea,input'); if (f) f.focus(); }
function closeModal() { $('#modal').hidden = true; render(); }
function toast(t) { const el = $('#toast'); el.textContent = t; el.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (el.hidden = true), 2200); }

/* ---------- actions ---------- */
const A = {
  reset() { openModal(); },
  'reset-next'() { S.reset.step++; save(); openModal(); },
  'reset-back'() { S.reset.step--; save(); openModal(); },
  'reset-x'() { closeModal(); },
  'reset-done'() { S.reset.step = 0; S.onboarded = true; save(); closeModal(); tab = 'today'; render(); toast('The game is set. Win today.'); },
  'skip-onboard'() { S.onboarded = true; save(); render(); },
  'hide-install'() { localStorage.setItem('levers.hideInstall', '1'); render(); },
  async install() { if (installEvt) { installEvt.prompt(); installEvt = null; render(); } },
  prio(b) { day().priority = b.dataset.id; save(); render(); },
  lock() {
    const d = day(); if (!d.priority) return toast('Pick the one thing first');
    d.locked = true; save(); render(); toast('Locked in. Do the one thing first.');
  },
  unlock() { day().locked = false; save(); render(); },
  lever(b) { const d = day(), id = b.dataset.id; d.levers[id] = ((d.levers[id] || 0) + 1) % 3; save(); render(); if (won(dkey()) && d.levers[id]) toast('🔥 Day won'); },
  rule(b) { const d = day(), i = b.dataset.i; d.rules[i] = !d.rules[i]; save(); render(); },
  nextq() { altQ++; render(); },
  int(b) {
    const a = $('#int-ans').value.trim(); if (!a) return toast('Write an answer first');
    const n = new Date(); day().ints.unshift({ t: `${pad(n.getHours())}:${pad(n.getMinutes())}`, q: b.dataset.q, a }); altQ = 0; save(); render(); toast('Logged');
  },
  rate(b) { day().ev.rating = +b.dataset.v; save(); render(); },
  tmrw(b) { day().ev.tomorrow = b.dataset.id; save(); render(); },
  close() {
    const d = day(); if (!d.ev.rating) return toast('Rate the day first');
    d.closed = true; if (d.ev.tomorrow) { const t = day(addDays(dkey(), 1)); if (!t.locked) t.priority = d.ev.tomorrow; }
    save(); render(); toast(won(dkey()) ? '🔥 Day won. Rest.' : 'Closed. Tomorrow, the one thing first.');
  },
  reopen() { day().closed = false; save(); render(); },
  async share() {
    const k = dkey(), d = day(), p = lever(d.priority);
    const lines = [`Levers · ${k} · ${won(k) ? '✅ Day won' : '❌ Not won'} · ${score(k)}% · 🔥${streak()}`,
      p ? `One thing: ${p.icon} ${p.name}${d.m.intent ? ' — ' + d.m.intent : ''} → ${['not done', 'minimum', 'done'][d.levers[p.id] || 0]}` : '',
      S.levers.map(l => `${l.icon}${['·', '½', '✓'][d.levers[l.id] || 0]}`).join(' '),
      d.ev.avoided ? `Avoided: ${d.ev.avoided}` : '', d.ev.lesson ? `Lesson: ${d.ev.lesson}` : ''].filter(Boolean).join('\n');
    try { if (navigator.share) await navigator.share({ text: lines }); else { await navigator.clipboard.writeText(lines); toast('Copied — paste it to your partner'); } }
    catch (e) { if (e.name !== 'AbortError') { await navigator.clipboard?.writeText(lines).catch(() => {}); toast('Copied'); } }
  },
  ms(b) { const m = S.compass.month.milestones[b.dataset.i]; m.done = !m.done; save(); render(); },
  'ms-add'() { S.compass.month.milestones.push({ t: '', done: false }); save(); render(); },
  'ms-del'(b) { S.compass.month.milestones.splice(b.dataset.i, 1); save(); render(); },
  'rule-add'() { S.compass.rules.push(''); save(); render(); },
  'rule-del'(b) { S.compass.rules.splice(b.dataset.i, 1); Object.values(S.days).forEach(d => { d.rules = {}; }); save(); render(); },
  'lv-add'() { S.levers.push({ id: uid(), icon: '⭐', name: 'New lever', min: '', full: '', weight: 2 }); save(); render(); },
  'lv-del'(b) { if (confirm('Delete this lever? Past history for it stays hidden.')) { S.levers.splice(b.dataset.i, 1); save(); render(); } },
  'lv-up'(b) { const i = +b.dataset.i; if (i > 0) { [S.levers[i - 1], S.levers[i]] = [S.levers[i], S.levers[i - 1]]; save(); render(); } },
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
  add(R.morning, '🌅 Levers: lock in the one thing', 'Read your anti-vision and vision. Pick the one thing. Do it before messages.');
  String(R.interrupts).split(',').forEach((t, i) => add(t, '⚡ ' + INTERRUPTS[i % INTERRUPTS.length], 'Open Levers and answer in one line.'));
  add(R.evening, '🌙 Levers: close the day', 'Rate the day, name what you avoided, pick tomorrow\'s one thing.');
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
  if (e.target.dataset.num || e.target.type === 'date') render();
  if (e.target.id === 'imp' && e.target.files[0]) {
    e.target.files[0].text().then(t => { const s = JSON.parse(t); if (!s.v) throw 0; S = { ...fresh(), ...s }; save(); render(); toast('Backup restored'); })
      .catch(() => toast('That file isn\'t a Levers backup'));
  }
});
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; if (tab === 'today') render(); });
// Re-render when returning to the app (day may have rolled over), unless typing.
document.addEventListener('visibilitychange', () => { if (!document.hidden && !document.activeElement?.dataset?.bind && $('#modal').hidden) render(); });

if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
render();
