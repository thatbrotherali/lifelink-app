import { afterEach, describe, expect, it, vi } from 'vitest';
import { licenceOf, open, plain, search, secondsOf, secure, words } from './libraries';

const asked: string[] = [];
const reply = (json: unknown) => vi.stubGlobal('fetch', vi.fn((u: URL) => { asked.push(decodeURIComponent(String(u)).replaceAll('+', ' ')); return Promise.resolve(new Response(JSON.stringify(json))); }));
afterEach(() => { vi.unstubAllGlobals(); asked.length = 0; });

describe('open libraries', () => {
  it('reads lengths', () => expect(['1:44:03', '14:48', '103 min', '5504.57', 'long'].map(secondsOf)).toEqual([6243, 888, 6180, 5505, undefined]));
  it('uses https only', () => expect([secure('http://a.example/x.mp3'), secure('javascript:alert(1)'), secure('')]).toEqual(['https://a.example/x.mp3', undefined, undefined]));
  it('takes the words of a description', () => expect(plain('<p>A <b>film</b>.</p><script>x()</script>')).toMatch(/^A film\./));
  it('takes signs out of what the member typed', () => expect(words('sherlock) OR collection:(x* AND')).toBe('sherlock or collection x and'));
  it('names licences', () => expect([licenceOf('http://creativecommons.org/licenses/by-sa/4.0/')?.name, licenceOf('http://creativecommons.org/licenses/publicdomain/')?.name, licenceOf('https://x.example')]).toEqual(['CC BY-SA 4.0', 'public', undefined]));
  it('looks for films only in kept collections, with a licence', async () => {
    reply({ response: { docs: [{ identifier: 'a', title: 'A', licenseurl: 'http://creativecommons.org/publicdomain/mark/1.0/' }, { title: 'no id' }] } });
    expect((await search('film', 'chaplin')).map((i) => i.id)).toEqual(['a']);
    expect(asked[0]).toContain('collection:(feature_films OR silent_films OR prelinger) AND licenseurl:*creativecommons*');
  });
  it('leaves out explicit podcasts, and Apple’s artwork', async () => {
    reply({ results: [{ collectionId: 1, collectionName: 'Clean', artworkUrl600: 'https://a.example/x.jpg' }, { collectionId: 2, collectionName: 'Not', collectionExplicitness: 'explicit' }] });
    const got = await search('podcast', 'news');
    expect(got.map((i) => i.title)).toEqual(['Clean']);
    expect(got[0]!.image).toBeUndefined();
  });
  it('plays chapters in order, at the small size', async () => {
    reply({ metadata: { identifier: 'b', title: 'Book' }, files: [{ name: 'b_10_64kb.mp3', format: '64Kbps MP3' }, { name: 'b_2_64kb.mp3', format: '64Kbps MP3' }, { name: 'b_2.mp3', format: 'VBR MP3' }] });
    expect((await open('archive', 'b', 'audiobook'))?.parts.map((p) => p.url.split('/').at(-1))).toEqual(['b_2_64kb.mp3', 'b_10_64kb.mp3']);
  });
});
