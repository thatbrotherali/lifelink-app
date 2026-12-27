/** Public places around the member, from OpenStreetMap. It is asked for an area about a kilometre wide, not the exact position. */
import sources from './sources.json';

export const NEAR_KINDS = ['townhall', 'social', 'health', 'police', 'court', 'library', 'post'] as const;
export type NearKind = (typeof NEAR_KINDS)[number];
export interface NearPlace { id: string; name: string; kind: NearKind; metres: number; phone?: string; website?: string; address?: string; hours?: string; map: string }
interface Element { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }

const kindOf = (t: Record<string, string>): NearKind | undefined => {
  if (t.amenity === 'townhall' || t.office === 'government') return 'townhall';
  if (t.amenity === 'social_facility' || t.amenity === 'community_centre') return 'social';
  if (t.amenity === 'hospital' || t.amenity === 'clinic') return 'health';
  if (t.amenity === 'police') return 'police';
  if (t.amenity === 'courthouse') return 'court';
  if (t.amenity === 'library') return 'library';
  if (t.amenity === 'post_office') return 'post';
  return undefined;
};
export const distance = (a: [number, number], b: [number, number]): number => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b[0] - a[0]) * rad) / 2) ** 2 + Math.cos(a[0] * rad) * Math.cos(b[0] * rad) * Math.sin(((b[1] - a[1]) * rad) / 2) ** 2;
  return 12_742_000 * Math.asin(Math.sqrt(h));
};
const rough = (n: number) => (Math.round(n * 100) / 100).toFixed(2);
export const question = (latitude: number, longitude: number, metres: number) => {
  const around = `(around:${metres},${rough(latitude)},${rough(longitude)})`;
  return `[out:json][timeout:20];(nwr[amenity~"^(townhall|social_facility|community_centre|hospital|clinic|police|courthouse|library|post_office)$"][name]${around};nwr[office=government][name]${around};);out center tags 300;`;
};
export function readPlaces(data: { elements?: Element[] }, from: [number, number]): NearPlace[] {
  const secure = (u?: string) => (u && /^https?:\/\/[^\s"<>]+$/i.test(u) ? u : undefined);
  const list = (data.elements ?? []).flatMap((e): NearPlace[] => {
    const t = e.tags ?? {};
    const kind = kindOf(t);
    const lat = e.lat ?? e.center?.lat;
    const lon = e.lon ?? e.center?.lon;
    if (!kind || !t.name || lat === undefined || lon === undefined) return [];
    const street = [t['addr:housenumber'], t['addr:street']].filter(Boolean).join(' ');
    const address = [street, t['addr:suburb'] ?? t['addr:city']].filter(Boolean).join(', ');
    return [{
      id: `${e.type}/${e.id}`, name: t.name, kind, metres: distance(from, [lat, lon]), map: `${sources.near.place}${e.type}/${e.id}`,
      phone: t.phone ?? t['contact:phone'], website: secure(t.website ?? t['contact:website']), address: address || undefined, hours: t.opening_hours,
    }];
  });
  const seen = new Set<string>();
  return list.sort((a, b) => a.metres - b.metres).filter((p) => !seen.has(`${p.kind}${p.name}`) && seen.add(`${p.kind}${p.name}`));
}
/** Close by first: in a city, one wide question would be cut off before the nearest places. Wider only when little was found. */
const CIRCLES = [2_500, 10_000, 40_000];
const ENOUGH = 12;
export async function findNear(latitude: number, longitude: number): Promise<NearPlace[]> {
  let found: NearPlace[] = [];
  for (const metres of CIRCLES) {
    const r = await fetch(sources.near.ask, {
      method: 'POST', body: new URLSearchParams({ data: question(latitude, longitude, metres) }), signal: AbortSignal.timeout(30_000), referrerPolicy: 'strict-origin',
    });
    if (!r.ok) {
      if (found.length) return found;
      throw new Error(`The map answered ${r.status}`);
    }
    found = readPlaces((await r.json()) as { elements?: Element[] }, [latitude, longitude]);
    if (found.length >= ENOUGH) break;
  }
  return found;
}
