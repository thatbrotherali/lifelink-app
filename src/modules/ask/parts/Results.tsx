import { PhoneCall } from 'lucide-react';
import { useEmergencyNumber, useT, type Findable, type Found, type Need, type Urgency } from '@/core';
import { Banner, ButtonLink, Card, Choice, ListRow, type IconType, type Tint } from '@/ui';
import '../ask.css';

/** The sign and colour of the part of LifeLink an address belongs to. The shell knows them. */
export type LookOf = (to: string) => { icon?: IconType; tint?: Tint };
const telephone = (n: string) => `tel:${n.replace(/[^\d+*#]/g, '').replaceAll('#', '%23')}`;

/** Whom to call now. Numbers come only from LifeLink's own list. The first is the one filled button. */
export function Calls({ calls, quiet }: { calls: Findable[]; quiet?: boolean }) {
  const t = useT();
  if (!calls.length) return null;
  return (
    <ul className="ask-calls" aria-label={t('ask.calls')}>
      {calls.map((c, i) => (
        <li key={c.title}>
          <p><strong>{c.title}</strong><span>{c.detail}</span>{c.callFor && <span>{t('ask.callFor', { what: c.callFor })}</span>}</p>
          <a className={`ll-button ll-button--${i === 0 && !quiet ? 'primary' : 'secondary'}`} href={telephone(c.call!)}>
            <PhoneCall size={22} aria-hidden /><span>{t('ask.urgent.call', { number: c.call! })}<span className="ll-visually-hidden"> {c.title}</span></span>
          </a>
        </li>
      ))}
    </ul>
  );
}
export function Rows({ rows, look }: { rows: Findable[]; look: LookOf }) {
  return rows.length ? <Card flush><ul className="ll-list">{rows.map((l) => <ListRow key={l.to + l.title} {...look(l.to)} title={l.title} detail={l.detail} to={l.to} />)}</ul></Card> : null;
}
/** Better than rows that do not fit. */
export function Topics({ found }: { found: Found }) {
  return <ul className="ll-choices">{found.topics.map((x) => <Choice key={x.to} tint="help-soft" title={x.title} to={x.to} />)}</ul>;
}
export function Urgent({ needs, kind }: { needs?: Need[]; kind?: Urgency }) {
  const t = useT();
  const number = useEmergencyNumber() ?? '112';
  return (
    <Banner tone="danger" title={t(kind === 'life' || kind === 'self' ? `ask.urgent.${kind}` : 'ask.urgent')}>
      <p>{t(kind === 'life' || kind === 'self' ? `ask.urgent.${kind}.body` : 'ask.urgent.body', { number })}</p>
      <div className="ll-row">
        <a className="ll-button ll-button--danger" href={telephone(number)}><PhoneCall size={20} aria-hidden />{t('ask.urgent.call', { number })}</a>
        {kind !== 'self' && <ButtonLink to="/safety">{t('app.sos')}</ButtonLink>}
        {kind !== 'life' && <ButtonLink to={needs?.includes('safety') ? '/services/events/support' : '/services/topic/health'}>{t('ask.urgent.talk')}</ButtonLink>}
      </div>
    </Banner>
  );
}
