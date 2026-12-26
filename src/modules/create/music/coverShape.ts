/**
 * LifeLink's own covers, not the released ones. Each stripe is one track of the album and is as long
 * as the track lasts, so the picture is a true drawing of the record. A track that is not available
 * here leaves a gap.
 */
import type { Album } from './catalogue';

export interface Stripe {
  /** Undefined for a gap. */
  track?: string;
  x: number;
  y: number;
  width: number;
  height: number;
}
export const SIZE = 120;
const EDGE = 14;

export const isUpright = (album: Album): boolean => album.id === 'anthology-1';
export const coverColours = (album: Album): { ground: string; stripe: string; chosen: string } =>
  isUpright(album)
    ? { ground: '--cover-1-ground', stripe: '--cover-1-stripe', chosen: '--cover-1-chosen' }
    : { ground: '--cover-2-ground', stripe: '--cover-2-stripe', chosen: '--cover-2-chosen' };

export function stripes(album: Album): Stripe[] {
  const last = Math.max(...album.tracks.map((t) => t.number));
  const longest = Math.max(...album.tracks.map((t) => t.track.seconds));
  const room = SIZE - 2 * EDGE;
  const pitch = room / last;
  const thick = pitch * 0.62;
  return Array.from({ length: last }, (_, i) => {
    const found = album.tracks.find((t) => t.number === i + 1)?.track;
    const long = found ? (found.seconds / longest) * room : 0;
    const at = EDGE + i * pitch + (pitch - thick) / 2;
    return isUpright(album)
      ? { track: found?.id, x: at, y: (SIZE - long) / 2, width: thick, height: long }
      : { track: found?.id, x: EDGE, y: at, width: long, height: thick };
  });
}

const made = new Map<string, Promise<string | undefined>>();
/** The same cover as a PNG address, for the lock screen. */
export function coverPicture(album: Album): Promise<string | undefined> {
  const known = made.get(album.id);
  if (known) return known;
  const work = draw(album).catch(() => undefined);
  made.set(album.id, work);
  return work;
}

async function draw(album: Album): Promise<string | undefined> {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 512;
  const c = canvas.getContext('2d');
  if (!c) return undefined;
  const style = getComputedStyle(document.documentElement);
  const colours = coverColours(album);
  c.scale(512 / SIZE, 512 / SIZE);
  c.fillStyle = style.getPropertyValue(colours.ground);
  c.fillRect(0, 0, SIZE, SIZE);
  c.fillStyle = style.getPropertyValue(colours.stripe);
  for (const s of stripes(album)) c.fillRect(s.x, s.y, s.width, s.height);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  return blob ? URL.createObjectURL(blob) : undefined;
}
