import { LocateFixed } from 'lucide-react';
import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { getLanguage, useT } from '@/core';
import { Banner, Button, Card, PageHeader, Select } from '@/ui';
import { locate } from '../locate';
import { useWhere } from '../parts/usePlace';
import { COUNTRIES, countryName, place, placeName, regionsOf, type Where } from '../places';
import '../services.css';

export default function PlacePage() {
  const t = useT();
  const { status, where } = useWhere();
  return (
    <>
      <PageHeader title={t('services.place')} intro={t('services.place.why')} back={{ to: '/services', label: t('services.title') }} />
      {status === 'ready' && <Choose start={where} />}
    </>
  );
}

function Choose({ start }: { start?: Where }) {
  const t = useT();
  const navigate = useNavigate();
  const language = getLanguage().code;
  const [where, setWhere] = useState<Where | undefined>(start);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ key: string; bad?: boolean }>();
  const countries = useMemo(() => COUNTRIES.map((c) => ({ value: c, label: countryName(c, language) })).sort((a, b) => a.label.localeCompare(b.label, language)), [language]);
  const regions = where ? regionsOf(where.country) : [];
  const find = async () => {
    setBusy(true);
    setNotice(undefined);
    const r = await locate();
    setBusy(false);
    if (r.ok) setWhere(r.where);
    setNotice(r.ok ? { key: 'found' } : { key: r.reason, bad: true });
  };
  const save = () => where && void place.put('now', where).then(() => navigate('/services'), () => setNotice({ key: 'notSaved', bad: true }));
  return (
    <Card className="ll-measure">
      <div className="ll-stack">
        <div className="ll-stack-s">
          <div><Button icon={LocateFixed} disabled={busy} onClick={() => void find()}>{t(busy ? 'services.locate.busy' : 'services.locate')}</Button></div>
          <p className="ll-muted ll-small">{t('services.locate.note')}</p>
        </div>
        {notice && <Banner tone={notice.bad ? 'warn' : 'info'} live>{t(`services.locate.${notice.key}`, { place: where ? placeName(where, language) : '' })}</Banner>}
        <Select label={t('services.country')} value={where?.country ?? ''} onChange={(e) => setWhere(e.target.value ? { country: e.target.value } : undefined)} options={[{ value: '', label: t('services.country.pick') }, ...countries]} />
        {regions.length > 0 && where && (
          <Select label={t('services.region')} value={where.region ?? ''} onChange={(e) => setWhere({ country: where.country, ...(e.target.value && { region: e.target.value }) })} options={[{ value: '', label: t('services.region.none') }, ...regions.map((r) => ({ value: r.id, label: r.name }))]} />
        )}
        <div><Button variant="primary" disabled={!where} onClick={save}>{t('common.save')}</Button></div>
      </div>
    </Card>
  );
}
