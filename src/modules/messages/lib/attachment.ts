/**
 * Encrypts files the way every Matrix app does (Client-Server API, "Sending encrypted attachments"):
 * AES-256-CTR with a new key per file, and a SHA-256 of the encrypted bytes. The key and hash travel
 * inside the encrypted message; the server only stores the encrypted bytes.
 */
import { MessagingError } from './errors';

export interface FileKey {
  v: 'v2';
  key: { alg: 'A256CTR'; ext: true; k: string; key_ops: string[]; kty: 'oct' };
  iv: string;
  hashes: { sha256: string };
}

function encode(bytes: Uint8Array): string {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s).replace(/=+$/, '');
}
function decode(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0));
}
const urlSafe = (s: string) => s.replaceAll('+', '-').replaceAll('/', '_');
const sha256 = async (data: BufferSource) => encode(new Uint8Array(await crypto.subtle.digest('SHA-256', data)));

export async function encryptFile(plain: ArrayBuffer): Promise<{ data: ArrayBuffer; info: FileKey }> {
  // Eight random bytes, then a counter from zero that therefore cannot wrap round.
  const iv = new Uint8Array(16);
  crypto.getRandomValues(iv.subarray(0, 8));
  const secret = crypto.getRandomValues(new Uint8Array(32));
  const key = await crypto.subtle.importKey('raw', secret, 'AES-CTR', false, ['encrypt']);
  const data = await crypto.subtle.encrypt({ name: 'AES-CTR', counter: iv, length: 64 }, key, plain);
  return {
    data,
    info: {
      v: 'v2',
      key: { alg: 'A256CTR', ext: true, k: urlSafe(encode(secret)), key_ops: ['encrypt', 'decrypt'], kty: 'oct' },
      iv: encode(iv),
      hashes: { sha256: await sha256(data) },
    },
  };
}

/** Throws "file-damaged" if the bytes are not exactly what the sender encrypted. */
export async function decryptFile(data: ArrayBuffer, info: FileKey): Promise<ArrayBuffer> {
  try {
    if (info.v !== 'v2' || info.key.alg !== 'A256CTR') throw new Error('unknown file encryption');
    if ((await sha256(data)) !== info.hashes.sha256.replace(/=+$/, '')) throw new Error('hash does not match');
    const key = await crypto.subtle.importKey('raw', decode(info.key.k), 'AES-CTR', false, ['decrypt']);
    return await crypto.subtle.decrypt({ name: 'AES-CTR', counter: decode(info.iv), length: 64 }, key, data);
  } catch (error) {
    throw new MessagingError('file-damaged', String(error));
  }
}
