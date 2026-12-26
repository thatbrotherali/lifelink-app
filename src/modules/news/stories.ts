/** Headlines come from LifeLink's own address, so no news organisation learns who is reading. */
import { useEffect, useState } from 'react';
import { getStore } from '@/core';

export const REGIONS = ['africa', 'americas', 'asia', 'europe', 'middleeast', 'oceania'] as const;
export interface Story { id: string; title: string; url: string; source: string; author: string; published: string; regions: string[] }
export interface News { collectedAt: string; sources: { name: string; licence: string; terms: string }[]; stories: Story[] }

/** A made-up story, so that nobody is shown inventing opinions about real events. */
export const PRACTICE = 'practice';
export const kept = getStore<Story>('news', 'kept');
/** The last headlines this device collected, for when there is no connection. */
const last = getStore<News>('news', 'last');

export function readNews(data: unknown): News {
  const d = data as News;
  if (typeof d?.collectedAt !== 'string' || !Array.isArray(d.stories) || !Array.isArray(d.sources)) throw new Error('Not a news file');
  const text = (x: unknown): x is string => typeof x === 'string' && x !== '';
  return { ...d, stories: d.stories.filter((s) => text(s.id) && text(s.title) && text(s.source) && Array.isArray(s.regions) && /^https:/.test(s.url)) };
}
let loaded: Promise<News> | undefined;
export function loadNews(again = false): Promise<News> {
  if (again || !loaded) {
    loaded = fetch(`${import.meta.env.BASE_URL}news/latest.json`, { cache: 'no-cache' }).then(async (r) => {
      if (!r.ok) throw new Error(`News answered ${r.status}`);
      const news = readNews(await r.json());
      await last.put('news', news).catch(() => undefined);
      return news;
    }).catch(async (error: unknown) => {
      const news = await last.get('news').catch(() => undefined);
      if (!news) throw error;
      return news;
    });
    loaded.catch(() => { loaded = undefined; });
  }
  return loaded;
}
export type NewsState = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; news: News };
export function useNews(): NewsState & { retry: () => void } {
  const [state, setState] = useState<NewsState>({ status: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let current = true;
    loadNews(attempt > 0).then((news) => current && setState({ status: 'ready', news }), () => current && setState({ status: 'failed' }));
    return () => { current = false; };
  }, [attempt]);
  return { ...state, retry: () => { setState({ status: 'loading' }); setAttempt(attempt + 1); } };
}
/** Older than this, the page says so. */
export const isOld = (news: News, now = Date.now()) => now - Date.parse(news.collectedAt) > 36 * 3_600_000;
