import { allFindables, answerFor, settings, TEXT_SIZES, type Settings, type Tool } from '@/core';

export const tools: Tool[] = [
  {
    name: 'find_in_lifelink',
    description: 'Searches everything in LifeLink: lessons, courses, games, music, radio, films, news headlines, calming exercises, government help, community, market and settings. Returns titles and page addresses for open_page. Use two or three plain English words.',
    input: { type: 'object', properties: { words: { type: 'string', description: 'What to look for, in English' } }, required: ['words'] },
    async run({ words }) {
      const { calls, rows } = answerFor(await allFindables(), String(words ?? ''), 10);
      const found = [...calls, ...rows];
      return found.length
        ? { text: found.map((f) => `- ${f.title}${f.detail ? ` (${f.detail})` : ''}${f.call ? `, phone ${f.call}${f.callFor ? ` (${f.callFor})` : ''}` : ''}: ${f.to}`).join('\n'), links: rows }
        : { text: 'Nothing in LifeLink matches these words. Try other words once, then say so.' };
    },
  },
  {
    name: 'open_page',
    description: 'Opens a page of LifeLink for the member. Use an address returned by find_in_lifelink, or one of: / (Home), /messages, /community, /services (get help), /services/events (steps after losing a home, a new baby, losing work, a death, illness, or feeling unsafe), /works (local works), /record (my record, private), /record/cv, /news, /create, /create/radio, /create/watch, /learn, /learn/start (find your level), /wellbeing, /wellbeing/breathing, /market, /market/credits, /me/settings, /safety (SOS).',
    input: { type: 'object', properties: { address: { type: 'string' } }, required: ['address'] },
    async run({ address }) {
      const to = String(address ?? '').replace(/^#/, '');
      if (!/^\/(?!\/)[\w\-/%.:]*(\?[\w\-=&%]*)?$/.test(to)) return { text: 'That is not an address in LifeLink.' };
      return { text: `Opened ${to}.`, open: to };
    },
  },
  {
    name: 'change_display',
    description: 'Changes how LifeLink looks: text size in percent, light or dark colours, or Home as a few big buttons. Only what the member asked for.',
    input: { type: 'object', properties: { text_size: { type: 'string', enum: TEXT_SIZES.map(String) }, theme: { type: 'string', enum: ['system', 'light', 'dark'] }, home: { type: 'string', enum: ['circle', 'simple'], description: 'simple: big buttons' } } },
    async run(args) {
      const patch: Partial<Settings> = {};
      const size = TEXT_SIZES.find((x) => String(x) === String(args.text_size));
      if (size) patch.textSize = size;
      if (args.theme === 'light' || args.theme === 'dark' || args.theme === 'system') patch.theme = args.theme;
      if (args.home === 'circle' || args.home === 'simple') patch.home = args.home;
      if (!Object.keys(patch).length) return { text: 'Nothing to change.' };
      settings.set(patch);
      return { text: 'Changed.', links: [{ title: 'Settings', to: '/me/settings' }] };
    },
  },
];
