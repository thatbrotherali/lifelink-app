import { Check, HandHelping, Pencil, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useProfile, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Card, DemoTag, Dialog, PageHeader, TextField, useToast } from '@/ui';
import { examples, isExample } from '../examples';
import { Facts } from '../parts/Facts';
import { Share } from '../parts/Share';
import { close, confirmHours, forget, helpers, isOver, loadBoard, merge, mine, putDown, readDone, setFinished, takeBack, works, type Helper, type KnownWork, type Mine } from '../store';
import { MOST } from '../types';
import '../works.css';

export default function WorkPage() {
  const t = useT();
  const { id = '' } = useParams();
  const known = useStore(works);
  const m = useStore(mine).entries.find((e) => e.key === id)?.value;
  const [board, setBoard] = useState<KnownWork[]>();
  useEffect(() => {
    let current = true;
    void loadBoard().then((b) => current && setBoard(b));
    return () => { current = false; };
  }, []);
  const back = { to: '/works', label: t('works.name') };
  if (known.status === 'loading' || !board) return null;
  const example = isExample(id);
  const k = example ? examples(t).find((x) => x.work.id === id) : merge(known.entries.map((e) => e.value), board).find((x) => x.work.id === id);
  // A confirmation may arrive for a work this device never had.
  if (!k && m?.done) return <><PageHeader title={readDone(m.done).title} back={back} /><div className="ll-stack ll-measure"><Confirmed m={m} /></div></>;
  if (!k) return <><PageHeader title={t('works.notHere')} back={back} /><p>{t('works.notHere.body')}</p></>;
  return (
    <>
      <PageHeader title={k.work.title} back={back} />
      <div className="ll-stack ll-measure">
        {example && <Banner title={t('works.example')}><p>{t('works.example.body')}</p><DemoTag /></Banner>}
        {k.from === 'me' ? <Organise k={k} /> : <Take k={k} m={m} example={example} />}
        <Card><Facts work={k.work} /></Card>
        {k.from !== 'me' && !example && <p className="ll-muted">{t('works.notVerified', { org: k.work.org })}</p>}
      </div>
    </>
  );
}

function useAct() {
  const t = useT();
  const toast = useToast();
  return (work: Promise<unknown>) => void work.catch(() => toast(t('works.failed')));
}

function Confirmed({ m }: { m: Mine }) {
  const t = useT();
  const d = readDone(m.done!);
  return (
    <Banner tone="ok" title={t('works.confirmed', { count: d.hours })}>
      <p>{t('works.confirmed.body', { org: d.org })}</p>
      <ButtonLink to="/record">{t('works.toRecord')}</ButtonLink>
    </Banner>
  );
}

/** For someone who may do the work. */
function Take({ k, m, example }: { k: KnownWork; m?: Mine; example: boolean }) {
  const t = useT();
  const act = useAct();
  const profile = useProfile();
  const [asking, setAsking] = useState(false);
  const [v, setV] = useState({ name: profile?.name ?? '', contact: '', note: '' });
  const [error, setError] = useState<string>();
  if (m?.state === 'confirmed') return <Confirmed m={m} />;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!v.name.trim()) return setError(t('works.error.needed'));
    setAsking(false);
    act(putDown(k, v));
  };
  const words = t(m?.state === 'off' ? 'works.message.off' : 'works.message.down', { title: k.work.title, name: v.name });
  return (
    <>
      {m && m.state !== 'off' && (
        <Card title={t('works.youAreDown')}>
          <div className="ll-stack">
            <p>{t('works.tell', { org: k.work.org })}{k.work.contact && ` ${t('works.tell.contact', { contact: k.work.contact })}`}</p>
            <Share signed={m.claim!} text={words} qrLabel={t('works.message.down', { title: k.work.title, name: v.name })} />
            <div className="ll-row">
              <Button icon={Check} aria-pressed={m.state === 'finished'} onClick={() => act(setFinished(k.work.id, m.state !== 'finished'))}>{t(m.state === 'finished' ? 'works.didIt.undo' : 'works.didIt')}</Button>
              <Button variant="quiet" onClick={() => act(takeBack(k, v.name || t('works.somebody')))}>{t('works.cannot')}</Button>
            </div>
            {m.state === 'finished' && <p>{t('works.didIt.body', { org: k.work.org })}</p>}
          </div>
        </Card>
      )}
      {m?.state === 'off' && (
        <Banner tone="warn" title={t('works.off')}><p>{t('works.off.body', { org: k.work.org })}</p><Share signed={m.claim!} text={words} qrLabel={words} /></Banner>
      )}
      {(!m || m.state === 'off') && !isOver(k.work) && (
        <div><Button variant="primary" icon={HandHelping} disabled={example} onClick={() => setAsking(true)}>{t('works.putDown')}</Button></div>
      )}
      {asking && (
        <Dialog title={t('works.putDown')} onClose={() => setAsking(false)} actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button type="submit" form="works-claim" variant="primary">{t('works.putDown')}</Button></>}>
          <form id="works-claim" className="ll-stack" noValidate onSubmit={submit}>
            {k.work.checks && <Banner tone="warn"><p>{t('works.checksFirst', { checks: k.work.checks })}</p></Banner>}
            <TextField label={t('works.claim.name')} maxLength={60} value={v.name} error={error} onChange={(e) => setV({ ...v, name: e.target.value })} />
            <TextField label={t('works.claim.contact')} optional hint={t('works.claim.contactHint')} maxLength={120} value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} />
            <TextField label={t('works.claim.note')} optional maxLength={300} value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} />
            <p>{t('works.safe')}</p>
          </form>
        </Dialog>
      )}
    </>
  );
}

