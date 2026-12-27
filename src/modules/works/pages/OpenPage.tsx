import { HandHelping, Plus, UserMinus } from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Button, ButtonLink, Card, LinkMark, PageHeader, TextArea, useToast } from '@/ui';
import { Scanner } from '@/ui/qr/Scanner';
import { ConfirmHours } from '../parts/ConfirmHours';
import { Facts } from '../parts/Facts';
import { PutDown } from '../parts/PutDown';
import { dayText, inShort } from '../parts/WorkRow';
import { looksLikeOurs, openCode, Refused } from '../signed';
import { accept, helperKey, helpers, isExpected, isOver, mine, misfitOf, putDown, works, type Misfit } from '../store';
import type { Opened } from '../types';
import '../works.css';

type State = { found: Opened; misfit?: Misfit } | { problem: string } | undefined;

/** Opens a link from someone. Nothing is kept until the member says so, except hours they are waiting for. */
export default function OpenPage() {
  const t = useT();
  const navigate = useNavigate();
  const { code } = useParams();
  const [state, setState] = useState<State>();
  const [text, setText] = useState('');
  const [scanning, setScanning] = useState(false);
  const run = useRef(0);
  const read = async (input: string) => {
    const now = ++run.current;
    setState(undefined);
    let next: State;
    let go: string | undefined;
    try {
      const found = await openCode(input);
      const misfit = await misfitOf(found);
      next = { found, misfit };
      if (misfit === 'own' && found.kind === 'work') go = found.data.id;
      else if (!misfit && (await alreadyHere(found))) go = found.kind === 'work' ? found.data.id : found.data.work;
      else if (now === run.current && (await isExpected(found))) go = await accept(found);
    } catch (e) {
      next = { problem: e instanceof Refused ? e.reason : 'damaged' };
    }
    if (now !== run.current) return;
    if (go) void navigate(`/works/item/${go}`, { replace: true, state: { arrived: true } });
    else setState(next);
  };
  useEffect(() => {
    if (code) void read(code);
    return () => { run.current++; };
    // Only the address decides.
  }, [code]);
  const back = { to: '/works', label: t('works.name') };
  if (state && 'found' in state) return <Found found={state.found} misfit={state.misfit} back={back} />;
  const problem = state?.problem;
  return (
    <>
      <PageHeader title={t('works.open')} intro={problem ? undefined : t('works.open.intro')} back={back} />
      <div className="ll-stack ll-measure">
        {problem && <div className="ll-stack-s" role="status"><LinkMark state="broken">{t('works.open.broken')}</LinkMark><p>{t(`works.open.${problem}`)}</p></div>}
        {(!code || problem) && (
          <Card>
            <form className="ll-stack" noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); if (text.trim()) void read(text); }}>
              <TextArea label={t('works.open.paste')} rows={3} value={text} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(e) => setText(e.target.value)} />
              <div className="ll-row"><Button type="submit" variant="primary" disabled={!text.trim()}>{t('works.open.go')}</Button><Button onClick={() => setScanning(true)}>{t('works.open.scan')}</Button></div>
            </form>
          </Card>
        )}
      </div>
      {scanning && <Scanner title={t('works.open.scan')} body={t('works.open.scanBody')} denied={t('works.open.denied')} picture={t('works.open.camera')} accept={looksLikeOurs} onClose={() => setScanning(false)} onCode={(c) => { setScanning(false); void read(c); }} />}
    </>
  );
}

/** Exactly this was kept before, so there is nothing to ask: the page of the work says how things stand. */
async function alreadyHere(o: Opened): Promise<boolean> {
  if (o.kind === 'work') return (await works.get(o.data.id))?.work.at === o.data.at && !!(await mine.get(o.data.id));
  if (o.kind === 'done') return (await mine.get(o.data.work))?.done?.sig === o.signed.sig;
  const h = await helpers.get(helperKey(o.data.work, o.key));
  return !!h && (h.claim.at === o.data.at || (!!h.done && !o.data.off));
}

