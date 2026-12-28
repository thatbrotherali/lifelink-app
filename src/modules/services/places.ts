/** Official services, laws and numbers by country and state. All of it comes with the app; nothing is looked up elsewhere. */
import { getStore, memberPlace, type Where } from '@/core';

export type { Where };
import regionNames from './data/regions.json';
import world from './data/world.json';
import zones from './data/zones.json';

export const TOPICS = ['start', 'money', 'food', 'housing', 'health', 'safety', 'legal', 'work', 'family', 'documents', 'disability', 'older', 'migration', 'disaster', 'complaint', 'tax', 'vote', 'learning', 'business'] as const;
export type Topic = (typeof TOPICS)[number];
/** The most urgent, as large tiles. */
/** All that is offered first: what is urgent, then papers, work, and a person to ask. */
export const FIRST: readonly Topic[] = ['housing', 'food', 'money', 'safety', 'health', 'legal', 'documents', 'work', 'start'];
export const URGENT: readonly Topic[] = ['housing', 'food', 'money', 'safety', 'health', 'legal'];
export interface Entry {
  name: string;
  about: string;
  url: string;
  kind: 'government' | 'charity' | 'independent';
  /** ISO 3166-2, for one state or province only. */
  region?: string;
}
export interface Service extends Entry {
  id: string;
  topics: Topic[];
  phone?: string;
  /** What the number is for, when it is narrower than the service. */
  phoneFor?: string;
}
export interface PlaceFile { iso: string; checked: string; services: Service[]; laws: Entry[] }
/** Worldwide entries may have a page for each country. */
type WorldEntry = { perCountry?: string };

export const place = memberPlace;
/** Services the member keeps, by "<country>/<id>". A copy, so that they stay when the list changes. */
export const kept = getStore<Service & { country: string }>('services', 'kept');

interface Basics { iso3?: string; site?: string; parliament?: string; emergency?: string[] }
const basics = world as Record<string, Basics>;
export const COUNTRIES = Object.keys(basics);
export const basicsOf = (iso: string): Basics => basics[iso] ?? {};
export const regionsOf = (iso: string): { id: string; name: string }[] =>
  ((regionNames as unknown as Record<string, [string, string][]>)[iso] ?? []).map(([id, name]) => ({ id, name }));
export const countryName = (iso: string, language = 'en'): string => {
  try {
    return new Intl.DisplayNames([language], { type: 'region' }).of(iso) ?? iso;
  } catch {
    return iso;
  }
};
export const placeName = (w: Where, language?: string): string => {
  const region = w.region && regionsOf(w.country).find((r) => r.id === w.region)?.name;
  return region ? `${region}, ${countryName(w.country, language)}` : countryName(w.country, language);
};

/** A few time zones belong to one state only. */
const ZONE_REGION: Record<string, string> = {
  'Australia/Brisbane': 'AU-QLD', 'Australia/Lindeman': 'AU-QLD', 'Australia/Adelaide': 'AU-SA', 'Australia/Hobart': 'AU-TAS',
  'Australia/Melbourne': 'AU-VIC', 'Australia/Perth': 'AU-WA', 'Pacific/Honolulu': 'US-HI',
};
/** A first guess from the device's clock. It contacts nobody and asks for no permission. */
export function guess(zone = Intl.DateTimeFormat().resolvedOptions().timeZone): Where | undefined {
  const country = (zones as Record<string, string>)[zone];
  return country && basics[country] ? { country, ...(ZONE_REGION[zone] && { region: ZONE_REGION[zone] }) } : undefined;
}
export const whereNow = async (): Promise<Where | undefined> => (await place.get('now').catch(() => undefined)) ?? guess();

const files = import.meta.glob<{ default: PlaceFile }>('./data/countries/*.json');
const loadFile = async (name: string): Promise<PlaceFile | undefined> => (await files[`./data/countries/${name}.json`]?.())?.default;
export const isDetailed = (iso: string): boolean => `./data/countries/${iso}.json` in files;

export interface Place extends Where { services: Service[]; laws: Entry[]; worldwide: Service[]; checked?: string }
const here = (region?: string) => (e: Entry) => !e.region || e.region === region;
const regionFirst = (a: Entry, b: Entry) => Number(!!b.region) - Number(!!a.region);

/** With no country (""), only what works worldwide. */
export async function loadPlace(w: Where): Promise<Place> {
  const [own, all] = await Promise.all([loadFile(w.country), loadFile('WORLD')]);
  const { iso3 } = basicsOf(w.country);
  const local = <E extends Entry>(e: E): E => {
    const pattern = (e as E & WorldEntry).perCountry;
    if (!pattern || !w.country || (/\{iso3\}/i.test(pattern) && !iso3)) return e;
    return { ...e, url: pattern.replace('{iso2}', w.country.toLowerCase()).replace('{ISO2}', w.country).replace('{iso3}', iso3?.toLowerCase() ?? '').replace('{ISO3}', iso3 ?? '') };
  };
  return {
    ...w,
    services: (own?.services ?? []).filter(here(w.region)).sort(regionFirst),
    laws: [...(own?.laws ?? []).filter(here(w.region)).sort(regionFirst), ...(all?.laws ?? []).map(local)],
    worldwide: (all?.services ?? []).map(local),
    checked: own?.checked,
  };
}
export const forTopic = (p: Place, topic: Topic) => ({
  here: p.services.filter((s) => s.topics.includes(topic)),
  worldwide: p.worldwide.filter((s) => s.topics.includes(topic)),
});
/** Whom to call first: a service with a number, for which this is the main thing. Otherwise the order of the list. */
export const callFirst = (list: Service[], topic: Topic): Service[] => {
  const rank = (s: Service) => (s.phone ? 4 : 0) + (s.topics[0] === topic ? 2 : 0) - (s.phoneFor ? 1 : 0);
  return [...list].sort((a, b) => rank(b) - rank(a));
};
export const topicsOf = (p: Place): Topic[] => TOPICS.filter((x) => p.services.some((s) => s.topics.includes(x)) || p.worldwide.some((s) => s.topics.includes(x)));
export const telephone = (n: string) => `tel:${n.replace(/[^\d+*#]/g, '')}`;
/** Words for looking something up as it is typed. Whole sentences are understood in src/core/needs.ts. */
export const TOPIC_WORDS: Record<Topic, string> = {
  start: 'government official website service public',
  money: 'benefits welfare allowance pension payment debt bills poor poverty cash income support broke afford',
  food: 'hungry hunger food bank meals groceries eat',
  housing: 'flat apartment room rent landlord tenant homeless eviction evicted shelter house home bond lease sleep',
  health: 'doctor hospital clinic medicine sick ill fever pain injured medicare insurance nurse mental crisis suicide',
  safety: 'violence abuse abused child protection refuge assault scared unsafe',
  legal: 'lawyer solicitor court legal aid rights law advice sued charged arrested',
  work: 'job unemployed wages boss employer fired sacked workplace pay worker union employment underpaid',
  family: 'child children baby parent custody school divorce birth',
  documents: 'passport birth certificate identity id card licence marriage registration',
  disability: 'disabled carer wheelchair ndis accessible',
  older: 'aged elderly retirement senior care pension',
  migration: 'visa refugee asylum immigration citizenship migrant',
  disaster: 'flood fire cyclone hurricane storm earthquake warning relief',
  complaint: 'ombudsman complain unfair corruption discrimination consumer scam refund police human rights',
  tax: 'taxes taxation refund income return',
  vote: 'election enrol register voting poll',
  learning: 'school university course student loan training study',
  business: 'company start small business licence register',
};
