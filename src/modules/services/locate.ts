/** From a position to a country and state, on this device. The maps are only loaded when the member asks. */
import { platform } from '@/platform';
import { basicsOf, type Where } from './places';
import mapUrl from './data/regions-map.json?url';

type Ring = [number, number][];
interface Region { id: string; rings: Ring[] }
export const inside = ([x, y]: [number, number], ring: Ring): boolean => {
  let is = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]!;
    const [xj, yj] = ring[j]!;
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) is = !is;
  }
  return is;
};
export const regionAt = (point: [number, number], regions: Region[]) => regions.find((r) => r.rings.some((ring) => inside(point, ring)))?.id;

/** Wikidata's names for them, which the location library uses. */
const NATIONS: Record<string, string> = { Q21: 'GB-ENG', Q22: 'GB-SCT', Q25: 'GB-WLS', Q26: 'GB-NIR' };

export async function whereIs(latitude: number, longitude: number): Promise<Where | undefined> {
  const { featuresContaining, iso1A2Code } = await import('@rapideditor/country-coder');
  const country = iso1A2Code([longitude, latitude]);
  if (!country || !Object.keys(basicsOf(country)).length) return undefined;
  if (country === 'GB') {
    const nation = featuresContaining([longitude, latitude]).map((f) => NATIONS[f.properties.id]).find(Boolean);
    return { country, ...(nation && { region: nation }) };
  }
  const regions = await fetch(mapUrl).then((r) => (r.ok ? (r.json() as Promise<Region[]>) : [])).catch(() => [] as Region[]);
  const region = regionAt([longitude, latitude], regions.filter((r) => r.id.startsWith(`${country}-`)));
  return { country, ...(region && { region }) };
}
export type Located = { ok: true; where: Where; latitude: number; longitude: number } | { ok: false; reason: 'denied' | 'failed' };
export async function locate(): Promise<Located> {
  const r = await platform.geolocation.getCurrent({ highAccuracy: false });
  if (!r.ok) return { ok: false, reason: r.reason === 'denied' ? 'denied' : 'failed' };
  const { latitude, longitude } = r.position;
  const where = await whereIs(latitude, longitude).catch(() => undefined);
  return where ? { ok: true, where, latitude, longitude } : { ok: false, reason: 'failed' };
}
