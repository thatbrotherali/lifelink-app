import { Bookmark, Check, ExternalLink, NotebookPen, SearchX, Trash2, Undo2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useParams } from 'react-router';
import { formatDate, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, EmptyState, Listen, PageHeader, useToast } from '@/ui';
import { destinationOf, findItem } from '../adapters';
import { useLoaded, useNotices, useProgressOf, useSaving } from '../parts/hooks';
import { ItemFacts } from '../parts/Items';
import { LeaveDialog } from '../parts/LeaveDialog';
import { notesPath } from '../paths';
import { markOpened, remove, save, setFinished, statusOf } from '../progress';
import type { Destination, ItemRef, LearningItem } from '../types';
import '../learn.css';

export default function ItemPage() {
  const t = useT();
  const ref: ItemRef = `link:${useParams().id ?? ''}`;
  const load = useCallback(async () => ({ item: await findItem(ref), to: await destinationOf(ref) }), [ref]);
  const loaded = useLoaded(load);
  const back = { to: '/learn/find', label: t('learn.find') };
  if (!loaded) return null;
  if (!loaded.item || loaded.to?.type !== 'external')
    return (
      <>
        <PageHeader title={t('learn.name')} back={back} />
        <EmptyState icon={SearchX} title={t('learn.item.missing')}><p>{t('learn.item.missingDetail')}</p></EmptyState>
      </>
    );
  return <Item item={loaded.item} to={loaded.to} back={back} />;
}

function Item({ item, to, back }: { item: LearningItem; to: Extract<Destination, { type: 'external' }>; back: { to: string; label: string } }) {
  const t = useT();
  const toast = useToast();
  const saving = useSaving();
  const notices = useNotices(item.notices);
  const { ready, progress: mine } = useProgressOf(item.ref);
  const [leaving, setLeaving] = useState(false);
  const status = statusOf(mine);
  return (
    <>
      <PageHeader title={item.title} intro={item.summary} back={back} />
      <div className="learn-page">
        <div className="learn-page__main ll-stack">
          {notices.map((n) => <Banner key={n.id} tone="warn">{n.text}</Banner>)}
          <section aria-labelledby="learn-outcomes" className="learn-outcomes">
            <h2 id="learn-outcomes">{t('learn.item.outcomes')}</h2>
            <ul>{item.outcomes.map((o) => <li key={o}>{o}</li>)}</ul>
            {item.evidence === 'listing' && <p className="ll-muted ll-small">{t('learn.item.listing')}</p>}
          </section>
          <div className="learn-actions">
            <Button variant="primary" icon={ExternalLink} onClick={() => setLeaving(true)}>{t('learn.item.open')}</Button>
            {ready && !status && <Button icon={Bookmark} onClick={() => void saving(save(item.ref, item.title))}>{t('learn.item.save')}</Button>}
            {ready && status && status !== 'finished' && (
              <Button icon={Check} onClick={() => void saving(setFinished(item.ref, item.title, true))}>{t('learn.item.finish')}</Button>
            )}
            {status === 'finished' && (
              <Button icon={Undo2} onClick={() => void saving(setFinished(item.ref, item.title, false))}>{t('learn.item.unfinish')}</Button>
            )}
          </div>
          <p role="status" className="learn-status">
            {status === 'finished' && t('learn.status.finishedOutside', { date: formatDate(mine!.finishedAt!) })}
            {status === 'started' && t('learn.status.startedOutside', { date: formatDate(mine!.startedAt!) })}
            {status === 'saved' && t('learn.status.saved', { date: formatDate(mine!.savedAt!) })}
          </p>
          <div className="learn-actions learn-actions--quiet">
            <Listen parts={() => [item.title, item.summary, t('learn.item.outcomes'), ...item.outcomes]} />
            <ButtonLink variant="quiet" icon={NotebookPen} to={notesPath(item.ref)}>{t('learn.item.notes')}</ButtonLink>
            {status && (
              <Button
                variant="quiet"
                icon={Trash2}
                onClick={() => void saving(remove(item.ref)).then((ok) => ok && toast(t('learn.item.removed')))}
              >
                {t('learn.item.remove')}
              </Button>
            )}
          </div>
        </div>
        <Card title={t('learn.item.facts')}><ItemFacts item={item} /></Card>
      </div>
      {leaving && (
        <LeaveDialog
          url={to.url}
          provider={to.provider}
          notices={item.notices}
          onClose={() => setLeaving(false)}
          onLeave={() => void saving(markOpened(item.ref, item.title))}
        />
      )}
    </>
  );
}
