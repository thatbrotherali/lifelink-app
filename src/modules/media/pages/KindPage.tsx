import { useParams } from 'react-router';
import { useT } from '@/core';
import { PageHeader } from '@/ui';
import { LIBRARY, nameOf, siteOf } from '../libraries';
import { GoOut, OfflineNote, OpenLibraries, useLibraries } from '../parts/bits';
import { NotHere } from '../parts/NotHere';
import { ShelfRow } from '../parts/ShelfRow';
import shelves from '../shelves.json';
import { KINDS, type Kind } from '../types';
import { SearchBox } from './FrontPage';
import '../media.css';

export default function KindPage() {
  const t = useT();
  const kind = useParams().kind as Kind;
  const { ready, open, agree } = useLibraries();
  if (!KINDS.includes(kind)) return <NotHere />;
  const from = LIBRARY[kind];
  return (
    <>
      <PageHeader title={t(`media.kind.${kind}`)} intro={t(`media.about.${kind}`)} back={{ to: '/media', label: t('media.name') }} />
      <div className="ll-stack media">
        <OfflineNote />
        <SearchBox key={kind} kind={kind} />
        {ready && !open && <OpenLibraries onAgree={agree} />}
        {open && shelves[kind].map((s) => <ShelfRow key={s.id} kind={kind} id={s.id} />)}
        <section className="ll-stack-s ll-measure" aria-labelledby="media-from">
          <h2 id="media-from">{t('media.from')}</h2>
          <p>{t(`media.rights.${kind}`)}</p>
          <div><GoOut url={siteOf(from)} name={nameOf(from)} label={t('media.goTo', { name: nameOf(from) })} /></div>
        </section>
      </div>
    </>
  );
}
