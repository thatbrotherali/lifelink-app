import data from './films.json';

export type Film = Omit<(typeof data.films)[number], 'silent'> & { silent?: boolean };
export const all: Film[] = data.films;
export const filmById = (id: string | undefined) => all.find((f) => f.id === id);
/** Who sends the films. The member is told this name before the first one plays. */
export const HOST = 'Internet Archive';
export const LICENCES: Record<string, { name: string; url: string }> = data.licences;
