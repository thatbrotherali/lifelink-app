import { PhoneOff } from 'lucide-react';
import { Link, useParams } from 'react-router';
import { initials, useProfile, useT } from '@/core';
import { DemoTag, PageHeader } from '@/ui';
import { EXAMPLES } from '../examples';
import '../messages.css';

/** What a video call looks like. No camera, microphone or connection is used. */
export default function ExampleCallPage() {
  const t = useT();
  const me = useProfile()!;
  const { id = '' } = useParams();
  const person = EXAMPLES[id];
  const back = { to: `/messages/example/${person ? id : 'ben'}`, label: t('messages.name') };
  if (!person) return <PageHeader title={t('messages.example.gone')} back={back} />;
  const name = t(`messages.example.${id}`);
  const others = person.group ? ['ben', 'lena', 'chidi'] : [id];
  const tiles = [...others.map((o) => ({ name: t(`messages.example.${o}`), colour: EXAMPLES[o]!.colour, own: false })), { name: me.name, colour: me.colour, own: true }];
  return (
    <div className="messages-example-call">
      <PageHeader title={name} intro={t('messages.example.calling')} back={back} actions={<DemoTag />} />
      <ul data-count={tiles.length}>
        {tiles.map((x) => (
          <li key={x.name + String(x.own)} style={{ background: `var(--avatar-${x.colour})` }}>
            <span className="messages-example-call__face" aria-hidden data-initials={initials(x.name)} />
            <span className="messages-example-call__name">{x.own ? t('messages.example.you') : x.name.split(' ')[0]}</span>
          </li>
        ))}
      </ul>
      <p>{t('messages.example.callNote')}</p>
      <Link to={back.to} className="messages-example-call__end"><PhoneOff size={28} aria-hidden />{t('messages.example.end')}</Link>
    </div>
  );
}
