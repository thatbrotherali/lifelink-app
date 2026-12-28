import { BookOpenText, ExternalLink, Phone, UserRoundCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { formatDate, getLanguage, useProfile, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, ListRow, PageHeader, Select } from '@/ui';
import { useWhere } from '../parts/usePlace';
import { COUNTRIES, countryName, place, regionsOf, telephone } from '../places';
import '../services.css';

interface OpenDue { id: string; area: string; title: string; about: string; owner: string; url: string; phone?: string; region?: string; who: string[] }
interface OpenList { checked: string; dues: OpenDue[] }
const lists = import.meta.glob<{ default: OpenList }>('../data/dues/*.json');
/** The order in which someone would need it. */
const AREAS = ['home', 'food', 'money', 'health', 'papers', 'work', 'people'] as const;

/**
 * LifeLink for one country, on one page that needs no name and can be sent to anyone: whoever needs help there, and
 * whoever wants to see what LifeLink holds for that country and what is still missing.
 */
export default function CountryPage() {
  const t = useT();
  const { country = '' } = useParams();
  const iso = country.toUpperCase();
  const back = { to: '/services', label: t('services.title') };
  if (!COUNTRIES.includes(iso)) return <PageHeader title={t('services.in.unknown')} back={back} />;
  return <><PageHeader title={t('services.in', { country: countryName(iso, getLanguage().code) })} intro={t('services.in.intro')} back={back} /><Open key={iso} iso={iso} /></>;
}

function Open({ iso }: { iso: string }) {
  const t = useT();
  const navigate = useNavigate();
  const profile = useProfile();
  const { status, where } = useWhere();
  const [picked, setPicked] = useState<string>();
  const [failed, setFailed] = useState(false);
  const [list, setList] = useState<OpenList | 'none' | 'failed'>();
  useEffect(() => {
    let live = true;
    const load = lists[`../data/dues/${iso}.json`];
    if (!load) setList('none');
    else load().then((m) => live && setList(m.default), () => live && setList('failed'));
    return () => { live = false; };
  }, [iso]);
  const regions = regionsOf(iso);
  const region = picked ?? (where?.country === iso ? where.region ?? '' : '');
  /** Nothing is remembered until this is pressed: someone may only be looking. */
  const go = (to: string) => void place.put('now', { country: iso, ...(region && { region }) }).then(() => navigate(to), () => setFailed(true));
  if (status !== 'ready') return null;
  const shown = list && typeof list === 'object' ? list.dues.filter((d) => !d.region || !region || d.region === region) : [];
  return (
    <div className="ll-stack">
      <Card className="ll-measure">
        <div className="ll-stack-s">
          {regions.length > 0 && <Select label={t('services.region')} value={region} onChange={(e) => setPicked(e.target.value)} options={[{ value: '', label: t('services.region.none') }, ...regions.map((r) => ({ value: r.id, label: r.name }))]} />}
          <div className="ll-row"><Button variant="primary" onClick={() => go('/services')}>{t('services.in.help')}</Button><Button icon={BookOpenText} onClick={() => go('/services/laws')}>{t('services.laws')}</Button></div>
          <p className="ll-muted ll-small">{t('services.in.sets')}</p>
          {failed && <Banner tone="danger" live>{t('services.failed')}</Banner>}
        </div>
      </Card>
      {list === 'failed' && <Banner tone="danger">{t('services.loadFailed')}</Banner>}
      {list === 'none' && <p className="ll-measure">{t('services.in.noList')}</p>}
      {list && typeof list === 'object' && (
        <section className="ll-stack" aria-labelledby="in-dues">
          <div className="ll-stack-s ll-measure">
            <h2 id="in-dues">{t('services.in.dues')}</h2>
            <p>{t('services.in.dues.body')}</p>
            {profile ? <div><Button icon={UserRoundCheck} onClick={() => go('/record/due')}>{t('services.in.mine')}</Button></div> : <p className="ll-muted">{t('services.in.mineLater')}</p>}
          </div>
          {AREAS.map((area) => {
            const rows = shown.filter((d) => d.area === area);
            return rows.length > 0 && (
              <section key={area} className="ll-stack-s" aria-labelledby={`in-${area}`}>
                <h3 id={`in-${area}`}>{t(`services.in.area.${area}`)}</h3>
                <ul className="services-list">{rows.map((d) => <OneDue key={d.id} due={d} />)}</ul>
              </section>
            );
          })}
          <p className="ll-muted ll-measure">{t('services.in.checked', { date: formatDate(`${list.checked}T12:00:00`) })}</p>
        </section>
      )}
      <Card title={t('services.in.missing')} className="ll-measure">
        <ul className="services-points">{(iso === 'US' ? ['state', 'people', 'language', 'systems'] as const : ['people', 'language', 'systems'] as const).map((k) => <li key={k}>{t(`services.in.missing.${k}`)}</li>)}</ul>
        <div><ButtonLink to="/plan/needed">{t('services.in.join')}</ButtonLink></div>
      </Card>
      <Card flush className="ll-measure"><ul className="ll-list"><ListRow title={t('services.in.plan')} detail={t('services.in.plan.row')} to="/plan" /></ul></Card>
    </div>
  );
}

function OneDue({ due: d }: { due: OpenDue }) {
  const t = useT();
  const open = d.who.includes('other') ? 'all' : d.who.length === 1 && d.who[0] === 'refugee' ? 'refugee' : d.who.includes('refugee') ? 'settled' : 'resident';
  return (
    <li className="services-card">
      <div className="services-card__text"><h4>{d.title}</h4><p>{d.about}</p><p className="ll-muted ll-small">{t('services.in.owner', { owner: d.owner })} {t(`services.in.who.${open}`)}</p></div>
      <div className="services-card__do">
        {d.phone && <a className="ll-button ll-button--secondary" href={telephone(d.phone)}><Phone size={20} aria-hidden /><span>{t('services.call', { phone: d.phone })}<span className="ll-visually-hidden"> {d.title}</span></span></a>}
        <a className="ll-button ll-button--secondary" href={d.url} target="_blank" rel="noreferrer"><ExternalLink size={20} aria-hidden /><span>{t('services.site')}<span className="ll-visually-hidden"> {d.title}</span></span></a>
      </div>
    </li>
  );
}
