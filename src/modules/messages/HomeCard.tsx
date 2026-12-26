import { useT } from '@/core';
import { ButtonLink, Card } from '@/ui';
import { summary } from './connection';
import { useValue } from './lib/observable';

/** Only while messaging runs; before that there is nothing true to say. */
export default function HomeCard() {
  const t = useT();
  const now = useValue(summary);
  if (!now) return null;
  const lines = [
    now.requests > 0 && t('messages.home.requests', { count: now.requests }),
    now.unread > 0 && t('messages.home.unread', { count: now.unread }),
  ].filter(Boolean) as string[];
  return (
    <Card title={t('messages.name')}>
      <div className="ll-stack">
        {lines.length > 0 ? lines.map((l) => <p key={l}>{l}</p>) : <p className="ll-muted">{t('messages.home.none')}</p>}
        <div><ButtonLink to="/messages">{t('messages.home.open')}</ButtonLink></div>
      </div>
    </Card>
  );
}
