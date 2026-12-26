import { ExternalLink, Phone, Star } from 'lucide-react';
import { useState } from 'react';
import { useStore, useT } from '@/core';
import { Button, LeaveDialog, Tag, useToast } from '@/ui';
import { kept, telephone, type Service } from '../places';

/** One organisation: call it, visit it, or keep it. */
export function ServiceCard({ service: s, country }: { service: Service; country: string }) {
  const t = useT();
  const toast = useToast();
  const [leaving, setLeaving] = useState(false);
  const key = `${country}/${s.id}`;
  const { entries } = useStore(kept);
  const isKept = entries.some((e) => e.key === key);
  const keep = () => void (isKept ? kept.delete(key) : kept.put(key, { ...s, country })).catch(() => toast(t('services.failed')));
  return (
    <li className="services-card">
      <div className="services-card__text">
        <h3>{s.name}</h3>
        <p>{s.about}</p>
        {s.kind !== 'government' && <Tag>{t(`services.kind.${s.kind}`)}</Tag>}
      </div>
      <div className="services-card__do">
        {s.phone && (
          <a className="ll-button ll-button--primary" href={telephone(s.phone)}>
            <Phone size={20} aria-hidden /><span>{t('services.call', { phone: s.phone })}<span className="ll-visually-hidden"> {s.name}</span></span>
          </a>
        )}
        <Button icon={ExternalLink} onClick={() => setLeaving(true)}>{t('services.site')}<span className="ll-visually-hidden"> {s.name}</span></Button>
        <Button variant="quiet" icon={Star} aria-pressed={isKept} className={isKept ? 'services-kept' : undefined} onClick={keep}>{t(isKept ? 'services.isKept' : 'services.keep')}<span className="ll-visually-hidden"> {s.name}</span></Button>
      </div>
      {s.phone && s.phoneFor && <p className="ll-muted ll-small">{t('services.phoneFor', { what: s.phoneFor })}</p>}
      {leaving && <LeaveDialog url={s.url} provider={s.name} onClose={() => setLeaving(false)} />}
    </li>
  );
}
