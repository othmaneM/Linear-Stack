/* Levers push server: a timer, nothing more.
   It stores a browser push subscription plus the moments a line may be due, and at each moment sends an
   encrypted, content-free "tick" (RFC 8291 + VAPID RFC 8292). The phone's service worker decides what, if anything, to say.
   It never receives habits, reflections or any app data. */

const MAX_TIMES = 40, HORIZON = 5 * 864e5, MAX_ROWS = 500, BATCH = 20, STALE = 15 * 6e4, IDLE_DAYS = 30, PUSH_HOSTS = /(^|\.)(fcm\.googleapis\.com|android\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;

export default {
  async fetch(req, env) {
    const cors = corsHeaders(req, env);
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(req.url), json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });
    try {
      if (req.method === 'GET' && url.pathname === '/vapid') return json({ key: env.VAPID_PUBLIC });
      if (req.method === 'GET' && url.pathname === '/') return json({ ok: true, service: 'levers-push' });
      if (req.method !== 'POST') return json({ error: 'not found' }, 404);
      if (!cors['access-control-allow-origin']) return json({ error: 'origin not allowed' }, 403);
      const body = await req.json().catch(() => null); if (!body) return json({ error: 'bad json' }, 400);
      if (url.pathname === '/schedule') {
        const sub = body.subscription || {}, keys = sub.keys || {};
        if (!validEndpoint(sub.endpoint, env) || !b64ok(keys.p256dh, 87) || !b64ok(keys.auth, 22)) return json({ error: 'bad subscription' }, 400);
        const now = Date.now();
        const times = [...new Set((Array.isArray(body.times) ? body.times : []).map(Number).filter(t => Number.isFinite(t) && t > now - 6e4 && t < now + HORIZON))].sort((a, b) => a - b).slice(0, MAX_TIMES);
        if (!await validKey(keys.p256dh)) return json({ error: 'bad subscription' }, 400);
        const id = await sha(sub.endpoint);
        const known = await env.DB.prepare('SELECT 1 FROM subs WHERE id = ?1').bind(id).first();
        if (!known && (await env.DB.prepare('SELECT COUNT(*) AS n FROM subs').first()).n >= MAX_ROWS) return json({ error: 'full' }, 503); // a personal server: a cap keeps junk sign-ups from growing D1
        await env.DB.prepare(`INSERT INTO subs (id, endpoint, p256dh, auth, times, next, updated) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)
          ON CONFLICT(id) DO UPDATE SET p256dh = ?3, auth = ?4, times = ?5, next = ?6, updated = ?7, fails = 0`)
          .bind(id, sub.endpoint, keys.p256dh, keys.auth, JSON.stringify(times), times[0] ?? null, now).run();
        return json({ ok: true, count: times.length, next: times[0] ?? null });
      }
      if (url.pathname === '/unsubscribe') {
        if (!validEndpoint(body.endpoint, env)) return json({ error: 'bad endpoint' }, 400);
        await env.DB.prepare('DELETE FROM subs WHERE id = ?1').bind(await sha(body.endpoint)).run();
        return json({ ok: true });
      }
      return json({ error: 'not found' }, 404);
    } catch (err) { return json({ error: 'server error' }, 500); }
  },

  // Runs every minute: one tick per subscription that has something due, then drop what's due.
  async scheduled(event, env, ctx) { ctx.waitUntil(tick(env, Date.now())); },
};

export async function tick(env, now) {
  // Only what is due now (never early: the phone checks the same moment and a tick before it finds nothing), a batch at a time.
  const { results = [] } = await env.DB.prepare('SELECT * FROM subs WHERE next IS NOT NULL AND next <= ?1 ORDER BY next LIMIT ?2').bind(now, BATCH).all();
  const report = [];
  for (const s of results) {
    const times = JSON.parse(s.times || '[]'), due = times.filter(t => t <= now), later = times.filter(t => t > now);
    const missed = !due.length || now - due[due.length - 1] > STALE; // all due times stale (the server was down): skip rather than knock late
    let status = 0;
    if (!missed) { try { status = await sendTick(s, env); } catch (err) { status = -1; } }
    const transient = status === -1 || status === 429 || status >= 500;
    let next = later;
    if (transient) next = [...due.filter(t => now - t < STALE).slice(-1), ...later]; // retry next minute while still fresh
    if (status === 404 || status === 410 || (!transient && status >= 400 && (s.fails || 0) >= 9)) { // gone, or rejected 10 times in a row (e.g. keys rotated)
      await env.DB.prepare('DELETE FROM subs WHERE id = ?1').bind(s.id).run();
    } else {
      const fails = status >= 400 && !transient ? (s.fails || 0) + 1 : status && status < 300 ? 0 : (s.fails || 0);
      // Conditional on `updated`: if the phone resent its schedule meanwhile, that newer list wins.
      await env.DB.prepare('UPDATE subs SET times = ?2, next = ?3, fails = ?4 WHERE id = ?1 AND updated = ?5')
        .bind(s.id, JSON.stringify(next), next[0] ?? null, fails, s.updated).run();
    }
    report.push({ id: s.id.slice(0, 8), status, missed });
  }
  // Subscriptions nobody has refreshed in a month (the app syncs at least twice a day while used): forget them.
  await env.DB.prepare('DELETE FROM subs WHERE updated < ?1').bind(now - IDLE_DAYS * 864e5).run();
  return report;
}

