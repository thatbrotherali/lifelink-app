import { createDecipheriv, createHash } from 'node:crypto';
import { expect, it } from 'vitest';
import { decryptFile, encryptFile } from './attachment';

const plain = new TextEncoder().encode('Zanzibar '.repeat(9000)).buffer as ArrayBuffer;
const bytes = (b: ArrayBuffer) => Buffer.from(b);

it('comes back the same, and is unreadable in between', async () => {
  const { data, info } = await encryptFile(plain);
  expect(bytes(data).includes('Zanzibar')).toBe(false);
  expect(bytes(await decryptFile(data, info)).equals(bytes(plain))).toBe(true);
});

it('follows the Matrix format, checked with a separate implementation', async () => {
  const { data, info } = await encryptFile(plain);
  const iv = Buffer.from(info.iv, 'base64');
  expect(iv).toHaveLength(16);
  expect([...iv.subarray(8)]).toEqual(Array(8).fill(0));
  expect(info.iv + info.key.k + info.hashes.sha256).not.toContain('=');
  expect(info.key.k).toMatch(/^[\w-]{43}$/);
  const other = createDecipheriv('aes-256-ctr', Buffer.from(info.key.k, 'base64url'), iv);
  expect(Buffer.concat([other.update(bytes(data)), other.final()]).equals(bytes(plain))).toBe(true);
  expect(createHash('sha256').update(bytes(data)).digest('base64').replace(/=+$/, '')).toBe(info.hashes.sha256);
});

it('uses a new key and start value every time', async () => {
  const [a, b] = [await encryptFile(plain), await encryptFile(plain)];
  expect(a.info.key.k).not.toBe(b.info.key.k);
  expect(a.info.iv).not.toBe(b.info.iv);
});

it('refuses a file that was changed on the way', async () => {
  const { data, info } = await encryptFile(plain);
  new Uint8Array(data)[5]! ^= 1;
  await expect(decryptFile(data, info)).rejects.toMatchObject({ code: 'file-damaged' });
  await expect(decryptFile(data, { ...info, v: 'v1' as 'v2' })).rejects.toMatchObject({ code: 'file-damaged' });
});
