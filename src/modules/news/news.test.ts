import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { useModuleInTests } from '@/test';
import news from './index';
import { isOld, readNews, REGIONS } from './stories';
import { addExamples, addPost, posts, problemWith, removePost, SIDES, takeTurns, type Entry, type Side } from './talk';

useModuleInTests(news);
const post = (key: string, side?: Side, replyTo?: string): Entry => ({ key, value: { story: 's', text: key, side, replyTo, at: '' } });

describe('news file', () => {
  const file = readNews(JSON.parse(readFileSync('public/news/latest.json', 'utf8')));
  it('ships with real headlines that can be opened and credited', () => {
    expect(file.stories.length).toBeGreaterThan(20);
    for (const s of file.stories) {
      expect(file.sources.map((x) => x.name)).toContain(s.source);
      for (const r of s.regions) expect(['world', ...REGIONS]).toContain(r);
    }
  });
  it('refuses a broken file and leaves out broken stories', () => {
    expect(() => readNews({})).toThrow();
    const good = file.stories[0]!;
    expect(readNews({ ...file, stories: [good, { ...good, url: 'javascript:alert(1)' }, { id: 'x' }] }).stories).toEqual([good]);
  });
  it('says when it is old', () => {
    const at = Date.parse(file.collectedAt);
    expect(isOld(file, at + 3_600_000)).toBe(false);
    expect(isOld(file, at + 40 * 3_600_000)).toBe(true);
  });
});

describe('talk and debate', () => {
  it('gives each side its turn', () => {
    const list = [post('f1', 'for'), post('f2', 'for'), post('f3', 'for'), post('a1', 'against'), post('u1', 'unsure'), post('r', 'against', 'f1')];
    expect(takeTurns(list).map((e) => e.key)).toEqual(['f1', 'a1', 'u1', 'f2', 'f3']);
    expect(takeTurns([])).toEqual([]);
  });
  it('asks a debater to say what they heard before answering', () => {
    expect(problemWith({ text: 'No', side: 'against', replyTo: 'x' })).toBe('heard');
    expect(problemWith({ text: 'No', side: 'against', replyTo: 'x', heard: 'You think yes' })).toBeUndefined();
    expect(problemWith({ text: 'Hello', replyTo: 'x' })).toBeUndefined();
    expect(problemWith({ text: '  ' })).toBe('empty');
    expect(problemWith({ text: 'x', source: 'javascript:alert(1)' })).toBe('source');
    expect(problemWith({ text: 'x', source: 'https://example.org/a' })).toBeUndefined();
  });
  it('removes the answers with the post', async () => {
    await addExamples((k) => k);
    await addPost({ story: 'practice', text: ' Mine ' });
    await removePost('example-1');
    const left = await posts.list();
    expect(left.map((e) => e.value.text)).toContain('Mine');
    expect(left.some((e) => e.key === 'example-1' || e.value.replyTo === 'example-1')).toBe(false);
    expect(SIDES).toHaveLength(3);
  });
});
