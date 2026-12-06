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
