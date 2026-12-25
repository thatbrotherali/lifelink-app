import { describe, expect, it } from 'vitest';
import { decodeValue, encodeValue } from './codec';

const roundTrip = async (v: unknown) => decodeValue(JSON.parse(JSON.stringify(await encodeValue(v))));

describe('codec', () => {
  it('keeps plain data, dates and binary data', async () => {
    const value = {
      text: 'Zoë 👋', n: -1.5, yes: true, none: null, list: [1, { a: 'b' }],
      at: new Date('2026-01-02T03:04:05Z'), bytes: new Uint8Array([0, 255, 7]),
    };
    expect(await roundTrip(value)).toEqual(value);
  });
  it('keeps a blob with its type', async () => {
    const back = (await roundTrip(new Blob(['hello'], { type: 'text/plain' }))) as Blob;
    expect(back.type).toBe('text/plain');
    expect(await back.text()).toBe('hello');
  });
  it('keeps binary data larger than one chunk', async () => {
    const big = new Uint8Array(100_000).map((_, i) => i % 251);
    expect(await roundTrip(big)).toEqual(big);
  });
  it('keeps an object that happens to use the internal tag', async () => {
    const value = { $lifelink: 'date', v: 'not a date' };
    expect(await roundTrip(value)).toEqual(value);
  });
  it('refuses what JSON would silently lose', async () => {
    await expect(encodeValue({ f: () => 1 })).rejects.toThrow(TypeError);
    await expect(encodeValue(NaN)).rejects.toThrow(TypeError);
    await expect(encodeValue(new Map())).rejects.toThrow(TypeError);
    class Thing { x = 1; }
    await expect(encodeValue(new Thing())).rejects.toThrow(TypeError);
  });
});
