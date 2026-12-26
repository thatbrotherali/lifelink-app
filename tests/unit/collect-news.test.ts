import { describe, expect, it } from 'vitest';
// @ts-expect-error A plain script without types.
import { combine, parseFeed, regionsOf } from '../../scripts/collect-news.mjs';

const source = { id: 'a', name: 'A', hosts: ['news.example'], max: 2, on: true, licence: 'x', terms: 'y' };
const item = (title: string, link: string, day: string) =>
  `<item><title>${title}</title><link>${link}</link><dc:creator><![CDATA[ Jo Bloggs ]]></dc:creator><pubDate>${day} Dec 2026 10:00:00 +0000</pubDate><category>Brazil</category><description>Body text</description></item>`;

describe('headline collector', () => {
  it('reads RSS, newest first, and leaves the article text behind', () => {
    const stories = parseFeed(`<rss><channel><title>Feed</title>${item('Old', 'https://news.example/old', '01')}${item('Tom &amp;amp; <![CDATA[<b>Ann</b>]]>', 'https://news.example/new/?utm=1#x', '03')}${item('Mid', 'https://news.example/mid', '02')}</channel></rss>`, source);
    expect(stories.map((s: { title: string }) => s.title)).toEqual(['Tom & Ann', 'Mid']);
    expect(stories[0]).toMatchObject({ url: 'https://news.example/new/', author: 'Jo Bloggs', regions: ['americas'], id: 'a-new' });
    expect(JSON.stringify(stories)).not.toContain('Body text');
  });
  it('reads Atom and shortens a long list of writers', () => {
    const [story] = parseFeed(`<feed><entry><title>Hello</title><link rel="self" href="https://evil.example/"/><link rel="alternate" type="text/html" href="https://news.example/hello-1"/><published>2026-12-20T00:00:00Z</published>${['Ann, Professor', 'Bo, Lecturer', 'Cy'].map((n) => `<author><name>${n}</name></author>`).join('')}</entry></feed>`, source);
    expect(story).toMatchObject({ title: 'Hello', url: 'https://news.example/hello-1', author: 'Ann and others' });
  });
  it('refuses links to anywhere but the source itself', () => {
    const bad = ['https://evil.example/x', 'javascript:alert(1)', 'http://news.example/x', 'https://news.example.evil.example/x', ''];
    expect(parseFeed(`<rss>${bad.map((l) => item('Bad', l, '01')).join('')}</rss>`, source)).toEqual([]);
  });
  it('names every region, and "world" when there is none', () => {
    expect(regionsOf('Brazil and Kenya')).toEqual(['africa', 'americas']);
    expect(regionsOf('A quiet day')).toEqual(['world']);
    expect(regionsOf('A quiet day', 'oceania')).toEqual(['oceania']);
  });
  it('drops repeats and lists each source once', () => {
    const s = { id: 'a-1', published: '2026-01-01' };
    const file = combine([[s], [s]], [source, source], 'now');
    expect(file.stories).toHaveLength(1);
    expect(file.sources).toHaveLength(1);
  });
});
