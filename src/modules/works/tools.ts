import { memberPlace, t, type Tool } from '@/core';
import { isOver, loadBoard, merge, works } from './store';

export const tools: Tool[] = [
  {
    name: 'local_works',
    description: 'Works that need doing near the member: what, where, when, hours, how many people, voluntary, credited or paid. The member puts themselves down on the page of the work; you cannot do that for them.',
    input: { type: 'object', properties: { about: { type: 'string', description: 'A word to look for, such as garden or driving' } } },
    async run({ about }) {
      const here = (await memberPlace.get('now').catch(() => undefined))?.country;
      const word = String(about ?? '').trim().toLowerCase();
      const list = merge((await works.list()).map((e) => e.value), await loadBoard())
        .filter(({ work: w }) => !isOver(w) && (!here || !w.country || w.country === here) && (!word || `${w.title} ${w.about} ${w.skills.join(' ')} ${w.place}`.toLowerCase().includes(word))).slice(0, 10);
      return {
        text: list.length ? list.map(({ work: w }) => `- ${w.title}, ${w.place}${w.day ? `, ${w.day}` : ''}: ${w.hours} hours, ${w.people} people, ${w.terms}, by ${w.org}`).join('\n') : 'No works are listed. The member can post one, or open a link that an organiser sent.',
        links: list.length ? list.map(({ work: w }) => ({ title: w.title, detail: w.place, to: `/works/item/${w.id}` })) : [{ title: t('works.name'), to: '/works' }],
      };
    },
  },
];
