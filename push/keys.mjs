// Generates a VAPID key pair. Prints the public key (for wrangler.toml) and the private key (a secret).
const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const b64u = b => Buffer.from(b).toString('base64url');
const pub = b64u(new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)));
const priv = (await crypto.subtle.exportKey('jwk', k.privateKey)).d;
console.log(JSON.stringify({ VAPID_PUBLIC: pub, VAPID_PRIVATE: priv }, null, 2));
