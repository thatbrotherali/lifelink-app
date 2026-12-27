import { useMemo } from 'react';
import { useParams } from 'react-router';
import { useT } from '@/core';
import { ButtonLink, PageHeader, useToast } from '@/ui';
import { travelName } from '../circle';
import { Gate, useErrorText } from '../common';
import { colourOf } from '../lib/colour';
import { useValue } from '../lib/observable';
import type { Messaging } from '../live/messaging';
import { PersonView } from './PersonView';
import { itemText } from './preview';

export default function PersonPage() {
  const t = useT();
  const { roomId = '' } = useParams();
  return <Gate header={<PageHeader title={t('messages.name')} back={{ to: '/messages', label: t('messages.name') }} />}>{(messaging) => <Person key={roomId} messaging={messaging} roomId={roomId} />}</Gate>;
}

function Person({ messaging, roomId }: { messaging: Messaging; roomId: string }) {
  const t = useT();
  const toast = useToast();
  const errorText = useErrorText();
  const version = useValue(messaging.version);
  const c = useMemo(() => messaging.find(roomId), [messaging, roomId, version]);
  const last = useMemo(
    () => messaging.items(roomId).filter((i) => i.is !== 'notice').slice(-3).map((i) => ({ id: i.id, own: i.own, text: itemText(t, i) })).filter((m) => m.text),
    [messaging, roomId, version, t],
  );
  if (!c) return <><PageHeader title={t('messages.person.missing')} back={{ to: '/messages', label: t('messages.name') }} /><ButtonLink to="/messages">{t('messages.home.open')}</ButtonLink></>;
  const name = c.name || t('messages.somebody');
  const canCall = c.encrypted && c.other?.state === 'here';
  const call = (video: boolean) => () => void messaging.calls.place(roomId, video).catch((e: unknown) => toast(errorText(e)));
  return (
    <PersonView
      travel={travelName(roomId)} name={name} colour={colourOf(c.other?.id ?? c.id)} group={c.group} last={last}
      messageTo={`/messages/chat/${encodeURIComponent(roomId)}`} voice={canCall ? call(false) : undefined} video={canCall ? call(true) : undefined}
    >
      {!canCall && <p className="ll-muted">{t(c.group ? 'messages.person.group' : 'messages.person.wait', { name })}</p>}
    </PersonView>
  );
}
