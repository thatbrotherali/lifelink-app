import { expect, it } from 'vitest';
import { isGenuine, rawSignature } from './deviceCheck';

const place = { origin: 'https://app.example', host: 'app.example' };
const b64 = (b: Uint8Array) => Buffer.from(b).toString('base64url');
const buffer = (b: Uint8Array) => new Uint8Array(b).buffer;
/** ASN.1, as a phone sends it. */
function der(raw: Uint8Array): Uint8Array {
  const number = (n: Uint8Array) => {
    let i = 0;
    while (i < 31 && n[i] === 0) i++;
    const body = n[i]! > 127 ? [0, ...n.subarray(i)] : [...n.subarray(i)];
    return [2, body.length, ...body];
  };
  const inner = [...number(raw.subarray(0, 32)), ...number(raw.subarray(32))];
  return new Uint8Array([48, inner.length, ...inner]);
}
async function answer({ flags = 5, host = place.host, origin = place.origin, type = 'webauthn.get' } = {}) {
  const pair = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  const challenge = crypto.getRandomValues(new Uint8Array(32));
  const client = new TextEncoder().encode(JSON.stringify({ type, challenge: b64(challenge), origin }));
  const data = new Uint8Array(37);
  data.set(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(host))));
  data[32] = flags;
  const signed = new Uint8Array([...data, ...new Uint8Array(await crypto.subtle.digest('SHA-256', client))]);
  const raw = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, pair.privateKey, signed));
  const key = { id: new Uint8Array(1), publicKey: new Uint8Array(await crypto.subtle.exportKey('spki', pair.publicKey)), algorithm: -7 };
  return { key, challenge, raw, answer: { clientDataJSON: buffer(client), authenticatorData: buffer(data), signature: buffer(der(raw)) } };
}

it('accepts a real answer, many times over', async () => {
  for (let i = 0; i < 40; i++) { // Signature numbers vary in length.
    const a = await answer();
    expect(rawSignature(new Uint8Array(a.answer.signature))).toEqual(a.raw);
    expect(await isGenuine(a.key, a.answer, a.challenge, place)).toBe(true);
  }
});
it('refuses an answer without the person being checked, from elsewhere, for another question or by another key', async () => {
  for (const wrong of [{ flags: 1 }, { flags: 4 }, { host: 'other.example' }, { origin: 'https://other.example' }, { type: 'webauthn.create' }]) {
    const a = await answer(wrong);
    expect(await isGenuine(a.key, a.answer, a.challenge, place)).toBe(false);
  }
  const [a, b] = [await answer(), await answer()];
  expect(await isGenuine(a.key, a.answer, b.challenge, place)).toBe(false);
  expect(await isGenuine(b.key, a.answer, a.challenge, place)).toBe(false);
});
