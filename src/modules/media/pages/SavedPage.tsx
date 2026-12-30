import { Bookmark, Trash2 } from 'lucide-react';
import { useStore, useT } from '@/core';
import { ButtonLink, EmptyState, IconButton, ListRow, PageHeader } from '@/ui';
import { Cover } from '../parts/bits';
import { saved } from '../store';
import { pathOf } from '../types';
import '../media.css';

export default function SavedPage() {
  const t = useT();
  const { status, entries } = useStore(saved);
  const list = [...entries].sort((a, b) => b.value.at.localeCompare(a.value.at));
  return (
    <>
      <PageHeader title={t('media.saved')} intro={t('media.saved.intro')} back={{ to: '/media', label: t('media.name') }} />
      <div className="ll-stack media">
        {status === 'ready' && !list.length && <EmptyState icon={Bookmark} title={t('media.saved.none')} action={<ButtonLink to="/media">{t('media.gone.go')}</ButtonLink>}><p>{t('media.saved.how')}</p></EmptyState>}
        {list.length > 0 && (
          <ul className="ll-list media-list media-saved">
            {list.map(({ key, value: i }) => (
              <li key={key}>
                <ul className="ll-list"><ListRow start={<span className="media-thumb"><Cover item={i} /></span>} title={i.title} detail={[t(`media.kind.${i.kind}.one`), i.maker].filter(Boolean).join(', ')} to={pathOf(i)} /></ul>
                <IconButton icon={Trash2} label={t('media.saved.remove', { title: i.title })} onClick={() => void saved.delete(key)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}
