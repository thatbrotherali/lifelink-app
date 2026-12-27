import { ExternalLink, LocateFixed, Map as MapIcon, Phone } from 'lucide-react';
import { useState } from 'react';
import { formatNumber, useT } from '@/core';
import { Banner, Button, Dialog, LeaveDialog, PageHeader, Select } from '@/ui';
import { platform } from '@/platform';
import { findNear, NEAR_KINDS, type NearKind, type NearPlace } from '../near';
import { telephone } from '../places';
import sources from '../sources.json';
import '../services.css';

export default function NearPage() {
  const t = useT();
  const [asking, setAsking] = useState(false);
  const [state, setState] = useState<'start' | 'locating' | 'searching' | 'denied' | 'failed' | 'offline' | NearPlace[]>('start');
  const [kind, setKind] = useState<NearKind | 'all'>('all');
  const [going, setGoing] = useState<{ url: string; name: string }>();
  const search = async () => {
    setAsking(false);
    if (!platform.network.isOnline()) return setState('offline');
    setState('locating');
    const r = await platform.geolocation.getCurrent({ highAccuracy: false });
    if (!r.ok) return setState(r.reason === 'denied' ? 'denied' : 'failed');
    setState('searching');
    try {
      setState(await findNear(r.position.latitude, r.position.longitude));
    } catch {
      setState('failed');
    }
  };
  const list = Array.isArray(state) ? state : undefined;
  const shown = list?.filter((p) => kind === 'all' || p.kind === kind).slice(0, 40);
  const away = (m: number) => (m < 950 ? t('services.metres', { count: Math.max(50, Math.round(m / 50) * 50) }) : t('services.km', { distance: formatNumber(m / 1000, { maximumFractionDigits: 1 }) }));
  const busy = state === 'locating' || state === 'searching';
  return (
    <>
      <PageHeader title={t('services.near')} intro={t('services.near.intro')} back={{ to: '/services', label: t('services.title') }} />
      <div className="ll-stack ll-measure">
        <div><Button variant={list ? 'secondary' : 'primary'} icon={LocateFixed} disabled={busy} onClick={() => setAsking(true)}>{t(list ? 'services.near.again' : 'services.near.go')}</Button></div>
        <p role="status">{busy ? t(`services.near.${state}`) : list ? t('services.near.found', { count: shown!.length }) : ''}</p>
        {(state === 'denied' || state === 'failed' || state === 'offline') && <Banner tone="warn" live>{t(`services.near.${state}`)}</Banner>}
        {list && list.length > 0 && (
          <Select label={t('services.near.kind')} value={kind} onChange={(e) => setKind(e.target.value as NearKind)} options={[{ value: 'all', label: t('services.near.all') }, ...NEAR_KINDS.filter((k) => list.some((p) => p.kind === k)).map((k) => ({ value: k, label: t(`services.near.kind.${k}`) }))]} />
        )}
        {shown && shown.length > 0 && (
          <ul className="services-list">
            {shown.map((p) => (
              <li key={p.id} className="services-card">
                <div className="services-card__text">
                  <h3>{p.name}</h3>
                  <p>{t('services.near.line', { kind: t(`services.near.kind.${p.kind}`), distance: away(p.metres) })}</p>
                  {p.address && <p>{p.address}</p>}
                  {p.hours && <p className="ll-muted ll-small">{t('services.near.hours', { hours: p.hours })}</p>}
                </div>
                <div className="services-card__do">
                  {p.phone && <a className="ll-button ll-button--primary" href={telephone(p.phone.split(/[;,/]/)[0]!)}><Phone size={20} aria-hidden /><span>{t('services.near.call')}<span className="ll-visually-hidden"> {p.name}</span></span></a>}
                  {p.website && <Button icon={ExternalLink} onClick={() => setGoing({ url: p.website!, name: p.name })}>{t('services.site')}<span className="ll-visually-hidden"> {p.name}</span></Button>}
                  <Button icon={MapIcon} onClick={() => setGoing({ url: p.map, name: 'OpenStreetMap' })}>{t('services.near.map')}<span className="ll-visually-hidden"> {p.name}</span></Button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {list && <p className="ll-muted ll-small">{t('services.near.credit')} <button type="button" className="ll-link" onClick={() => setGoing({ url: sources.near.credit, name: 'OpenStreetMap' })}>{t('services.near.licence')}</button></p>}
      </div>
      {asking && (
        <Dialog title={t('services.near.ask')} onClose={() => setAsking(false)} actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button variant="primary" onClick={() => void search()}>{t('services.near.yes')}</Button></>}>
          <p>{t('services.near.askBody', { who: sources.near.who })}</p>
        </Dialog>
      )}
      {going && <LeaveDialog url={going.url} provider={going.name} onClose={() => setGoing(undefined)} />}
    </>
  );
}
