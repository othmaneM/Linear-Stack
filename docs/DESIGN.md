# Levers — design

A personal accountability app built on Dan Koe's *"How to fix your entire life in 1 day"*.
It does one job: **every day, the things that matter most get done before anything else.**

## The thread, as a system

The article treats life like a game. Each piece becomes part of the app:

| Game piece | Article term | In the app |
|---|---|---|
| What's at stake | **Anti-vision**: the life you refuse to live | Shown every morning in red and again at the bottom of Today. It's the reason not to skip. |
| How you win | **Vision**: the life you're building | Shown every morning in green |
| Who you are | **Identity** ("I am the type of person who…") | Compass, shown in the morning |
| The mission | **1-year goal** | Compass, with a progress header |
| The boss fight | **1-month project** with milestones and a deadline | Compass and Progress, with a days-left counter |
| The quests | **Daily levers** | The Today checklist: your six pillars |
| The rules | **Constraints** | A daily checklist of the rules you kept |

The daily rhythm follows the article's protocol:

1. **Morning lock-in.** Read the anti-vision and vision, pick **the one thing** (the lever that matters most today), write what a win looks like and what you'll be tempted to avoid.
2. **Interrupts.** Questions during the day that break autopilot ("What am I avoiding right now?"). Calendar alarms (.ics) put them on your phone at set times.
3. **Evening synthesis.** Rate the day, name what you avoided and where the old identity won, take one lesson, and choose tomorrow's one thing.
4. **Weekly review** (Progress tab). The app works out your **most neglected pillar** for you and asks what changes this week.

## How the app makes the important things come first

* **Your six pillars are the daily levers:** Side hustle 🚀, Money work 💰 (polish what pays), Career craft 🎯, Train 🏋️, Live healthy 🥗, Social 🤝.
* **Each lever has a minimum and a full version.** Tap once for the minimum, twice for the full version. A minimum still counts, so a bad day isn't a zero day.
* **Each lever has a weight:** Critical ×3, Grow ×2 or Maintain ×1. Money work and side hustle start as Critical. The day score is weighted by these, and **the one thing counts double**.
* **Winning the day** means the one thing is fully done **and** the day score is at least 60%. The streak counts days won, not boxes ticked.
* **Neglect detection.** The app tracks which pillar you've skipped most over the last 7 days and suggests it as tomorrow's one thing, so social and health can't quietly drop off.
* **Accountability:** share a one-line daily report (Web Share or clipboard) with a friend or partner, and keep a log of what you avoided so patterns become visible.

## Tech

* A static PWA: `index.html`, `app.js`, `styles.css`, a manifest and a service worker. No build step, no server, no account.
* Data stays on the device (`localStorage`). You can export and import a JSON backup from Compass → Data.
* Works offline once installed. Install it from Safari (Share → Add to Home Screen) or Chrome (⋮ → Install app).
* Reminders come from a generated `.ics` calendar file with daily alarms. This works on iOS and Android without a push server.
