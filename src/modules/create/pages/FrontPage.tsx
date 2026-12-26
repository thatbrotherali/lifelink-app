import { BookOpen, Clapperboard, HardDriveDownload, PenLine } from 'lucide-react';
import { Link } from 'react-router';
import { useStore, useT } from '@/core';
import { ListRow, PageHeader } from '@/ui';
import { megabytes } from '../format';
import links from '../links.json';
import { albumPath, albums, artist, writer } from '../music/catalogue';
import { Cover } from '../music/Cover';
import { OutLinks } from '../parts/OutLinks';
import { MusicNotice, useMusic } from '../parts/MusicParts';
import { books } from '../read/library';
import '../create.css';

export default function FrontPage() {
  const t = useT();
  const { saved } = useMusic();
  const { entries } = useStore(books);
  const shelf = entries.filter((e) => e.value.ready).length;
  const kept = [...(saved?.values() ?? [])];
  return (
    <>
      <PageHeader title={t('create.name')} intro={t('create.intro')} />
      <div className="create-front">
        <section className="ll-card ll-card--plate create-artist" aria-labelledby="create-artist">
          <div>
            <h2 id="create-artist">{artist}</h2>
            <p>{t('create.music.by', { writer })}</p>
          </div>
          <ul className="create-albums">
            {albums.map((a) => (
              <li key={a.id}>
                <Link to={albumPath(a)}>
                  <Cover album={a} />
                  <strong>{a.title}</strong>
                  <span>{t('create.album.facts', { year: String(a.year), count: a.tracks.length })}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <div className="ll-stack create-front__rest">
          <MusicNotice />
          {kept.length > 0 && (
            <ul className="ll-list create-places">
              <ListRow icon={HardDriveDownload} title={t('create.saved')} detail={t('create.saved.detail', { count: kept.length, size: megabytes(kept.reduce((a, b) => a + b, 0)) })} to="/create/saved" />
            </ul>
          )}
          <ul className="ll-list create-places">
            <ListRow icon={BookOpen} title={t('create.read')} detail={shelf ? t('create.read.count', { count: shelf }) : t('create.read.detail')} to="/create/read" />
            <ListRow icon={Clapperboard} title={t('create.watch')} detail={t('create.watch.detail')} to="/create/watch" />
            <ListRow icon={PenLine} title={t('create.make')} detail={t('create.make.detail')} to="/create/make" />
          </ul>
          <section className="ll-stack-s">
            <h2>{t('create.elsewhere')}</h2>
            <OutLinks links={links.artist} />
          </section>
        </div>
      </div>
    </>
  );
}
