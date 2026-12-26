import type { Tool } from '@/core';
import { loadNews, REGIONS } from './stories';

export const tools: Tool[] = [
  {
    name: 'news_headlines',
    description: 'The latest headlines in LifeLink, with source and time. Only headlines: the stories themselves are on the sources’ websites, so do not say more than the headline does.',
    input: { type: 'object', properties: { region: { type: 'string', enum: [...REGIONS] }, about: { type: 'string', description: 'A word the headline must contain' } } },
    async run({ region, about }) {
      const news = await loadNews();
      const word = String(about ?? '').trim().toLowerCase();
      const list = news.stories.filter((s) => (!region || s.regions.includes(String(region))) && (!word || s.title.toLowerCase().includes(word))).slice(0, 10);
      return {
        text: list.length ? [`Collected ${news.collectedAt}.`, ...list.map((s) => `- ${s.title} (${s.source}, ${s.published})`)].join('\n') : 'No headline matches.',
        links: list.map((s) => ({ title: s.title, detail: s.source, to: `/news/story/${s.id}` })),
      };
    },
  },
];
