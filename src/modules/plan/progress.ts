/**
 * What of the plan exists. This page is only worth something if it is true, so each line is one plain fact, and what is
 * tried with made-up places is never called working. Change it in the same commit as the thing itself.
 */
export const PARTS = ['lifelink', 'credits', 'centers'] as const;
export type PlanPart = (typeof PARTS)[number];
export const STATES = ['works', 'trial', 'none'] as const;
export type State = (typeof STATES)[number];
export const PROGRESS: readonly { id: string; part: PlanPart; state: State; to?: string }[] = [
  { id: 'help', part: 'lifelink', state: 'works', to: '/services' },
  { id: 'due', part: 'lifelink', state: 'works', to: '/services/in/us' },
  { id: 'record', part: 'lifelink', state: 'works', to: '/record' },
  { id: 'learn', part: 'lifelink', state: 'works', to: '/learn' },
  { id: 'sos', part: 'lifelink', state: 'works', to: '/safety' },
  { id: 'local', part: 'lifelink', state: 'trial', to: '/works' },
  { id: 'messages', part: 'lifelink', state: 'trial', to: '/messages' },
  { id: 'identity', part: 'lifelink', state: 'none' },
  { id: 'offices', part: 'lifelink', state: 'none' },
  { id: 'recovery', part: 'lifelink', state: 'none' },
  { id: 'languages', part: 'lifelink', state: 'none' },
  { id: 'tablet', part: 'lifelink', state: 'none' },
  { id: 'demo', part: 'credits', state: 'trial', to: '/market/credits' },
  { id: 'ledger', part: 'credits', state: 'trial', to: '/market/ledger' },
  { id: 'practice', part: 'credits', state: 'trial', to: '/credits' },
  { id: 'papers', part: 'credits', state: 'trial', to: '/credits/papers' },
  { id: 'certificates', part: 'lifelink', state: 'trial', to: '/skills' },
  { id: 'media', part: 'lifelink', state: 'works', to: '/media' },
  { id: 'moments', part: 'lifelink', state: 'works', to: '/moments' },
  { id: 'makers', part: 'credits', state: 'trial', to: '/media/makers' },
  { id: 'law', part: 'credits', state: 'none' },
  { id: 'authority', part: 'credits', state: 'none' },
  { id: 'spend', part: 'credits', state: 'none' },
  { id: 'design', part: 'centers', state: 'works', to: '/plan/read' },
  { id: 'small', part: 'centers', state: 'none' },
  { id: 'first', part: 'centers', state: 'none' },
  { id: 'council', part: 'centers', state: 'none' },
];
/** How each part goes round, in steps. */
export const STEPS = { credits: 5, centers: 4, lifelink: 4 } as const;
/** Where this version keeps to something stricter than the plan, or has not followed it yet. */
export const DIFFERENT = { credits: ['value', 'health'], centers: ['work'], lifelink: ['body', 'holder'] } as const;
export const NEEDED = ['place', 'workers', 'developers', 'government', 'economists', 'business', 'translators', 'founders'] as const;
export const QUESTIONS = ['fund', 'swap', 'prices', 'proof', 'free', 'rights'] as const;
