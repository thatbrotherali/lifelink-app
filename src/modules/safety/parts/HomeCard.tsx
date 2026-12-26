import { useStore, useT } from '@/core';
import { ButtonLink, Card } from '@/ui';
import { history, isOpen } from '../alert';
import { clock } from '../message';
import '../safety.css';

/** Only while a real alert is open. Not in quiet mode: someone else may be looking at this screen. */
export default function HomeCard() {
  const t = useT();
  const open = useStore(history).entries.filter((e) => isOpen(e.value) && !e.value.quiet).at(-1);
  if (!open) return null;
  return (
    <Card title={t('safety.home.title')} className="safety-home">
      <div className="ll-stack">
        <p>{t('safety.home.body', { time: clock(open.value.startedAt) })}</p>
        <div><ButtonLink to={`/safety/alert/${encodeURIComponent(open.key)}`}>{t('safety.home.open')}</ButtonLink></div>
      </div>
    </Card>
  );
}
