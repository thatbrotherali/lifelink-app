import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useT } from '@/core';
import { Button, Dialog, EmptyState, IconButton, PageHeader } from '@/ui';
import { HardDriveDownload } from 'lucide-react';
import { megabytes } from '../format';
import { allTracks } from '../music/catalogue';
import { removeAllSaved, removeSaved } from '../music/saved';
import { useMusic } from '../parts/MusicParts';
import '../create.css';

export default function SavedPage() {
  const t = useT();
  const { saved } = useMusic();
  const [asking, setAsking] = useState(false);
  const list = allTracks.filter((x) => saved?.has(x.id));
  const total = list.reduce((n, x) => n + saved!.get(x.id)!, 0);
  return (
    <>
      <PageHeader title={t('create.saved')} intro={list.length ? t('create.saved.detail', { count: list.length, size: megabytes(total) }) : undefined} back={{ to: '/create/listen', label: t('create.listen') }} />
      {saved && list.length === 0 && <EmptyState icon={HardDriveDownload} title={t('create.saved.none')}><p>{t('create.saved.noneDetail')}</p></EmptyState>}
      {list.length > 0 && (
        <div className="ll-stack ll-measure">
          <ul className="ll-list create-places">
            {list.map((x) => (
              <li key={x.id} className="create-saved">
                <span><strong>{x.title}</strong><span className="ll-muted ll-small">{megabytes(saved!.get(x.id)!)}</span></span>
                <IconButton icon={Trash2} label={t('create.saved.remove', { title: x.title })} onClick={() => void removeSaved([x])} />
              </li>
            ))}
          </ul>
          <div><Button variant="danger" icon={Trash2} onClick={() => setAsking(true)}>{t('create.saved.removeAll', { size: megabytes(total) })}</Button></div>
          <p className="ll-muted ll-small">{t('create.saved.note')}</p>
        </div>
      )}
      {asking && (
        <Dialog
          title={t('create.saved.askTitle')} onClose={() => setAsking(false)}
          actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => { setAsking(false); void removeAllSaved(); }}>{t('create.saved.confirm')}</Button></>}
        >
          <p>{t('create.saved.askBody')}</p>
        </Dialog>
      )}
    </>
  );
}
