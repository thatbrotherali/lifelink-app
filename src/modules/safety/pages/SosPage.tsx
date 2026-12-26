import { useState } from 'react';
import { useProfile, useStore, useT } from '@/core';
import { Banner, ButtonLink, Card, ListRow, PageHeader } from '@/ui';
import { History, Info, Settings, ShieldCheck } from 'lucide-react';
import { history, isOpen } from '../alert';
import { isReady, useDetails } from '../details';
import { clock } from '../message';
import { AskPanel } from '../parts/AskPanel';
import { EmergencyCall } from '../parts/EmergencyCall';
import { usePosition } from '../position';
// Loaded with this page, so that the next step never waits for a download.
import './AlertPage';
import './SafePage';
import '../safety.css';

export default function SosPage() {
  const t = useT();
  const profile = useProfile();
  const state = useDetails();
  const mine = state.status === 'ready' ? state.details : undefined;
  const ready = !!mine && isReady(mine);
  // Measured now if location was allowed before, so that it is ready when asked for. It stays here until sent.
  usePosition({ on: ready, ask: false });
  // The rest makes room for the passcode, above the keyboard.
  const [asking, setAsking] = useState(false);
  const open = useStore(history).entries.filter((e) => isOpen(e.value)).at(-1);

  return (
    <>
      <PageHeader title={t('safety.name')} />
      <div className="safety">
        <div className="ll-stack">
          <EmergencyCall brief={asking} />
          {open && !asking && (
            <Banner title={t('safety.open.title', { time: clock(open.value.startedAt) })}>
              <ButtonLink to={`/safety/alert/${encodeURIComponent(open.key)}`}>{t('safety.open.go')}</ButtonLink>
            </Banner>
          )}
          {ready && <AskPanel details={mine} test={false} onAsking={setAsking} />}
          {state.status === 'unreadable' && <Banner tone="danger" title={t('safety.unreadable.title')}>{t('safety.unreadable.body')}</Banner>}
        </div>
        <div className="ll-stack">
          {!ready && state.status !== 'loading' && (
            <Card title={t('safety.unset.title')}>
              <div className="ll-stack">
                <p>{t('safety.unset.body')}</p>
                {profile ? <div><ButtonLink to="/safety/setup" variant="primary">{t(mine ? 'safety.unset.continue' : 'safety.unset.go')}</ButtonLink></div> : <p>{t('safety.unset.welcome')}</p>}
              </div>
            </Card>
          )}
          {mine && !mine.trusted && (
            <Banner tone="warn" title={t('safety.untrusted.title')}><p>{t('safety.untrusted.body')}</p><ButtonLink to="/safety/setup">{t('safety.untrusted.go')}</ButtonLink></Banner>
          )}
          {profile && (
            <Card flush>
              <ul className="ll-list">
                {ready && <ListRow icon={ShieldCheck} title={t('safety.practice.title')} detail={t('safety.practice.row')} to="/safety/practice" />}
                {ready && <ListRow icon={Settings} title={t('safety.setup.title')} detail={t('safety.setup.row')} to="/safety/setup" />}
                {ready && <ListRow icon={History} title={t('safety.history.title')} detail={t('safety.history.row')} to="/safety/history" />}
                <ListRow icon={Info} title={t('safety.about.title')} detail={t('safety.about.row')} to="/safety/about" />
              </ul>
            </Card>
          )}
          <p className="ll-muted">{t('safety.notServices')}</p>
        </div>
      </div>
    </>
  );
}
