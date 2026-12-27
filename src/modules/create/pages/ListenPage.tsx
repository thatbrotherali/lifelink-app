import { HardDriveDownload, Radio } from 'lucide-react';
import { useT } from '@/core';
import { ListRow, PageHeader } from '@/ui';
import { megabytes } from '../format';
import links from '../links.json';
import { albumPath, albums, writer } from '../music/catalogue';
import { Cover } from '../music/Cover';
import { MusicNotice, useMusic } from '../parts/MusicParts';
import { OutLinks } from '../parts/OutLinks';
import '../create.css';

/** Everything to listen to: the owner's albums first, then what is saved here, and the radio. */
export default function ListenPage() {
  const t = useT();
  const { saved } = useMusic();
  const kept = [...(saved?.values() ?? [])];
  return (
    <>
      <PageHeader title={t('create.listen')} back={{ to: '/create', label: t('create.name') }} />
      <div className="ll-stack create-listen">
        <MusicNotice />
        <section className="ll-stack-s" aria-labelledby="create-albums">
          <h2 id="create-albums">{t('create.albums')}</h2>
          <p className="ll-muted">{t('create.music.by', { writer })}</p>
          <ul className="ll-list create-places">
            {albums.map((a) => (
              <ListRow key={a.id} start={<span className="create-thumb"><Cover album={a} /></span>} title={a.title} detail={t('create.album.facts', { year: String(a.year), count: a.tracks.length })} to={albumPath(a)} />
            ))}
            {kept.length > 0 && <ListRow icon={HardDriveDownload} tint="enjoy-soft" title={t('create.saved')} detail={t('create.saved.detail', { count: kept.length, size: megabytes(kept.reduce((a, b) => a + b, 0)) })} to="/create/saved" />}
          </ul>
        </section>
        <ul className="ll-list create-places">
          <ListRow icon={Radio} tint="people-soft" title={t('create.radio')} detail={t('create.radio.detail')} to="/create/radio" />
        </ul>
        <section className="ll-stack-s" aria-labelledby="create-elsewhere">
          <h2 id="create-elsewhere">{t('create.elsewhere')}</h2>
          <OutLinks links={links.artist} />
        </section>
      </div>
    </>
  );
}
