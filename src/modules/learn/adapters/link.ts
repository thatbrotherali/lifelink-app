/** Link: opens the provider's own website. Nothing is copied and nothing about the member is sent. */
import catalogueJson from '../content/catalogue.json';
import providersJson from '../content/providers.json';
import type { CatalogueEntry, LearningItem, Provider } from '../types';
import { idOf, type ProviderAdapter } from './types';

// The files are checked against these types by content.test.ts.
export const providers = providersJson as unknown as Provider[];
export const catalogue = catalogueJson as unknown as CatalogueEntry[];

const byId = new Map(providers.map((p) => [p.id, p]));

function toItem(entry: CatalogueEntry): LearningItem {
  const p = byId.get(entry.provider)!;
  return {
    ref: `link:${entry.id}`,
    title: entry.title,
    summary: entry.summary,
    outcomes: entry.outcomes,
    topics: entry.topics,
    keywords: entry.keywords,
    kind: entry.kind,
    level: entry.level,
    minutes: entry.minutes,
    provider: p.name,
    country: p.country,
    language: p.language,
    cost: p.cost,
    signIn: p.signIn,
    licence: p.licence,
    attribution: p.attribution,
    offline: false,
    evidence: entry.evidence,
    checked: p.checked,
    notices: p.notices,
  };
}
const items = catalogue.map(toItem);

export const linkAdapter: ProviderAdapter = {
  kind: 'link',
  list: async () => items,
  find: async (ref) => items.find((i) => i.ref === ref),
  async destination(ref) {
    const entry = catalogue.find((e) => e.id === idOf(ref));
    if (!entry) return undefined;
    return { type: 'external', url: entry.url, host: new URL(entry.url).host, provider: byId.get(entry.provider)!.name };
  },
};