/** For whoever posted it. */
function Organise({ k }: { k: KnownWork }) {
  const t = useT();
  const act = useAct();
  const navigate = useNavigate();
  const [removing, setRemoving] = useState(false);
  const list = useStore(helpers).entries.filter((h) => h.key.startsWith(`${k.work.id}/`));
  const coming = list.filter((h) => !h.value.claim.off).length;
  return (
    <>
      <Card title={t('works.tellPeople')}>
        <div className="ll-stack-s">
          <p>{t('works.tellPeople.body')}</p>
          <Share signed={k.signed} text={t('works.message.work', { title: k.work.title, place: k.work.place })} qrLabel={t('works.share.qrOf', { title: k.work.title })} />
        </div>
      </Card>
      <Card title={t('works.whoIsDown', { count: coming, people: k.work.people })}>
        {list.length === 0 ? <p>{t('works.whoIsDown.none')}</p> : <ul className="works-people">{list.map((h) => <Person key={h.key} k={k} person={h.key.slice(k.work.id.length + 1)} helper={h.value} />)}</ul>}
      </Card>
      <div className="ll-row">
        <ButtonLink icon={Pencil} to={`/works/item/${k.work.id}/edit`}>{t('works.edit')}</ButtonLink>
        <Button onClick={() => act(close(k.work, !k.work.closed))}>{t(k.work.closed ? 'works.reopen' : 'works.close')}</Button>
        <Button variant="danger" icon={Trash2} onClick={() => setRemoving(true)}>{t('works.delete')}</Button>
      </div>
      {removing && (
        <Dialog title={t('works.delete.ask')} onClose={() => setRemoving(false)} actions={<><Button onClick={() => setRemoving(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => act(forget(k.work.id).then(() => navigate('/works', { replace: true })))}>{t('works.delete')}</Button></>}>
          <p>{t('works.delete.body')}</p>
        </Dialog>
      )}
    </>
  );
}

function Person({ k, person, helper: h }: { k: KnownWork; person: string; helper: Helper }) {
  const t = useT();
  const act = useAct();
  const [hours, setHours] = useState(String(h.doneHours ?? k.work.hours));
  const n = Number(hours.replace(',', '.'));
  const good = n >= 0.25 && n <= MOST.hours && Number.isInteger(n * 4);
  return (
    <li>
      <h3>{h.claim.name}</h3>
      {h.claim.contact && <p>{h.claim.contact}</p>}
      {h.claim.note && <p className="works-text">{h.claim.note}</p>}
      {h.claim.off ? <p>{t('works.person.off')}</p> : h.done ? (
        <div className="ll-stack-s">
          <p><strong>{t('works.person.confirmed', { count: h.doneHours ?? 0 })}</strong> {t('works.person.send', { name: h.claim.name })}</p>
          <Share signed={h.done} text={t('works.message.done', { title: k.work.title })} qrLabel={t('works.message.done', { title: k.work.title })} />
        </div>
      ) : (
        <form className="works-confirm" noValidate onSubmit={(e) => { e.preventDefault(); if (good) act(confirmHours(k, person, n)); }}>
          <TextField label={t('works.person.hours', { name: h.claim.name })} inputMode="decimal" value={hours} error={good ? undefined : t('works.error.hours', { count: MOST.hours })} onChange={(e) => setHours(e.target.value)} />
          <Button type="submit" icon={Check} disabled={!good}>{t('works.person.confirm')}</Button>
        </form>
      )}
    </li>
  );
}
