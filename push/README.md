# Levers push server

Makes Inner Voice lines arrive while Levers is closed. It is a small Cloudflare Worker that fits the free plan.

## What it knows

It stores only the browser's push subscription and a list of times (the next 3 days of Inner Voice slots, at most 40).
At each time it sends an encrypted, content-free "tick". The phone's service worker then reads your Levers data on the phone, picks the line and shows it. Your habits, notes and messages never leave the phone.

## One-time setup (about 10 minutes)

You need Node 18+ and a free Cloudflare account.

```sh
cd push
npm i -g wrangler          # or use: npx wrangler ...
wrangler login

wrangler d1 create levers-push
# copy the database_id it prints into wrangler.toml
wrangler d1 execute levers-push --remote --file=schema.sql

node keys.mjs
# put VAPID_PUBLIC in wrangler.toml, then:
wrangler secret put VAPID_PRIVATE   # paste the VAPID_PRIVATE value

wrangler deploy
# prints https://levers-push.<your-subdomain>.workers.dev
```

Then, in Levers, go to Compass → Inner voice → Delivery. Paste the worker URL and tap **Turn on background notifications**.
To skip pasting it on each device, set `IV_PUSH_URL` at the top of the push section in `docs/voice.js`.

If you host the app somewhere other than `https://othmanem.github.io`, add that origin to `ALLOWED_ORIGINS`.

Deploying from CI instead of `wrangler login` needs two environment variables, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID`. Create the token from the "Edit Cloudflare Workers" template and add D1 Edit.

## Limits worth knowing

- **iPhone:** iOS 16.4 or later, and only for Levers opened from the home-screen icon. iOS shows no action buttons on notifications; tapping one opens the app with the line waiting.
- **Every push must show a notification.** Safari revokes push for sites that don't. If your plan changed after the last sync, so that nothing is due when a tick arrives, a silent "All quiet" note appears and clears itself after a few seconds. The app resyncs whenever your data changes, so this should be rare.
- If the app is open in Chrome, a tick becomes an in-app card instead of a notification.
- Rotating the VAPID keys invalidates every subscription. Turn background notifications on again afterwards.
- Free-plan usage: one cron run per minute and a handful of D1 reads. That is far below the limits.

## Local testing

`wrangler dev --test-scheduled` runs the worker locally. Requesting `/__scheduled` runs the cron once.
