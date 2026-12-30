/** The kinds of media, in the order they are shown. */
export const KINDS = ['film', 'music', 'radio', 'podcast', 'audiobook', 'book', 'picture', 'space'] as const;
export type Kind = (typeof KINDS)[number];
export type SourceId = 'archive' | 'podcasts' | 'radio' | 'books' | 'pictures' | 'nasa';

/** One thing to watch, hear, read or see, from any library, in the same shape. */
export interface Item {
  source: SourceId;
  id: string;
  kind: Kind;
  title: string;
  maker?: string;
  year?: string;
  seconds?: number;
  image?: string;
  licence?: { name: string; url: string };
  /** Its own page, outside LifeLink. */
  page: string;
  /** Its owner has not said yet that LifeLink may play it. So it opens in the owner's own service, by this name. */
  opens?: { name: string; owner: string };
}
/** One file to play: a film, a chapter, an episode or a live station. */
export interface Part {
  title: string;
  url: string;
  seconds?: number;
  live?: true;
}
export interface Opened {
  item: Item;
  about?: string;
  play: 'video' | 'audio' | 'picture' | 'outside';
  parts: Part[];
}
export interface Shelf {
  id: string;
  q: string;
  source?: string;
  country?: string;
  tag?: string;
}
export const keyOf = (i: Pick<Item, 'source' | 'id'>) => `${i.source}:${i.id}`;
export const pathOf = (i: Pick<Item, 'source' | 'id' | 'kind'>) => `/media/${i.kind}/${i.source}/${encodeURIComponent(i.id)}`;
