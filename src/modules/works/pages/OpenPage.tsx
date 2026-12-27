import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useT } from '@/core';
import { Banner, Button, ButtonLink, Card, PageHeader, TextArea } from '@/ui';
import { Scanner } from '@/ui/qr/Scanner';
import { Facts } from '../parts/Facts';
import { dayText } from '../parts/WorkRow';
import { openCode, Refused } from '../signed';
import { accept, misfitOf, works, type Misfit } from '../store';
import type { Opened } from '../types';
import '../works.css';

type State = { found: Opened; misfit?: Misfit } | { problem: string } | undefined;

/** Opens a link from someone. Nothing is kept until the member has seen it and says so. */
export default function OpenPage() {
  const t = useT();
  const { code } = useParams();
  const [state, setState] = useState<State>();
  const [text, setText] = useState('');
  const [scanning, setScanning] = useState(false);
  const run = useRef(0);
  const read = async (input: string) => {
    const mine = ++run.current;
    setState(undefined);
    const next: State = await openCode(input).then(async (found) => ({ found, misfit: await misfitOf(found) }), (e: unknown) => ({ problem: e instanceof Refused ? e.reason : 'damaged' }));
    if (mine === run.current) setState(next);
  };
  useEffect(() => { if (code) void read(code); }, [code]);
  return (
    <>
      <PageHeader title={t('works.open')} intro={t('works.open.intro')} back={{ to: '/works', label: t('works.name') }} />
      <div className="ll-stack ll-measure">
        {state && 'problem' in state && <Banner tone="warn" live>{t(`works.open.${state.problem}`)}</Banner>}
        {state && 'found' in state && <Found found={state.found} misfit={state.misfit} />}
        {(!code || (state && 'problem' in state)) && !(state && 'found' in state) && (
          <Card>
            <form className="ll-stack" noValidate onSubmit={(e: FormEvent) => { e.preventDefault(); if (text.trim()) void read(text); }}>
              <TextArea label={t('works.open.paste')} rows={3} value={text} autoCapitalize="none" autoComplete="off" spellCheck={false} onChange={(e) => setText(e.target.value)} />
              <div className="ll-row"><Button type="submit" variant="primary" disabled={!text.trim()}>{t('works.open.go')}</Button><Button onClick={() => setScanning(true)}>{t('works.open.scan')}</Button></div>
            </form>
          </Card>
        )}
      </div>
      {scanning && <Scanner title={t('works.open.scan')} body={t('works.open.scanBody')} denied={t('works.open.denied')} picture={t('works.open.camera')} onClose={() => setScanning(false)} onCode={(c) => { setScanning(false); void read(c); }} />}
    </>
  );
}

function Found({ found: o, misfit }: { found: Opened; misfit?: Misfit }) {
  const t = useT();
  const navigate = useNavigate();
  const [failed, setFailed] = useState(false);
  const [title, setTitle] = useState('');
  useEffect(() => {
    if (o.kind === 'claim') void works.get(o.data.work).then((k) => setTitle(k?.work.title ?? ''));
  }, [o]);
  const id = o.kind === 'work' ? o.data.id : o.data.work;
  const keep = () => void accept(o).then((to) => navigate(`/works/item/${to}`, { replace: true }), () => setFailed(true));
  // Anyone who is shown a record can check it this way: an employer, a school, an office.
  if (o.kind === 'done' && misfit === 'other-person') return (
    <Card title={t('works.open.genuine')}>
      <div className="ll-stack-s">
        <p>{t('works.open.genuineBody', { name: o.data.name, count: o.data.hours, title: o.data.title, org: o.data.org, date: dayText(o.data.day) })}</p>
        <p className="ll-muted">{t('works.open.genuineNote')}</p>
      </div>
    </Card>
  );
  if (misfit) return <Banner tone="warn" title={t(`works.open.${misfit}`)} live>{(misfit === 'own' || misfit === 'older') && <ButtonLink to={`/works/item/${id}`}>{t('works.open.see')}</ButtonLink>}</Banner>;
  return (
    <>
      {o.kind === 'work' && <Card title={o.data.title}><Facts work={o.data} /></Card>}
      {o.kind === 'claim' && (
        <Card title={t(o.data.off ? 'works.open.claimOff' : 'works.open.claim', { name: o.data.name })}>
          <div className="ll-stack-s"><p>{title}</p>{o.data.contact && <p>{o.data.contact}</p>}{o.data.note && <p className="works-text">{o.data.note}</p>}</div>
        </Card>
      )}
      {o.kind === 'done' && (
        <Card title={t('works.open.done', { count: o.data.hours })}><p>{t('works.open.doneBody', { title: o.data.title, org: o.data.org })}</p></Card>
      )}
      <p className="ll-muted">{t(`works.open.what.${o.kind}`)}</p>
      {failed && <Banner tone="danger" live>{t('works.failed')}</Banner>}
      <div className="ll-row"><Button variant="primary" onClick={keep}>{t(`works.open.keep.${o.kind}`)}</Button><ButtonLink to="/works">{t('works.open.no')}</ButtonLink></div>
    </>
  );
}
