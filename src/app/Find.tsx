import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router';
import { handOver, useCircle, useT } from '@/core';
import type { Findable, LifeLinkModule } from '@/core/module';
import { Avatar, Card, ListRow, PageHeader, TextField, type Tint } from '@/ui';
import { search } from './findText';
import { askModule, modules } from './registry';
import './find.css';

const MOST = 40;
const tintOf = ({ area }: LifeLinkModule): Tint | undefined => (area === 'home' || area === 'sos' ? undefined : area);
type Found = Findable & { module: LifeLinkModule };

/** One place to look for anything. What is typed stays on this page: it is never sent, saved or put in the address. */
export function Find() {
  const t = useT();
  const navigate = useNavigate();
  const people = useCircle();
  const [text, setText] = useState('');
  const [rest, setRest] = useState<Found[]>([]);
  const wanted = useDeferredValue(text);
  useEffect(() => {
    let current = true;
    for (const module of modules)
      module.find?.().then((list) => current && setRest((old) => [...old, ...list.map((f) => ({ ...f, module }))]), () => undefined);
    return () => { current = false; };
  }, []);
  const places: Found[] = useMemo(() => modules.map((module) => ({ title: t(module.nameKey), detail: t(module.descriptionKey), to: `/${module.id}`, module })), [t]);
  const known = people.status === 'open' ? people.people.filter((p) => !p.demo) : [];
  const persons = wanted.trim() ? search(known.map((p) => ({ title: p.name, to: p.to, person: p })), wanted) : [];
  const found = useMemo(() => (wanted.trim() ? search([...places, ...rest], wanted) : []), [places, rest, wanted]);
  const count = persons.length + found.length;
  // The question travels in memory. In the address it would be kept in the browser's history.
  const ask = () => {
    if (!askModule || !text.trim()) return;
    handOver.put(text.trim());
    void navigate(`/${askModule.id}`);
  };
  const row = (f: Found) => <ListRow key={f.to + f.title} icon={f.module.icon} tint={tintOf(f.module)} title={f.title} detail={f.detail} to={f.to} />;
  return (
    <>
      <PageHeader title={t('app.find')}>
        <form role="search" className="find-field" onSubmit={(e) => { e.preventDefault(); ask(); }}>
          <TextField type="search" label={t('app.find.label')} hint={t('app.find.hint')} value={text} autoComplete="off" autoFocus enterKeyHint="search" onChange={(e) => setText(e.target.value)} />
        </form>
      </PageHeader>
      {askModule && wanted.trim() !== '' && (
        <Card flush className="ll-measure"><ul className="ll-list"><ListRow icon={askModule.icon} title={t('app.find.ask', { text: wanted.trim() })} detail={t('app.find.askDetail')} onClick={ask} /></ul></Card>
      )}
      <p className="find-count" role="status">{wanted.trim() ? (count ? t('app.find.found', { count }) : t('app.find.none')) : ''}</p>
      {count > 0 && (
        <Card flush className="ll-measure find-results">
          <ul className="ll-list">
            {persons.map(({ person: p }) => <ListRow key={p.id} start={<Avatar name={p.name} colour={p.colour} />} title={p.name} to={p.to} />)}
            {found.slice(0, MOST).map(row)}
          </ul>
        </Card>
      )}
      {found.length > MOST && <p className="ll-muted">{t('app.find.more')}</p>}
      {count === 0 && (
        <section aria-labelledby="find-places" className="ll-stack-s ll-measure">
          <h2 id="find-places">{t('app.find.places')}</h2>
          <Card flush><ul className="ll-list">{places.map(row)}</ul></Card>
        </section>
      )}
    </>
  );
}
