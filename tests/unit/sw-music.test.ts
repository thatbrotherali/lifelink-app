/** The service worker part that plays saved music: exact answers to requests for pieces of a file. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { runInNewContext } from 'node:vm';
import { describe, expect, it, vi } from 'vitest';

const SCOPE = 'https://app.example/lifelink/';
const SAVED = `${SCOPE}media/music/breathe.mp3`;
// Node's own classes: those of the pretend browser cannot slice a file from a cache.
const { Blob: NodeBlob } = await import('node:buffer');

function worker() {
  let onFetch!: (e: unknown) => void;
  const fetched = vi.fn(async () => new Response('from the network'));
  const caches = {
    match: async (url: string, { cacheName }: { cacheName: string }) =>
      cacheName === 'lifelink-music' && url === SAVED ? { headers: new Headers({ 'content-type': 'audio/mpeg' }), blob: async () => new NodeBlob(['0123456789']) } : undefined,
  };
  const self = { registration: { scope: SCOPE }, addEventListener: (_: string, l: typeof onFetch) => { onFetch = l; } };
  runInNewContext(readFileSync(resolve(__dirname, '../../public/sw-music.js'), 'utf8'), { self, caches, URL, Response, fetch: fetched });
  const ask = async (url: string, range?: string, method = 'GET') => {
    let answer: Promise<Response> | undefined;
    onFetch({ request: { url, method, headers: new Headers(range ? { range } : {}) }, respondWith: (r: Promise<Response>) => { answer = r; } });
    return answer;
  };
  return { ask, fetched };
}

describe('saved music without a connection', () => {
  it.each([
    [undefined, 200, null, '0123456789'],
    ['bytes=0-', 206, 'bytes 0-9/10', '0123456789'],
    ['bytes=0-1', 206, 'bytes 0-1/10', '01'],
    ['bytes=4-99', 206, 'bytes 4-9/10', '456789'],
    ['bytes=-3', 206, 'bytes 7-9/10', '789'],
    ['bytes=10-', 416, 'bytes */10', ''],
    ['bytes=5-2', 416, 'bytes */10', ''],
    ['bytes=0-1,4-5', 200, null, '0123456789'],
  ])('answers %s', async (range, status, contentRange, body) => {
    const r = (await worker().ask(SAVED, range))!;
    expect([r.status, r.headers.get('content-range'), await r.text()]).toEqual([status, contentRange, body]);
    if (status === 206) expect(r.headers.get('content-length')).toBe(String(body.length));
  });

  it('leaves tracks that were not saved to the network, and everything else alone', async () => {
    const { ask, fetched } = worker();
    expect(await (await ask(`${SCOPE}media/music/rejoice.mp3`))!.text()).toBe('from the network');
    expect(fetched).toHaveBeenCalledOnce();
    expect(await ask(`${SCOPE}index.html`)).toBeUndefined();
    expect(await ask(`${SCOPE}media/music/tracks.json`)).toBeUndefined();
    expect(await ask(SAVED, undefined, 'HEAD')).toBeUndefined();
  });
});
