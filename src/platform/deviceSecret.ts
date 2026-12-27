import type { DeviceSecretService } from './types';

/**
 * WebAuthn with the PRF extension: the authenticator mixes `input` with a secret of its own that never leaves it, and
 * gives 32 bytes. "userVerification: required" means it first checks the person: fingerprint, face or device PIN.
 * No signature is checked here, because nothing depends on one: without the right 32 bytes, nothing can be decrypted.
 */
const TIMEOUT = 60_000;
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const supported = () => window.isSecureContext && typeof PublicKeyCredential !== 'undefined' && !!navigator.credentials;
const base64url = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');

function outputOf(credential: PublicKeyCredential | null): Uint8Array<ArrayBuffer> | undefined {
  const first = credential?.getClientExtensionResults().prf?.results?.first;
  if (!first) return undefined;
  const bytes = first instanceof ArrayBuffer ? new Uint8Array(first) : new Uint8Array(first.buffer, first.byteOffset, first.byteLength);
  return bytes.length === 32 ? new Uint8Array(bytes) : undefined;
}

export function createDeviceSecret(): DeviceSecretService {
  const service: DeviceSecretService = {
    async isAvailable() {
      if (!supported() || !(await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable().catch(() => false))) return false;
      const ask = (PublicKeyCredential as unknown as { getClientCapabilities?: () => Promise<Record<string, boolean>> }).getClientCapabilities;
      const known = await ask?.call(PublicKeyCredential).catch(() => undefined);
      // Browsers that say "no" are believed. Where they say nothing, setUp finds out.
      return known?.['extension:prf'] !== false;
    },
    async setUp(name, input) {
      if (!supported()) return 'unsupported';
      let made: PublicKeyCredential | null;
      try {
        made = (await navigator.credentials.create({
          publicKey: {
            challenge: random(32),
            rp: { name: 'LifeLink' },
            user: { id: random(16), name, displayName: name },
            pubKeyCredParams: [-7, -257].map((alg) => ({ type: 'public-key', alg })),
            authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
            attestation: 'none',
            timeout: TIMEOUT,
            extensions: { prf: { eval: { first: input } } },
          },
        })) as PublicKeyCredential | null;
      } catch {
        return 'cancelled';
      }
      if (!made) return 'cancelled';
      const id = new Uint8Array(made.rawId);
      const here = outputOf(made);
      if (here) return { id, output: here };
      if (!made.getClientExtensionResults().prf?.enabled) {
        await service.forget(id);
        return 'unsupported';
      }
      // Some authenticators only answer when asked a second time.
      const later = await service.ask(id, input);
      if (later) return { id, output: later };
      await service.forget(id);
      return 'cancelled';
    },
    async ask(id, input) {
      if (!supported()) return undefined;
      try {
        return outputOf((await navigator.credentials.get({
          publicKey: {
            challenge: random(32),
            allowCredentials: [{ type: 'public-key', id, transports: ['internal'] }],
            userVerification: 'required',
            timeout: TIMEOUT,
            extensions: { prf: { eval: { first: input } } },
          },
        })) as PublicKeyCredential | null);
      } catch {
        return undefined;
      }
    },
    async forget(id) {
      const signal = (globalThis.PublicKeyCredential as unknown as { signalUnknownCredential?: (o: { rpId: string; credentialId: string }) => Promise<void> } | undefined)?.signalUnknownCredential;
      await signal?.call(PublicKeyCredential, { rpId: location.hostname, credentialId: base64url(id) }).catch(() => undefined);
    },
  };
  return service;
}
