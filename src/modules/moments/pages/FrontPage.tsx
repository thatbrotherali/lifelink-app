import { CalendarHeart, FolderInput, ListChecks, PenLine, Radio } from 'lucide-react';
import { useState } from 'react';
import { useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, EmptyState, ListRow, PageHeader, SegmentedControl, useToast } from '@/ui';
import { MomentCard } from '../parts/Card';
import { addExamples, moments, removeExamples, replies } from '../store';
import '../moments.css';

const MONTH = 30 * 86_400_000;

/** Newest first, thirty days, and then it ends. Nothing is added while it is open. */
export default function FrontPage() {
  const t = useT();
  const toast = useToast();
  const { status, entries } = useStore(moments);
  const answers = useStore(replies).entries;
  const [only, setOnly] = useState<'all' | 'help'>('all');
  const [back, setBack] = useState(0);
  const [opened] = useState(() => Date.now());
  const all = entries.map((e) => e.value).filter((m) => only === 'all' || m.copy.kind === 'need' || m.copy.kind === 'offer').sort((a, b) => b.copy.at.localeCompare(a.copy.at));
  const age = (at: string) => opened - new Date(at).getTime();
  const shown = all.filter((m) => age(m.copy.at) < (back + 1) * MONTH && (back === 0 || age(m.copy.at) >= back * MONTH));
  const older = all.some((m) => age(m.copy.at) >= (back + 1) * MONTH);
  const attempt = (work: Promise<void>) => void work.catch(() => toast(t('moments.failed')));
  return (
    <>
      <PageHeader title={t('moments.name')}><div className="ll-row"><ButtonLink variant="primary" icon={PenLine} to="/moments/new">{t('moments.new')}</ButtonLink></div></PageHeader>
      <div className="moments">
        <div className="ll-stack">
          {entries.some((e) => e.value.demo) && <Banner tone="warn" title={t('moments.demo.on')}><Button onClick={() => attempt(removeExamples())}>{t('moments.demo.remove')}</Button></Banner>}
          {status === 'ready' && !entries.length ? (
            <EmptyState icon={CalendarHeart} title={t('moments.empty')} action={<Button onClick={() => attempt(addExamples(t))}>{t('moments.demo.show')}</Button>}><p>{t('moments.empty.body')}</p></EmptyState>
          ) : (
            <>
              <SegmentedControl label={t('moments.show')} value={only} onChange={(v) => { setOnly(v); setBack(0); }} options={[{ value: 'all', label: t('moments.show.all') }, { value: 'help', label: t('moments.show.help') }]} />
              {shown.map((m) => <MomentCard key={m.copy.id} moment={m} replies={answers.filter((r) => r.value.moment === m.copy.id).length} />)}
              <div className="moments-end"><strong>{t(back ? 'moments.end.earlier' : 'moments.end')}</strong><span>{t('moments.end.body')}</span></div>
              <div className="ll-row">
                {back > 0 && <Button onClick={() => { setBack(0); window.scrollTo(0, 0); }}>{t('moments.newest')}</Button>}
                {older && <Button onClick={() => { setBack(back + 1); window.scrollTo(0, 0); }}>{t('moments.earlier')}</Button>}
              </div>
            </>
          )}
        </div>
        <div className="ll-stack">
          <ul className="ll-list moments-list">
            <ListRow icon={FolderInput} tint="people-soft" title={t('moments.open')} detail={t('moments.open.detail')} to="/moments/open" />
            <ListRow icon={Radio} tint="news-soft" title={t('moments.follow')} detail={t('moments.follow.intro')} to="/moments/follow" />
            <ListRow icon={CalendarHeart} tint="health-soft" title={t('moments.memories')} detail={t('moments.memories.detail')} to="/moments/memories" />
            <ListRow icon={ListChecks} tint="learn-soft" title={t('moments.lists')} detail={t('moments.lists.detail')} to="/moments/lists" />
          </ul>
          <p className="ll-muted">{t('moments.promise')}</p>
        </div>
      </div>
    </>
  );
}
