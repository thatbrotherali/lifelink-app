import { UserMinus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useT } from '@/core';
import { Avatar, Banner, Button, Card, Dialog, EmptyState, IconButton, ListRow, PageHeader, Tag, useToast } from '@/ui';
import { MessagesSquare } from 'lucide-react';
import { Gate, useErrorText } from '../common';
import { colourOf } from '../lib/colour';
import { useValue } from '../lib/observable';
import type { Trust } from '../live/keys';
import type { Messaging } from '../live/messaging';
import type { Conversation } from '../live/model';
import { PersonField } from './PersonField';

export default function DetailsPage() {
  const t = useT();
  const { roomId = '' } = useParams();
  return (
    <>
      <PageHeader title={t('messages.details.title')} back={{ to: `/messages/chat/${encodeURIComponent(roomId)}`, label: t('messages.details.back') }} />
      <Gate>{(messaging) => <Details messaging={messaging} roomId={roomId} />}</Gate>
    </>
  );
}

function Details({ messaging, roomId }: { messaging: Messaging; roomId: string }) {
  const t = useT();
  const toast = useToast();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const version = useValue(messaging.version);
  const c = useMemo(() => messaging.find(roomId), [messaging, roomId, version]);
  const [asking, setAsking] = useState<'leave' | 'block' | { remove: string; name: string }>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  if (!c) return <EmptyState icon={MessagesSquare} title={t('messages.chat.missing')}><p>{t('messages.chat.missingBody')}</p></EmptyState>;
  const leads = c.group && messaging.leads(roomId);
  const run = async (work: () => Promise<void>, done: string, away: boolean) => {
    setBusy(true);
    setError(undefined);
    try {
      await work();
      setAsking(undefined);
      toast(done);
      if (away) await navigate('/messages', { replace: true });
    } catch (e) {
      setError(errorText(e));
    }
    setBusy(false);
  };
  const confirm = () => {
    if (asking === 'leave') return run(() => messaging.leave(roomId), t('messages.details.left'), true);
    if (asking === 'block') return run(() => messaging.block(c.other!.id), t('messages.request.blocked'), true);
    if (asking) return run(() => messaging.takeOut(roomId, asking.remove), t('common.done'), false);
    return undefined;
  };
  return (
    <div className="ll-stack ll-measure">
      <Card title={c.name || t('messages.somebody')} action={<Tag tone={c.encrypted ? 'ok' : 'demo'}>{t(c.encrypted ? 'messages.chat.encrypted' : 'messages.chat.notEncrypted')}</Tag>}>
        {c.purpose && <p>{c.purpose}</p>}
      </Card>
      {c.other && c.other.state !== 'gone' && c.encrypted && <Identity messaging={messaging} roomId={roomId} other={c.other} version={version} />}
      <Card flush title={t('messages.details.people')} className="messages-listcard">
        <ul className="ll-list">
          {messaging.members(roomId).map((m) => (
            <ListRow
              key={m.id} start={<Avatar name={m.name} colour={colourOf(m.id)} />} title={m.name} detail={m.id}
              end={
                <>
                  {m.me && <Tag>{t('messages.details.youTag')}</Tag>}
                  {m.invited && <Tag>{t('messages.details.invited')}</Tag>}
                  {leads && !m.me && <IconButton icon={UserMinus} label={t('messages.details.remove', { name: m.name })} onClick={() => setAsking({ remove: m.id, name: m.name })} />}
                </>
              }
            />
          ))}
        </ul>
      </Card>
      {leads && (
        <Card title={t('messages.details.invite')}>
          <div className="ll-stack">
            <p className="ll-muted">{t('messages.details.newcomers')}</p>
            <PersonField messaging={messaging} action={t('messages.details.inviteAction')} onFound={async (p) => { await messaging.invite(roomId, p.id); toast(t('messages.details.invitedToast')); }} />
          </div>
        </Card>
      )}
      <div className="ll-row">
        <Button variant="danger" onClick={() => setAsking('leave')}>{t(c.group ? 'messages.details.leaveGroup' : 'messages.details.leave')}</Button>
        {c.other && <Button variant="danger" onClick={() => setAsking('block')}>{t('messages.details.block', { name: c.other.name })}</Button>}
      </div>
      {asking && (
        <Dialog
          title={asking === 'leave' ? t(c.group ? 'messages.details.leaveGroup' : 'messages.details.leave') : asking === 'block' ? t('messages.details.block', { name: c.other?.name ?? '' }) : t('messages.details.remove', { name: asking.name })}
          onClose={() => setAsking(undefined)}
          actions={
            <>
              <Button onClick={() => setAsking(undefined)}>{t('common.cancel')}</Button>
              <Button variant="danger" disabled={busy} onClick={() => void confirm()}>
                {asking === 'leave' ? t('messages.details.leaveAction') : asking === 'block' ? t('messages.details.blockAction') : t('messages.state.discard')}
              </Button>
            </>
          }
        >
          {typeof asking === 'string' && <p>{t(`messages.details.${asking}Body`)}</p>}
          {error && <Banner tone="danger" live>{error}</Banner>}
        </Dialog>
      )}
    </div>
  );
}

function Identity({ messaging, roomId, other, version }: { messaging: Messaging; roomId: string; other: NonNullable<Conversation['other']>; version: number }) {
  const t = useT();
  const [trust, setTrust] = useState<Trust>();
  const [error, setError] = useState(false);
  const comparing = useValue(messaging.keys.comparison);
  useEffect(() => {
    let live = true;
    messaging.keys.trust(other.id).then((x) => live && setTrust(x), () => undefined);
    return () => { live = false; };
  }, [messaging, other.id, version, comparing]);
  return (
    <Card title={t('messages.details.safety')}>
      <div className="ll-stack">
        {trust?.verified ? <Banner tone="ok">{t('messages.details.verified', { name: other.name })}</Banner> : <p>{t('messages.details.safetyBody', { name: other.name })}</p>}
        {error && <Banner tone="warn" live>{t('messages.details.compareFailed', { name: other.name })}</Banner>}
        {!trust?.verified && (
          <div>
            <Button onClick={() => { setError(false); messaging.keys.compareWith(other.id, roomId).catch(() => setError(true)); }}>{t('messages.details.compare')}</Button>
          </div>
        )}
      </div>
    </Card>
  );
}
