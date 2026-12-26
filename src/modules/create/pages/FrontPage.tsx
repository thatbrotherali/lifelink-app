import { BookOpen, Clapperboard, HardDriveDownload, PenLine, Play, Radio } from 'lucide-react';
import { Link } from 'react-router';
import { useStore, useT } from '@/core';
import { ListRow, PageHeader } from '@/ui';
import { megabytes } from '../format';
import links from '../links.json';
import { albumPath, albums, artist, writer } from '../music/catalogue';
import { Cover } from '../music/Cover';
import { playFrom } from '../music/player';
import { OutLinks } from '../parts/OutLinks';
import { MusicNotice, useMusic } from '../parts/MusicParts';
import { books } from '../read/library';
import '../create.css';

export default function FrontPage() {
  const t = useT();
  const { saved, playable } = useMusic();
  const { entries } = useStore(books);
  const shelf = entries.filter((e) => e.value.ready).length;
  const kept = [...(saved?.values() ?? [])];
  const hero = albums.find((a) => a.id === 'ease-your-mind') ?? albums[0]!;
  const first = hero.tracks[0]!.track;
  const TILES = [
    ['read', BookOpen, 'learn', shelf ? t('create.read.count', { count: shelf }) : t('create.read.detail')],
    ['watch', Clapperboard, 'enjoy', t('create.watch.detail')],
    ['radio', Radio, 'people', t('create.radio.detail')],
    ['make', PenLine, 'news', t('create.make.detail')],
  ] as const;
  return (
    <>
      <PageHeader title={t('create.name')} intro={t('create.intro')}>
        <div className="create-hero">
          <Cover album={hero} />
          <Link to={albumPath(hero)}><strong>{hero.title}</strong><span>{artist}</span></Link>
          <button type="button" className="create-play" aria-label={t('create.hero.play', { title: hero.title })} disabled={!playable(first)} onClick={() => playFrom(hero, first)}><Play aria-hidden fill="currentColor" /></button>
        </div>
      </PageHeader>
      <div className="create-front">
        <div className="ll-stack">
          <MusicNotice />
          <ul className="create-tiles">
            {TILES.map(([id, Icon, tint, detail]) => (
              <li key={id}><Link to={`/create/${id}`} style={{ background: `var(--${tint}-soft)` }}><Icon size={32} aria-hidden /><span><strong>{t(`create.${id}`)}</strong><span>{detail}</span></span></Link></li>
            ))}
          </ul>
        </div>
        <section className="ll-stack-s" aria-labelledby="create-albums">
          <h2 id="create-albums">{t('create.albums')}</h2>
          <p className="ll-muted">{t('create.music.by', { writer })}</p>
          <ul className="ll-list create-places">
            {albums.map((a) => (
              <ListRow key={a.id} start={<span className="create-thumb"><Cover album={a} /></span>} title={a.title} detail={t('create.album.facts', { year: String(a.year), count: a.tracks.length })} to={albumPath(a)} />
            ))}
            {kept.length > 0 && <ListRow icon={HardDriveDownload} tint="enjoy-soft" title={t('create.saved')} detail={t('create.saved.detail', { count: kept.length, size: megabytes(kept.reduce((a, b) => a + b, 0)) })} to="/create/saved" />}
          </ul>
          <h2>{t('create.elsewhere')}</h2>
          <OutLinks links={links.artist} />
        </section>
      </div>
    </>
  );
}
