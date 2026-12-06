# Levers: design

A personal accountability app built on Dan Koe's *"How to fix your entire life in 1 day"* and personalized around one philosophy:

> **Cumulative progress, personal alignment, sustainable discipline.** Not maximizing daily output.

Long-term goals, in priority order (editable): 💸 financial freedom · 🌍 location independence · 💪 physical fitness · 📚 intellectual development · 🌱 emotional maturity · ☀️ enjoying life now.

## The thread's framework (kept)

| Thread | In the app |
|---|---|
| Anti-vision (the stakes) and vision (how you win) | Compass. Also under "Direction & rules" on Today. |
| Identity | Shown under the greeting every day |
| 1-year goal (the mission) | Compass |
| 1-month project (the boss fight) | The **current project**. Only one at a time. |
| Daily levers (the quests) | The **daily check-in** |
| Constraints (the rules) | "Direction & rules" on Today |
| Interrupting autopilot | "Autopilot check" on Today (optional calendar nudges) |
| The guided reset day | "Set your direction" wizard |

## Daily (under 2 minutes)

1. **Energy:** Rest / Low / Normal / High. Each check-in item is *expected* from a given energy level:
   - **Low** expects 3: built my future (30 min), did it anyway, moved my body
   - **Normal** expects 6: adds produced > consumed, moved the project, time outside
   - **High** expects all 8: adds a good moment, gift to tomorrow

   Hitting the expectation makes the day **count**, and a Low day counts fully. Rest days are planned recovery and never count against you. Items above today's level show as optional "bonus" tiles.
2. **Tap the tiles that are true.** Each tile serves one goal.
3. **Output:** what will I produce today? Plus one-tap counters for +30 min of focus, +1 deliverable shipped, and +1 hard thing done.
4. **Evening (optional, brief):**
   - one rotating question covering intellectual procrastination, execution, perfectionism, emotional avoidance, values, gratitude and presence
   - patterns noticed today
   - tomorrow's first output, which carries over to tomorrow's "What will I produce today?"

## Never punitive

- **No streaks to break.** Consistency is a *rolling 7-day* count of days that counted, and rest days are excluded.
- **Lifetime counters only grow:** focused hours, deliverables, active days, hard things done, projects completed. Each has a quiet milestone bar.
- **The foundation wall:** every active day lays a brick, permanently. Green = counted, grey = showed up, blue = rest, gold = shipped something.
- **Anti-patterns are noticed, not scored:** overthinking, novelty chasing, excessive research, perfectionism, overplanning, all-or-nothing. They feed the weekly review and nothing else.

## Weekly review (Progress tab, generated automatically)

- What you actually accomplished: hours, deliverables (by name), hard things, checks
- Consistency
- Most common obstacles (top patterns)
- Alignment: days each goal got attention, with a flag if a top-3 priority is drifting
- **One recommended adjustment**, chosen by rules in this order: expectations too high → your top pattern's antidote → nothing shipped → a drifting priority → keep going
- Your own notes

## Idea parking lot (Ideas tab)

Capture ideas without starting them. You can only promote an idea to *the* project when there is no active project, so "Mark project complete" comes first. Ideas older than 7 days ask "still exciting?". Letting go of an idea is counted as focus.

## Design rules

- Calm, dark, mature look. Rewards are visual and quiet: the ring fills and glows, tiles pop, bricks drop in, milestones get a single line. No confetti, guilt or fluff. Animations respect reduced-motion settings.
- Two calendar nudges a day by default (morning and evening). Autopilot nudges are opt-in.
- Everything is customizable: goals and their order, check-in items with their goal and energy level, patterns, rules.

## Tech

A static PWA (`index.html`, `app.js`, `styles.css`, manifest, service worker) with no build step and no server. Data lives on the device in `localStorage`. v1 data migrates automatically. Use Compass → Data to export or import a JSON backup.

## Inner Voice (v4)
Short nudges in the voice of a drier, more disciplined you. Files: `voice-lib.js` (134 tagged lines), `voice.js` (engine), hooks in `app.js`, notification handlers in `sw.js`. State lives in `S.iv` (settings `cfg`, daily `plan`, delivery `log`, `session`).
- **Context** from real data: rest_day, low_energy, done, missed_days (2+ empty days), not_logged (focus/shipped logged but tile unticked, or late with nothing logged on a usually-active streak), in_progress, not_started.
- **Safety**: rest/low days use only permission, truism, pattern_interrupt (primary and secondary), intensity ≤1. Missed days: restart patterns only, roast capped at 1. Done: no pressure (no double bind / embedded command), one acknowledgment at most. Roast setting 0–3 caps intensity everywhere.
- **Selection**: personality share × bandit weight per personality and per pattern ((wins+1)/(n+2), floor 0.4, cap 2) × 1.8 boost when the pattern fits the state. No same primary pattern twice in a row, max twice a day per pattern, no repeat within 14 days. Variables only render from real values, else the fallback line, else the line is skipped. Open loops only fire when their insight exists.
- **Delivery**: up to 4 per day, a seeded random minute inside equal windows of the waking day, slid out of quiet hours. Delivered as a card on Today; as a system notification (with Start 10 min / Already did it) when the page is backgrounded and permission is granted. Missed slots are skipped, not stacked. Calendar fallback: 14 days of data-free lines as .ics alerts, deep-linking back via `?ivm=`.
- **Measurement**: positive = Start / Already did it / Log it (or ticking a tile) within 60 minutes; Not this one and dismissals count against. Stats under Compass → Inner voice.

## Background push (v5)
- The `push/` folder holds a Cloudflare Worker with D1 and a per-minute cron. The app sends it its push subscription plus the next 3 days of slot times (`ivUpcoming`, at most 40). It never sends content.
- At a slot, the worker sends an encrypted `{"t":"tick"}` (RFC 8291 encryption and VAPID authentication, done with WebCrypto, no dependencies).
- `sw.js` imports `core.js`, `voice-lib.js` and `voice.js`. It reads the state the app mirrors to IndexedDB (`save()` → `mirrorSoon`) and runs the same engine (`ivOnPush`). It shows the line, then records it in an outbox.
- The app merges the outbox on open (`ivMergeOutbox`), so the notification, the card and the log all match.
- Any data change resyncs the schedule (debounced). The worker also resyncs after every push.
- If an open, visible Chrome tab exists, a push becomes an in-app tick. Safari always shows something; when nothing is due, that is a silent "All quiet" note that closes itself.
- The calendar `.ics` export stays as a no-server fallback.
