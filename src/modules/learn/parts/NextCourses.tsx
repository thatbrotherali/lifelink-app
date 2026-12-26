import { useT } from '@/core';
import { listCatalogue } from '../adapters';
import { useLoaded } from './hooks';
import { ItemList } from './Items';

/** Where to go after a course. Ids that are no longer in the catalogue are skipped. */
export function NextCourses({ ids }: { ids: string[] }) {
  const t = useT();
  const items = useLoaded(listCatalogue);
  const next = ids.flatMap((id) => items?.find((i) => i.ref === `link:${id}`) ?? []);
  if (next.length === 0) return null;
  return (
    <section aria-labelledby="learn-next" className="ll-stack-s">
      <h2 id="learn-next">{t('learn.course.next')}</h2>
      <p className="ll-muted">{t('learn.course.nextDetail')}</p>
      <ItemList items={next} />
    </section>
  );
}
