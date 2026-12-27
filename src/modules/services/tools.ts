import type { Tool } from '@/core';
import { basicsOf, COUNTRIES, countryName, forTopic, loadPlace, placeName, TOPICS, whereNow, type Topic, type Where } from './places';

const readWhere = async (country: unknown): Promise<Where | undefined> => {
  const iso = typeof country === 'string' ? country.trim().toUpperCase() : '';
  if (!iso) return whereNow();
  if (COUNTRIES.includes(iso)) {
    const now = await whereNow();
    return now?.country === iso ? now : { country: iso };
  }
  const byName = COUNTRIES.find((c) => countryName(c).toUpperCase() === iso);
  return byName ? { country: byName } : undefined;
};
export const tools: Tool[] = [
  {
    name: 'official_services',
    description: 'Official government services and trusted charities for a need, in the member’s country and state unless another country is given. ' +
      'Use it for money, food, housing, health, legal help, violence, work, documents and the like. Phone numbers and addresses come only from here: never make them up.',
    input: { type: 'object', properties: { topic: { type: 'string', enum: [...TOPICS] }, country: { type: 'string', description: 'ISO 3166 two-letter code. Leave out for the member’s own.' } }, required: ['topic'] },
    async run(args) {
      const topic = TOPICS.find((x) => x === args.topic) as Topic | undefined;
      const where = await readWhere(args.country);
      if (!topic || !where) return { text: 'The country is not known. Ask the member to choose it.', links: [{ title: 'Choose your place', to: '/services/place' }] };
      const p = await loadPlace(where);
      const { here, worldwide } = forTopic(p, topic);
      const line = (s: (typeof here)[number]) => `- ${s.name}: ${s.about} ${s.phone ? `Phone ${s.phone}${s.phoneFor ? ` (${s.phoneFor})` : ''}. ` : ''}${s.url}`;
      return {
        text: [`Place: ${placeName(where)}. List checked ${p.checked ?? 'not for this country, so only worldwide entries'}.`, ...here.map(line), ...worldwide.map(line)].join('\n'),
        links: [{ title: `Help with: ${topic}`, detail: placeName(where), to: topic === 'safety' ? '/services/events/support' : `/services/topic/${topic}` }],
      };
    },
  },
  {
    name: 'where_the_law_is_written',
    description: 'Official and free places to read the laws of a country or state, its parliament and government website. It gives sources, not the text of laws. Always say that this is not legal advice.',
    input: { type: 'object', properties: { country: { type: 'string', description: 'ISO 3166 two-letter code. Leave out for the member’s own.' } } },
    async run(args) {
      const where = await readWhere(args.country);
      if (!where) return { text: 'The country is not known. Ask the member to choose it.', links: [{ title: 'Choose your place', to: '/services/place' }] };
      const p = await loadPlace(where);
      const b = basicsOf(where.country);
      return {
        text: [`Place: ${placeName(where)}.`, ...p.laws.slice(0, 12).map((l) => `- ${l.name}: ${l.about} ${l.url}`), b.site && `Government: ${b.site}`, b.parliament && `Parliament: ${b.parliament}`].filter(Boolean).join('\n'),
        links: [{ title: 'Laws and parliament', detail: placeName(where), to: '/services/laws' }],
      };
    },
  },
];
