import { Moon } from 'lucide-react';
import { formatDate, useT } from '@/core';
import { Banner, Card, PageHeader, Select } from '@/ui';
import { useValue } from '../observable';
import { useAskFirst } from '../parts/AskFirst';
import { OutLinks } from '../parts/OutLinks';
import { onAir, radioOff, setRadioOff, stations, stop, tune } from '../radio/radio';
import { RadioButton } from '../radio/RadioButton';
import '../create.css';

const MINUTES = [15, 30, 60, 120];

export default function RadioPage() {
  const t = useT();
  const now = useValue(onAir);
  const off = useValue(radioOff);
  const { ask, dialog } = useAskFirst();
  const on = now?.status === 'playing' || now?.status === 'loading';
  return (
    <>
      <PageHeader title={t('create.radio')} intro={t('create.radio.intro')} back={{ to: '/create/listen', label: t('create.listen') }} />
      <div className="create-two">
        <div className="ll-stack">
          {now?.problem && <Banner tone="warn" live>{t(`create.radio.problem.${now.problem}`, { station: now.station.name })}</Banner>}
          <ul className="create-stations">
            {stations.map((s) => {
              const mine = now?.station.id === s.id ? now.status : undefined;
              return (
                <li key={s.id} data-on={mine === 'playing' || undefined}>
                  <RadioButton station={s} now={now} onStop={stop} onPlay={() => ask(s.from, () => tune(s))} />
                  <div>
                    <strong>{s.name}</strong>
                    <span>{t(`create.radio.about.${s.id}`)}</span>
                    <span className="create-stations__state" role="status">{mine === 'playing' || mine === 'loading' ? t(`create.radio.${mine}`) : ''}</span>
                  </div>
                </li>
              );
            })}
          </ul>
          {on && (
            <div className="create-extra">
              <Moon size={20} aria-hidden />
              <Select
                label={t('create.radio.off')} value={off ? String(off.minutes) : 'none'}
                onChange={(e) => setRadioOff(e.target.value === 'none' ? undefined : Number(e.target.value))}
                options={[{ value: 'none', label: t('create.radio.off.none') }, ...MINUTES.map((n) => ({ value: String(n), label: t('create.sleep.minutes', { count: n }) }))]}
                hint={off ? t('create.sleep.until', { time: formatDate(new Date(off.time), { timeStyle: 'short' }) }) : undefined}
              />
            </div>
          )}
        </div>
        <Card title={t('create.radio.who')}>
          <div className="ll-stack-s">
            <p>{t('create.radio.whoDetail')}</p>
            <p>{t('create.radio.data')}</p>
            <p>{t('create.radio.sites')}</p>
            <OutLinks links={stations.map((s) => ({ name: s.from, url: s.site, label: s.name }))} />
          </div>
        </Card>
      </div>
      {dialog}
    </>
  );
}
