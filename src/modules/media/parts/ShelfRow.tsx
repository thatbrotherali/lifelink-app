import { useT } from '@/core';
import { onShelf } from '../libraries';
import shelves from '../shelves.json';
import { type Kind, type Shelf } from '../types';
import { Tiles, useAnswer } from './bits';

/** One row to look along. It has an end. */
export function ShelfRow({ kind, id }: { kind: Kind; id: string }) {
  const t = useT();
  const shelf = (shelves[kind] as Shelf[]).find((s) => s.id === id)!;
  const [answer, again] = useAnswer(`${kind}/${id}`, () => onShelf(kind, shelf));
  if (answer.is === 'here' && !answer.items.length) return null;
  return (
    <section className="ll-stack-s" aria-labelledby={`shelf-${kind}-${id}`}>
      <h2 id={`shelf-${kind}-${id}`}>{t(`media.shelf.${id}`)}</h2>
      <Tiles answer={answer} again={again} />
    </section>
  );
}