/* ---------- Web Push ---------- */
export async function sendTick(sub, env) {
  const payload = new TextEncoder().encode(JSON.stringify({ t: 'tick' }));
  const body = await encrypt(payload, sub.p256dh, sub.auth);
  const aud = new URL(sub.endpoint).origin;
  const jwt = await vapidJWT(aud, env.VAPID_SUBJECT || 'https://github.com/othmaneM/Linear-Stack', env.VAPID_PRIVATE, env.VAPID_PUBLIC);
  const res = await fetch(sub.endpoint, {
    method: 'POST',
    headers: { Authorization: `vapid t=${jwt}, k=${env.VAPID_PUBLIC}`, TTL: '900', Urgency: 'high', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream' },
    body, signal: AbortSignal.timeout(10e3),
  });
  return res.status;
}

// VAPID (RFC 8292): an ES256 JWT signed with the server's private key.
export async function vapidJWT(aud, subject, privB64u, pubB64u) {
  const pub = unb64u(pubB64u), d = privB64u;
  const key = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', d, x: b64u(pub.slice(1, 33)), y: b64u(pub.slice(33, 65)), ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const enc = o => b64u(new TextEncoder().encode(JSON.stringify(o)));
  const unsigned = `${enc({ typ: 'JWT', alg: 'ES256' })}.${enc({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: subject })}`;
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, new TextEncoder().encode(unsigned));
  return `${unsigned}.${b64u(sig)}`;
}

// Message encryption (RFC 8291, aes128gcm content coding RFC 8188), single record.
export async function encrypt(plaintext, p256dhB64u, authB64u, salt = crypto.getRandomValues(new Uint8Array(16)), local = null) {
  const uaPub = unb64u(p256dhB64u), authSecret = unb64u(authB64u);
  const as = local || await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const asPub = new Uint8Array(await crypto.subtle.exportKey('raw', as.publicKey));
  const uaKey = await crypto.subtle.importKey('raw', uaPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const ecdh = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: uaKey }, as.privateKey, 256));
  const keyInfo = concat(new TextEncoder().encode('WebPush: info\0'), uaPub, asPub);
  const ikm = await hkdf(authSecret, ecdh, keyInfo, 32);
  const cek = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: aes128gcm\0'), 16);
  const nonce = await hkdf(salt, ikm, new TextEncoder().encode('Content-Encoding: nonce\0'), 12);
  const aes = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']);
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, aes, concat(plaintext, new Uint8Array([2])))); // 0x02 = last record
  const header = new Uint8Array(16 + 4 + 1 + asPub.length);
  header.set(salt, 0); new DataView(header.buffer).setUint32(16, 4096); header[20] = asPub.length; header.set(asPub, 21);
  return concat(header, ct);
}
async function hkdf(salt, ikm, info, len) {
  const k = await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, k, len * 8));
}

/* ---------- helpers ---------- */
function corsHeaders(req, env) {
  const origin = req.headers.get('origin') || '', allowed = (env.ALLOWED_ORIGINS || 'https://othmanem.github.io').split(',').map(s => s.trim());
  const h = { 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type', 'access-control-max-age': '86400', vary: 'origin' };
  if (allowed.includes(origin)) h['access-control-allow-origin'] = origin;
  return h;
}
// Only real browser push services (no turning the server into a proxy). DEV_PUSH_ORIGIN is for local tests only.
function validEndpoint(e, env = {}) {
  try { if (env.DEV_PUSH_ORIGIN && typeof e === 'string' && e.startsWith(env.DEV_PUSH_ORIGIN + '/')) return true;
    const u = new URL(e); return u.protocol === 'https:' && PUSH_HOSTS.test(u.hostname) && e.length < 1024; } catch { return false; }
}
const b64ok = (s, len) => typeof s === 'string' && /^[A-Za-z0-9_-]+={0,2}$/.test(s) && s.replace(/=+$/, '').length === len;
// The browser's key must be a real P-256 point, or encryption would fail at every tick.
async function validKey(p256dh) { try { await crypto.subtle.importKey('raw', unb64u(p256dh), { name: 'ECDH', namedCurve: 'P-256' }, false, []); return true; } catch { return false; } }
const concat = (...a) => { const out = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let o = 0; for (const x of a) { out.set(x, o); o += x.length; } return out; };
export const b64u = buf => { let s = ''; for (const b of new Uint8Array(buf)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
export const unb64u = str => { const s = str.replace(/-/g, '+').replace(/_/g, '/').replace(/=+$/, ''), b = atob(s + '==='.slice((s.length + 3) % 4)); return Uint8Array.from(b, c => c.charCodeAt(0)); };
async function sha(s) { return b64u(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))); }
