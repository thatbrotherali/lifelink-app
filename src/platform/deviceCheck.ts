import type { DeviceCheckKey, DeviceCheckService } from './types';

/**
 * WebAuthn with the device's own authenticator. There is no server: the answer is checked here against
 * the public key kept at set-up. That is enough to know that this device's unlock was used just now. It
 * is not proof to anyone else, because whoever controls the browser controls this check too.
 */
const ES256 = -7;
const RS256 = -257;
const TIMEOUT = 60_000;
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const supported = () => window.isSecureContext && typeof PublicKeyCredential !== 'undefined' && !!navigator.credentials;

const base64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

/** An ES256 answer comes as ASN.1: two numbers of varying length. WebCrypto wants 32 bytes of each. */
export function rawSignature(der: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(64);
  let at = 2;
  for (const end of [32, 64]) {
    if (der[at] !== 2) throw new Error('Not a signature');
    const length = der[at + 1]!;
    let bytes = der.subarray(at + 2, at + 2 + length);
    while (bytes.length > 32 && bytes[0] === 0) bytes = bytes.subarray(1);
    if (bytes.length > 32) throw new Error('Not a signature');
    out.set(bytes, end - bytes.length);
    at += 2 + length;
  }
  return out;
}

export interface Answer {
  clientDataJSON: ArrayBuffer;
  authenticatorData: ArrayBuffer;
  signature: ArrayBuffer;
}
/** Challenge, address, "the person was checked" and signature must all be right. */
export async function isGenuine(key: DeviceCheckKey, answer: Answer, challenge: Uint8Array, place: { origin: string; host: string }): Promise<boolean> {
  const client = JSON.parse(new TextDecoder().decode(answer.clientDataJSON)) as { type: string; challenge: string; origin: string };
  if (client.type !== 'webauthn.get' || client.challenge !== base64url(challenge) || client.origin !== place.origin) return false;
  const data = new Uint8Array(answer.authenticatorData);
  const site = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(place.host)));
  if (data.length < 37 || site.some((b, i) => data[i] !== b)) return false;
  const [PRESENT, CHECKED] = [1, 4];
  if ((data[32]! & PRESENT) === 0 || (data[32]! & CHECKED) === 0) return false;

  const signed = new Uint8Array(data.length + 32);
  signed.set(data);
  signed.set(new Uint8Array(await crypto.subtle.digest('SHA-256', answer.clientDataJSON)), data.length);
  const [kind, how, signature] = key.algorithm === ES256
    ? [{ name: 'ECDSA', namedCurve: 'P-256' }, { name: 'ECDSA', hash: 'SHA-256' }, rawSignature(new Uint8Array(answer.signature))] as const
    : [{ name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, { name: 'RSASSA-PKCS1-v1_5' }, new Uint8Array(answer.signature)] as const;
  const publicKey = await crypto.subtle.importKey('spki', key.publicKey, kind, false, ['verify']);
  return crypto.subtle.verify(how, publicKey, signature, signed);
}

export function createDeviceCheck(): DeviceCheckService {
  return {
    async isAvailable() {
      return supported() && (await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false));
    },
    async setUp(name) {
      if (!supported()) return undefined;
      try {
        const made = (await navigator.credentials.create({
          publicKey: {
            challenge: random(32),
            rp: { name: 'LifeLink' },
            user: { id: random(16), name, displayName: name },
            pubKeyCredParams: [ES256, RS256].map((alg) => ({ type: 'public-key', alg })),
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
            attestation: 'none',
            timeout: TIMEOUT,
          },
        })) as PublicKeyCredential | null;
        const response = made?.response as AuthenticatorAttestationResponse | undefined;
        const publicKey = response?.getPublicKey();
        if (!made || !response || !publicKey) return undefined;
        return { id: new Uint8Array(made.rawId), publicKey: new Uint8Array(publicKey), algorithm: response.getPublicKeyAlgorithm() };
      } catch {
        return undefined;
      }
    },
    async confirm(key, signal) {
      if (!supported()) return 'failed';
      const challenge = random(32);
      let got: PublicKeyCredential | null;
      try {
        got = (await navigator.credentials.get({
          signal,
          publicKey: {
            challenge,
            allowCredentials: [{ type: 'public-key', id: key.id, transports: ['internal'] }],
            userVerification: 'required',
            timeout: TIMEOUT,
          },
        })) as PublicKeyCredential | null;
      } catch {
        return 'cancelled';
      }
      if (!got) return 'cancelled';
      const good = await isGenuine(key, got.response as AuthenticatorAssertionResponse, challenge, { origin: location.origin, host: location.hostname }).catch(() => false);
      return good ? 'confirmed' : 'failed';
    },
    async forget(key) {
      const signal = (globalThis.PublicKeyCredential as unknown as { signalUnknownCredential?: (o: { rpId: string; credentialId: string }) => Promise<void> } | undefined)?.signalUnknownCredential;
      await signal?.call(PublicKeyCredential, { rpId: location.hostname, credentialId: base64url(key.id) }).catch(() => undefined);
    },
  };
}
