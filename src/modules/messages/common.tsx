import { LockKeyhole, MessagesSquare, MonitorSmartphone, Phone, UserCheck, UserRound } from 'lucide-react';
import type { ReactNode } from 'react';
import { useT, useVaultStatus } from '@/core';
import { Banner, Button, ButtonLink, Card, DemoTag, EmptyState, ListRow, VaultGate } from '@/ui';
import { connection, phase, type Phase } from './connection';
import { MAX_FILE_MB } from './lib/limits';
import { parseServer } from './lib/address';
import { errorCode, type ErrorCode } from './lib/errors';
import { useValue } from './lib/observable';
import type { Messaging } from './live/messaging';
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

function NotConnected({ note }: { note?: 'ended' | 'reset' }) {
  const t = useT();
  const server = builtInServer();
  return (
    <div className="messages-none">
      <div className="ll-stack">
        {note && <Banner tone="warn" live>{t(`messages.none.${note}`)}</Banner>}
        <Card variant="plate" title={t('messages.none.title')}>
          <div className="ll-stack">
            <p>{server ? t('messages.none.bodyServer', { host: server.host }) : t('messages.none.body')}</p>
            {!server && <p>{t('messages.none.tester')}</p>}
            <div><ButtonLink to="/messages/connect" variant={server ? 'primary' : 'secondary'}>{t('messages.none.connect')}</ButtonLink></div>
          </div>
        </Card>
      </div>
      <Card flush title={t('messages.none.what')} className="messages-what">
        <ul className="ll-list">
          <ListRow icon={UserRound} tint="people" title={t('messages.example')} detail={t('messages.example.row')} end={<DemoTag />} to="/messages/example/ben" />
          <ListRow icon={MessagesSquare} title={t('messages.none.chat.title')} detail={t('messages.none.chat.detail')} />
          <ListRow icon={Phone} title={t('messages.none.call.title')} detail={t('messages.none.call.detail')} />
          <ListRow icon={UserCheck} title={t('messages.none.choose.title')} detail={t('messages.none.choose.detail')} />
        </ul>
      </Card>
    </div>
  );
}
