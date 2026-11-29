// Round-trip test: encrypt with our code, decrypt as the browser would (RFC 8291), verify VAPID JWT.
import test from 'node:test';
import assert from 'node:assert/strict';
import { encryptPayload, vapidAuth, b64uEncode, b64uDecode } from '../src/webpush.js';

const enc = new TextEncoder();
async function hmac(k, d) { const key = await crypto.subtle.importKey('raw', k, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', key, d)); }
const cat = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };

test('aes128gcm payload decrypts on the receiving side', async () => {
  const ua = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']);
  const uaPub = new Uint8Array(await crypto.subtle.exportKey('raw', ua.publicKey));
  const auth = crypto.getRandomValues(new Uint8Array(16));
  const sub = { endpoint: 'https://push.example/x', keys: { p256dh: b64uEncode(uaPub), auth: b64uEncode(auth) } };
  const msg = JSON.stringify({ title: 'thank you', body: 'ES gracias · IT grazie' });
  const body = await encryptPayload(sub, msg);

  const salt = body.slice(0, 16);
  const rs = new DataView(body.buffer, body.byteOffset + 16, 4).getUint32(0);
  const idlen = body[20];
  const asPub = body.slice(21, 21 + idlen);
  const ct = body.slice(21 + idlen);
  assert.equal(rs, 4096); assert.equal(idlen, 65);
  const asKey = await crypto.subtle.importKey('raw', asPub, { name: 'ECDH', namedCurve: 'P-256' }, false, []);
  const secret = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: asKey }, ua.privateKey, 256));
  const ikm = await hmac(await hmac(auth, secret), cat(enc.encode('WebPush: info\0'), uaPub, asPub, new Uint8Array([1])));
  const prk = await hmac(salt, ikm);
  const cek = (await hmac(prk, cat(enc.encode('Content-Encoding: aes128gcm\0'), new Uint8Array([1])))).slice(0, 16);
  const nonce = (await hmac(prk, cat(enc.encode('Content-Encoding: nonce\0'), new Uint8Array([1])))).slice(0, 12);
  const k = await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['decrypt']);
  const pt = new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: nonce }, k, ct));
  assert.equal(pt[pt.length - 1], 2);
  assert.equal(new TextDecoder().decode(pt.slice(0, -1)), msg);
});

test('VAPID JWT is a valid ES256 signature', async () => {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const pub = b64uEncode(new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey)));
  const d = (await crypto.subtle.exportKey('jwk', kp.privateKey)).d;
  const h = await vapidAuth('https://web.push.apple.com/abc', { publicKey: pub, privateKey: d, subject: 'mailto:test@example.com' });
  const m = h.match(/^vapid t=([^,]+), k=(.+)$/);
  assert.ok(m); assert.equal(m[2], pub);
  const [hd, cl, sig] = m[1].split('.');
  const claims = JSON.parse(new TextDecoder().decode(b64uDecode(cl)));
  assert.equal(claims.aud, 'https://web.push.apple.com');
  assert.equal(claims.sub, 'mailto:test@example.com');
  const ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, kp.publicKey, b64uDecode(sig), enc.encode(hd + '.' + cl));
  assert.ok(ok);
});
