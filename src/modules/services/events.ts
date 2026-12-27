/** Things that happen in a life, and what helps now, next and later. General steps only: who can help comes from the lists. */
import type { Need } from '@/core';
import type { Topic } from './places';

export interface Step { id: string; to: string; /** There is a text about what to have ready. */ have?: true }
export const PARTS = ['now', 'next', 'later'] as const;
export type Part = (typeof PARTS)[number];
export interface LifeEvent extends Record<Part, Step[]> {
  /** In the address. "support" is "I feel unsafe": the address stays in the browser's history, so it does not say it. */
  id: 'home' | 'baby' | 'work' | 'support' | 'death' | 'ill';
  needs: Need[];
  /** Whose number stands at the top. */
  call: Topic;
  /** Asks about danger first. */
  danger?: true;
  /** Nothing about it is ever kept, read aloud, or shown anywhere else. */
  secret?: true;
}
const topic = (x: Topic) => `/services/topic/${x}`;
export const EVENTS: LifeEvent[] = [
  {
    id: 'home', needs: ['housing'], call: 'housing', danger: true,
    now: [{ id: 'sleep', to: topic('housing'), have: true }, { id: 'eat', to: topic('food') }, { id: 'tell', to: '/messages' }],
    next: [{ id: 'rights', to: topic('legal'), have: true }, { id: 'money', to: topic('money'), have: true }, { id: 'near', to: '/services/near' }],
    later: [{ id: 'lasting', to: topic('housing') }, { id: 'work', to: topic('work') }],
  },
  {
    id: 'baby', needs: ['family'], call: 'family', danger: true,
    now: [{ id: 'check', to: topic('health'), have: true }, { id: 'money', to: topic('money'), have: true }, { id: 'eat', to: topic('food') }],
    next: [{ id: 'register', to: topic('documents'), have: true }, { id: 'leave', to: topic('work') }, { id: 'care', to: topic('family') }],
    later: [{ id: 'meet', to: '/community' }, { id: 'learn', to: '/learn' }],
  },
  {
    id: 'work', needs: ['work'], call: 'work',
    now: [{ id: 'owed', to: topic('work'), have: true }, { id: 'money', to: topic('money'), have: true }, { id: 'eat', to: topic('food') }],
    next: [{ id: 'cv', to: '/record/cv', have: true }, { id: 'find', to: topic('work') }, { id: 'near', to: '/works' }],
    later: [{ id: 'learn', to: '/learn/start' }, { id: 'own', to: topic('business') }],
  },
  {
    id: 'support', needs: ['safety'], call: 'safety', danger: true, secret: true,
    now: [{ id: 'talk', to: topic('safety') }, { id: 'sos', to: '/safety' }],
    next: [{ id: 'plan', to: topic('safety') }, { id: 'stay', to: topic('housing') }, { id: 'law', to: topic('legal') }],
    later: [{ id: 'money', to: topic('money') }, { id: 'papers', to: topic('documents') }],
  },
  {
    id: 'death', needs: ['death', 'family'], call: 'family',
    now: [{ id: 'first', to: topic('health') }, { id: 'share', to: '/messages' }, { id: 'cost', to: topic('money'), have: true }],
    next: [{ id: 'register', to: topic('documents'), have: true }, { id: 'tell', to: topic('start') }, { id: 'law', to: topic('legal') }],
    later: [{ id: 'money', to: topic('family') }, { id: 'nights', to: '/wellbeing/breathing' }],
  },
  {
    id: 'ill', needs: ['disability', 'health'], call: 'disability', danger: true,
    now: [{ id: 'see', to: topic('health'), have: true }, { id: 'money', to: topic('money'), have: true }, { id: 'work', to: topic('work') }],
    next: [{ id: 'support', to: topic('disability'), have: true }, { id: 'list', to: '/wellbeing/health' }],
    later: [{ id: 'appeal', to: topic('complaint') }, { id: 'learn', to: '/learn' }, { id: 'meet', to: '/community' }],
  },
];
export const eventOf = (id: string | undefined): LifeEvent | undefined => EVENTS.find((e) => e.id === id);
/** In "Next", not in "next:home". Unique within one event. */
export const stepIds = (e: LifeEvent): string[] => PARTS.flatMap((p) => e[p].map((s) => `${p}.${s.id}`));
