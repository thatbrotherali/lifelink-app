/** The owner's recordings. The files themselves sit in media/music/ on the published site, never in this source. */
import data from './tracks.json';

export interface Track {
  id: string;
  title: string;
  file: string;
  seconds: number;
  bytes: number;
}
export interface AlbumTrack {
  track: Track;
  /** Its number on the released album, which stays true when a track is not available here. */
  number: number;
}
export interface Album {
  id: string;
  title: string;
  year: number;
  tracks: AlbumTrack[];
  /** Released on the album but not available here. */
  missing: string[];
  seconds: number;
  bytes: number;
}

export const { artist, writer } = data;
const NUMBER = { 'anthology-1': 'anthologyTrack', 'ease-your-mind': 'easeYourMindTrack' } as const;

export const albums: Album[] = data.albums.map((a) => {
  const field = NUMBER[a.id as keyof typeof NUMBER];
  const tracks = data.tracks
    .flatMap(({ id, title, file, seconds, bytes, ...numbers }) => {
      const number = numbers[field];
      return number === null ? [] : [{ number, track: { id, title, file, seconds, bytes } }];
    })
    .sort((x, y) => x.number - y.number);
  const sum = (pick: (t: Track) => number) => tracks.reduce((n, { track }) => n + pick(track), 0);
  return { ...a, tracks, seconds: sum((t) => t.seconds), bytes: sum((t) => t.bytes) };
});
export const allTracks: Track[] = data.tracks;

export const albumById = (id: string | undefined): Album | undefined => albums.find((a) => a.id === id);
/** Relative to the app, wherever it is installed. */
export const addressOf = (track: Pick<Track, 'file'>): string => new URL(track.file, document.baseURI).href;
export const albumPath = (album: Album): string => `/create/music/${album.id}`;
export const trackPath = (album: Album, track: Track): string => `${albumPath(album)}/${track.id}`;
