import { CalendarDays, MapPin, Phone } from 'lucide-react';
import type { ReactNode } from 'react';
import { useT } from '@/core';
import type { IconType } from '@/ui';
import type { Content } from '../items';
import { eventTime } from '../words';

/** The contents of any item, as plain text. Polls add their own options and results. */
export function Fields({ content: c }: { content: Content }) {
  const t = useT();
  const fact = (Icon: IconType, label: string, value: string | undefined): ReactNode =>
    value && <div key={label}><dt><Icon size={20} aria-hidden /><span className="ll-visually-hidden">{label}</span></dt><dd>{value}</dd></div>;
  return (
    <div className="ll-stack community-fields">
      {(c.kind === 'event' || (c.kind === 'offer' && (c.when || c.place || c.contact))) && (
        <dl className="community-facts">
          {c.kind === 'event' ? fact(CalendarDays, t('community.field.start'), eventTime(t, c)) : fact(CalendarDays, t('community.field.when'), c.when)}
          {fact(MapPin, t('community.field.place'), c.place)}
          {c.kind === 'offer' && fact(Phone, t('community.field.contact'), c.contact)}
        </dl>
      )}
      {c.details && <p className="community-text">{c.details}</p>}
      {c.kind === 'proposal' && (
        <div className="community-points">
          {(['pros', 'cons', 'questions'] as const).map((k) => (
            <section key={k} data-kind={k}>
              <h2>{t(`community.field.${k}`)}</h2>
              {c[k].length ? <ul>{c[k].map((x, i) => <li key={i}>{x}</li>)}</ul> : <p className="ll-muted">{t('community.proposal.none')}</p>}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
