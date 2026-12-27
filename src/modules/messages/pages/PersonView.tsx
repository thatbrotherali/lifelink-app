import { MessageCircle, Phone, Video } from 'lucide-react';
import { ViewTransition, type ReactNode } from 'react';
import { Link } from 'react-router';
import { initials, useT, type AvatarColour } from '@/core';
import { PageHeader } from '@/ui';

/** One person: three ways to reach them, and what was said last. Used for real people and for the example. */
export function PersonView({ travel, back = '/messages', name, colour, group, tag, messageTo, voice, video, last, children }: {
  /** From travelName(). */
  travel: string;
  back?: string;
  name: string;
  colour: AvatarColour;
  group?: boolean;
  tag?: ReactNode;
  messageTo: string;
  /** Missing when a call is not possible now. An address, or what to do. */
  voice?: string | (() => void);
  video?: string | (() => void);
  last: { id: string; text: string; own: boolean }[];
  children?: ReactNode;
}) {
  const t = useT();
  const way = (Icon: typeof Phone, label: string, kind: string, go?: string | (() => void)) => {
    const inner = <><Icon size={32} aria-hidden /><span>{label}</span></>;
    if (typeof go === 'string') return <Link to={go} data-kind={kind}>{inner}</Link>;
    return <button type="button" data-kind={kind} disabled={!go} onClick={go}>{inner}</button>;
  };
  return (
    <div className="messages-person">
      <div className="messages-person__top">
        <PageHeader title={name} back={{ to: back, label: t('messages.name') }} />
        <ViewTransition name={travel} share="travel" default="none">
          <span className="messages-person__face" aria-hidden data-initials={initials(name)} data-group={group || undefined} style={{ background: `var(--avatar-${colour})` }} />
        </ViewTransition>
        {tag}
        <div className="messages-person__ways">
          {way(MessageCircle, t('messages.message'), 'message', messageTo)}
          {way(Phone, t('messages.voice'), 'voice', voice)}
          {way(Video, t('messages.video'), 'video', video)}
        </div>
      </div>
      <div className="ll-stack messages-person__rest">
        {children}
        <section aria-labelledby="person-last" className="ll-stack-s">
          <h2 id="person-last">{t('messages.person.last')}</h2>
          {last.length === 0 ? <p className="ll-muted">{t('messages.person.none')}</p> : (
            <ul className="messages-person__last">{last.map((m) => <li key={m.id} data-own={m.own || undefined}>{m.text}</li>)}</ul>
          )}
        </section>
      </div>
    </div>
  );
}
