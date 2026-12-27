import { LockKeyhole, MessagesSquare, MonitorSmartphone, Phone, UserCheck } from 'lucide-react';
import type { ReactNode } from 'react';
import { useLocation, useSearchParams } from 'react-router';
import { useCircle, useT, useVaultStatus, type CirclePerson } from '@/core';
import { Avatar, Banner, Button, ButtonLink, Card, DemoTag, EmptyState, ListRow, VaultGate } from '@/ui';
import { EXAMPLES } from './examples';
import { connection, phase, type Phase } from './connection';
import { MAX_FILE_MB } from './lib/limits';
import { parseServer } from './lib/address';
import { errorCode, type ErrorCode } from './lib/errors';
import { useValue } from './lib/observable';
import type { Messaging } from './live/messaging';
import { PeopleRing } from './pages/PeopleRing';
import './messages.css';

/** The server this copy of the app was built for, if any. */
export function builtInServer() {
  try {
    return parseServer(import.meta.env.VITE_LIFELINK_SERVER ?? '');
  } catch {
    return undefined;
  }
}

export function useErrorText() {
  const t = useT();
  return (error: unknown): string => {
    const code: ErrorCode = typeof error === 'string' ? (error as ErrorCode) : errorCode(error);
    return t(`messages.error.${code}`, { size: MAX_FILE_MB });
  };
}

/**
 * Shows its children only while messaging runs, and otherwise says why it does not and what to do.
 * `header` is for a page whose own heading comes with its children.
 */
export function Gate({ header, children }: { header?: ReactNode; children: (messaging: Messaging) => ReactNode }) {
  const p = useValue(phase);
  if (p.is === 'open') return children(p.messaging);
  return <>{header}<NotOpen phase={p} /></>;
}

function NotOpen({ phase: p }: { phase: Phase }) {
  const t = useT();
  const errorText = useErrorText();
  const vault = useVaultStatus();
  switch (p.is) {
    case 'none':
      return <NotConnected note={p.note} />;
    case 'locked':
      // Between unlocking and opening there is a moment in which both are true.
      if (vault === 'unlocked') break;
      return (
        <div className="ll-stack">
          <VaultGate><span /></VaultGate>
          <p className="ll-row ll-muted ll-small"><LockKeyhole size={18} aria-hidden /><span>{t('messages.locked')}</span></p>
        </div>
      );
    case 'elsewhere':
      return (
        <EmptyState
          icon={MonitorSmartphone}
          title={t('messages.elsewhere.title')}
          action={vault === 'unlocked' && <Button variant="primary" onClick={() => void connection.useHere()}>{t('messages.elsewhere.use')}</Button>}
        >
          <p>{t('messages.elsewhere.body')}</p>
        </EmptyState>
      );
    case 'failed':
      return (
        <Banner tone="warn" title={t('messages.failed.title')} live>
          <p>{errorText(p.code)}</p>
          <div className="ll-row">
            <Button variant="primary" onClick={() => void connection.retry()}>{t('common.tryAgain')}</Button>
            <ButtonLink to="/messages/account">{t('messages.account')}</ButtonLink>
          </div>
        </Banner>
      );
  }
  return (
    <div className="ll-stack-s" role="status">
      <p>{t('messages.opening')}</p>
      <p className="ll-muted ll-small messages-slow">{t('messages.openingSlow')}</p>
    </div>
  );
}

/** Nobody is here yet. The ring shows where people will be, and the made-up ones only when the member asks. */
function NotConnected({ note }: { note?: 'ended' | 'reset' }) {
  const t = useT();
  const server = builtInServer();
  const [search, setSearch] = useSearchParams();
  // Other pages that need a server say only why it is missing.
  const front = useLocation().pathname === '/messages';
  const example = search.has('example');
  const circle = useCircle();
  const mine = circle.status === 'open' ? circle.people : [];
  const show = (on: boolean) => setSearch(on ? { example: '1' } : {}, { replace: true });
  const people = Object.entries(EXAMPLES).map(([id, e]): CirclePerson => ({ id, name: t(`messages.example.${id}`), to: `/messages/example/${id}`, demo: true, ...e }));
  return (
    <div className="messages-none">
      {front && <section className="messages-ring" aria-label={t('messages.ring')}>
        {example && <div className="messages-ring__note"><DemoTag /><p>{t('messages.example.these')}</p></div>}
        <PeopleRing people={example ? people : mine} addTo="/messages/contact/new" />
        {(example || mine.length === 0) && <Button variant="quiet" onClick={() => show(!example)}>{t(example ? 'messages.example.hide' : 'messages.example')}</Button>}
      </section>}
      <div className="ll-stack">
        {front && !example && mine.length === 0 && <p>{t('messages.contact.first')}</p>}
        {front && !example && mine.length > 6 && <Card flush><ul className="ll-list">{mine.map((p) => <ListRow key={p.id} start={<Avatar name={p.name} colour={p.colour} />} title={p.name} to={p.to} />)}</ul></Card>}
        {note && <Banner tone="warn" live>{t(`messages.none.${note}`)}</Banner>}
        <Card title={t('messages.none.title')}>
          <div className="ll-stack">
            <p>{server ? t('messages.none.bodyServer', { host: server.host }) : t('messages.none.body')}</p>
            <div><ButtonLink to="/messages/connect" variant={front ? 'secondary' : 'primary'}>{t('messages.none.connect')}</ButtonLink></div>
          </div>
        </Card>
        <ul className="messages-what">
          <li><MessagesSquare size={22} aria-hidden /><span>{t('messages.none.chat')}</span></li>
          <li><Phone size={22} aria-hidden /><span>{t('messages.none.call')}</span></li>
          <li><UserCheck size={22} aria-hidden /><span>{t('messages.none.choose')}</span></li>
        </ul>
      </div>
    </div>
  );
}