function Found({ found: o, misfit, back }: { found: Opened; misfit?: Misfit; back: { to: string; label: string } }) {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);
  const known = useStore(works);
  const own = useStore(mine);
  if (known.status === 'loading' || own.status === 'loading') return null;
  const id = o.kind === 'work' ? o.data.id : o.data.work;
  const k = known.entries.find((e) => e.key === id)?.value;
  const failed = () => toast(t('works.failed'));
  const open = () => void navigate(`/works/item/${id}`, { replace: true, state: { arrived: true } });
  const keep = () => void accept(o).then(open, failed);
  const leave = <ButtonLink to="/works" variant="quiet">{t('works.open.no')}</ButtonLink>;
  // Anyone who is shown a record can check it this way: an employer, a school, an office.
  if (o.kind === 'done' && misfit === 'other-person') return (
    <>
      <PageHeader title={t('works.open.genuine')} back={back} />
      <div className="ll-stack ll-measure">
        <LinkMark state="linked">{t('works.finish', { count: o.data.hours, org: o.data.org })}</LinkMark>
        <p>{t('works.open.genuineBody', { name: o.data.name, count: o.data.hours, title: o.data.title, org: o.data.org, date: dayText(o.data.day) })}</p>
        {o.data.result && <p className="works-text">{t('works.finish.result', { result: o.data.result })}</p>}
        <p className="ll-muted">{t('works.open.genuineNote')}</p>
      </div>
    </>
  );
  if (misfit) return (
    <>
      <PageHeader title={t('works.open')} back={back} />
      <div className="ll-stack ll-measure">
        {misfit === 'older' || misfit === 'own' ? <p>{t('works.open.older')}</p> : <div className="ll-stack-s" role="status"><LinkMark state="broken">{t('works.open.broken')}</LinkMark><p>{t(`works.open.${misfit}`)}</p></div>}
        <div><ButtonLink variant="primary" to={misfit === 'older' || misfit === 'own' ? `/works/item/${id}` : '/works'}>{t(misfit === 'older' || misfit === 'own' ? 'works.open.see' : 'works.seeOthers')}</ButtonLink></div>
      </div>
    </>
  );
  if (o.kind === 'work') {
    const m = own.entries.find((e) => e.key === id)?.value;
    const w = o.data;
    const taken = !!m && m.state !== 'off';
    return (
      <>
        <PageHeader title={w.title} intro={inShort(t, w)} back={back} />
        <div className="ll-stack ll-measure">
          {taken && <p><strong>{t('works.open.changedWork')}</strong></p>}
          <div className="ll-row">
            {taken ? <Button variant="primary" onClick={keep}>{t('works.open.keepNew')}</Button>
              : isOver(w) ? <><strong>{t(w.closed ? 'works.closed' : 'works.over')}</strong><ButtonLink variant="primary" to="/works">{t('works.seeOthers')}</ButtonLink></>
              : <><Button variant="primary" icon={HandHelping} onClick={() => setAsking(true)}>{t('works.putDown')}</Button><Button variant="quiet" onClick={keep}>{t('works.open.later')}</Button></>}
          </div>
          <Card><Facts work={w} /></Card>
          <p className="ll-muted">{t('works.notVerified', { org: w.org })} {t('works.help.free.body', { org: w.org })}</p>
        </div>
        {asking && <PutDown work={w} onClose={() => setAsking(false)} onDone={(v) => { setAsking(false); void accept(o).then(() => putDown({ work: w, key: o.key, signed: o.signed, from: 'link' }, v)).then(open, failed); }} />}
      </>
    );
  }
  if (o.kind === 'claim') {
    const { name, contact, note, off, did } = o.data;
    return (
      <>
        <PageHeader title={t(off ? 'works.open.claimOff' : did ? 'works.org.saysDone' : 'works.open.claim', { name })} intro={k?.work.title} back={back} />
        <div className="ll-stack ll-measure">
          {contact && <p>{contact}</p>}
          {note && <p className="works-text">{note}</p>}
          {did && k ? <ConfirmHours k={k} people={[{ person: o.key, name }]} before={() => accept(o)} onDone={open} onFail={failed} /> : (
            <>
              {!off && <p>{t('works.open.claim.body')}</p>}
              <div className="ll-row"><Button variant="primary" icon={off ? UserMinus : Plus} onClick={keep}>{t(off ? 'works.open.takeOff' : 'works.open.add', { name })}</Button>{leave}</div>
            </>
          )}
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title={t('works.open.done', { count: o.data.hours })} intro={t('works.open.doneBody', { title: o.data.title, org: o.data.org })} back={back} />
      <div className="ll-stack ll-measure">
        <p>{t('works.open.unexpected')}</p>
        <div className="ll-row"><Button variant="primary" onClick={keep}>{t('works.open.addRecord')}</Button>{leave}</div>
      </div>
    </>
  );
}
