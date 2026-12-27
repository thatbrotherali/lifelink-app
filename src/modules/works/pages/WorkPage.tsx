import { Check, FileText, HandHelping, Pencil, Plus, Trash2 } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router';
import { useStore, useT, useVaultStatus } from '@/core';
import { Banner, Button, ButtonLink, Card, DemoTag, Dialog, Finish, LinkMark, Listen, PageHeader, useToast, type LinkState } from '@/ui';
import { EXAMPLE, example } from '../examples';
import { ConfirmHours } from '../parts/ConfirmHours';
import { Facts } from '../parts/Facts';
import { PutDown } from '../parts/PutDown';
import { Share } from '../parts/Share';
import { Tracker } from '../parts/Tracker';
import { dayText, inShort } from '../parts/WorkRow';
import {
  close, forget, helpers, helperStage, isOver, loadBoard, merge, mine, noteAnswerTold, noteProofTold, noteWorkTold, organiserStage, putDown, readDone, setFinished, takeBack, today, works,
  type Helper, type HelperStage, type KnownWork, type Mine, type OrganiserStage,
} from '../store';
import type { Claim } from '../types';
import '../works.css';

export default function WorkPage() {
  const t = useT();
  const { id = '' } = useParams();
  const known = useStore(works);
  const own = useStore(mine);
  const people = useStore(helpers);
  const m = own.entries.find((e) => e.key === id)?.value;
  const [board, setBoard] = useState<KnownWork[]>();
  useEffect(() => {
    let current = true;
    void loadBoard().then((b) => current && setBoard(b));
    return () => { current = false; };
  }, []);
  const back = { to: '/works', label: t('works.name') };
  if ([known, own, people].some((s) => s.status === 'loading') || !board) return null;
  if (id === EXAMPLE) {
    const { work } = example(t);
    return (
      <>
        <PageHeader title={work.title} intro={inShort(t, work)} back={back} />
        <div className="ll-stack ll-measure">
          <Banner title={t('works.example')}><p>{t('works.example.body')}</p><DemoTag /></Banner>
          <Tracker side="help" step={0} />
          <div><ButtonLink to="/works/new" variant="primary" icon={Plus}>{t('works.example.post')}</ButtonLink></div>
          <Card><Facts work={work} /></Card>
        </div>
      </>
    );
  }
  const k = merge(known.entries.map((e) => e.value), board).find((x) => x.work.id === id);
  // A confirmation may arrive for a work this device never had.
  if (!k && m?.done) return <><PageHeader title={readDone(m.done).title} back={back} /><div className="ll-stack ll-measure"><Confirmed m={m} /></div></>;
  if (!k) return <><PageHeader title={t('works.notHere')} back={back} /><div className="ll-stack"><p>{t('works.notHere.body')}</p><div><ButtonLink to="/works">{t('works.seeOthers')}</ButtonLink></div></div></>;
  const list = people.entries.filter((h) => h.key.startsWith(`${id}/`)).map((h) => ({ person: h.key.slice(id.length + 1), ...h.value }));
  return (
    <>
      <PageHeader title={k.work.title} intro={inShort(t, k.work)} back={back} />
      <div className="ll-stack ll-measure">
        {k.from === 'me' ? <Organise k={k} list={list} /> : <Help k={k} m={m} />}
        <Card>
          <Facts work={k.work} />
          <Listen parts={() => [k.work.title, inShort(t, k.work), k.work.about]} />
        </Card>
        {k.from !== 'me' && <p className="ll-muted">{t('works.notVerified', { org: k.work.org })}</p>}
        {k.from === 'me' ? <OrganiserActs k={k} /> : <HelperActs k={k} m={m} />}
      </div>
    </>
  );
}

function useAct() {
  const t = useT();
  const toast = useToast();
  return (work: Promise<unknown>) => void work.catch(() => toast(t('works.failed')));
}
const More = ({ children }: { children: ReactNode }) => <details className="ll-more"><summary>{useT()('works.moreActs')}</summary><div className="ll-row">{children}</div></details>;

function Confirmed({ m }: { m: Mine }) {
  const t = useT();
  const arrived = (useLocation().state as { arrived?: boolean } | null)?.arrived;
  const vault = useVaultStatus();
  const d = readDone(m.done!);
  return (
    <Tracker side="help" step={4}>
      <Finish arrived={arrived} title={t('works.finish', { count: d.hours, org: d.org })} actions={<ButtonLink to="/record/cv" variant="primary" icon={FileText}>{t('works.finish.cv')}</ButtonLink>}>
        <LinkMark state="linked" size={44}>{t(vault === 'unset' ? 'works.finish.waiting' : 'works.finish.added')}</LinkMark>
        {d.result && <p className="works-text">{t('works.finish.result', { result: d.result })}</p>}
        <p>{t(vault === 'unset' ? 'works.finish.passcode' : 'works.finish.good')}</p>
      </Finish>
    </Tracker>
  );
}

/* ---- For someone who may do the work ---- */

const HELP: Record<Exclude<HelperStage, 'confirmed'>, [step: number, link: LinkState]> = { free: [0, 'open'], tell: [1, 'open'], waiting: [2, 'asked'], ask: [3, 'asked'], asked: [3, 'asked'], off: [0, 'open'], offTold: [0, 'open'] };

function Help({ k, m }: { k: KnownWork; m?: Mine }) {
  const t = useT();
  const act = useAct();
  const [asking, setAsking] = useState(false);
  const stage = helperStage(m);
  if (stage === 'confirmed') return <Confirmed m={m!} />;
  const { org, title, day, contact } = k.work;
  const [step, link] = HELP[stage];
  const over = isOver(k.work);
  const free = stage === 'free' || stage === 'offTold';
  const name = m?.claim ? (JSON.parse(m.claim.body) as Claim).name : '';
  const message = stage === 'off' ? 'off' : stage === 'ask' || stage === 'asked' ? 'did' : 'down';
  const words = free && over ? t(k.work.closed ? 'works.closed' : 'works.over') : t(`works.help.${stage === 'offTold' ? 'off' : stage}`, { org });
  return (
    <Tracker side="help" step={step} link={link} words={words}>
      {stage === 'waiting' && day && day > today() ? <p>{t('works.help.waiting.day', { day: dayText(day) })}</p> : !(free && over) && <p>{t(`works.help.${stage}.body`, { org })}</p>}
      {(stage === 'tell' || stage === 'ask') && contact && <p>{t('works.help.contact', { contact })}</p>}
      {free && (over ? <div><ButtonLink to="/works" variant="primary">{t('works.seeOthers')}</ButtonLink></div>
        : <div><Button variant="primary" icon={HandHelping} onClick={() => setAsking(true)}>{t(m ? 'works.putDown.again' : 'works.putDown')}</Button></div>)}
      {stage === 'waiting' && <div><Button variant="primary" icon={Check} onClick={() => act(setFinished(k.work.id, true))}>{t('works.didIt')}</Button></div>}
      {m?.claim && !free && (
        // After asking, the one thing left is to ask again if nothing comes.
        <Share signed={m.claim} main={stage !== 'waiting'} label={stage === 'asked' ? t('works.share.again') : undefined} text={t(`works.message.${message}`, { title, name })} qrLabel={t(`works.message.${message}`, { title, name })}
          told={stage === 'tell' || stage === 'ask' || stage === 'off' ? undefined : m.told} onTold={(how) => act(noteAnswerTold(k.work.id, how))} />
      )}
      {asking && <PutDown work={k.work} onClose={() => setAsking(false)} onDone={(v) => { setAsking(false); act(putDown(k, v)); }} />}
    </Tracker>
  );
}

function HelperActs({ k, m }: { k: KnownWork; m?: Mine }) {
  const t = useT();
  const act = useAct();
  const navigate = useNavigate();
  const stage = helperStage(m);
  const name = m?.claim ? (JSON.parse(m.claim.body) as Claim).name : t('works.somebody');
  if (stage === 'confirmed' || (!m && k.from === 'board')) return null;
  return (
    <More key={stage}>
      {(stage === 'ask' || stage === 'asked') && <Button onClick={() => act(setFinished(k.work.id, false))}>{t('works.didIt.undo')}</Button>}
      {stage !== 'free' && stage !== 'off' && stage !== 'offTold'
        ? <Button onClick={() => act(takeBack(k, name))}>{t('works.cannot')}</Button>
        : <Button onClick={() => act(forget(k.work.id).then(() => navigate('/works', { replace: true })))}>{t('works.unkeep')}</Button>}
    </More>
  );
}

/* ---- For whoever posted it ---- */

type Down = Helper & { person: string };
const ORGANISE: Record<OrganiserStage, [step: number, link: LinkState]> = {
  open: [1, 'open'], sent: [1, 'asked'], closed: [1, 'open'], over: [1, 'open'], early: [2, 'linked'], full: [2, 'linked'], confirm: [2, 'linked'], proof: [3, 'linked'], finished: [4, 'linked'],
};

function Organise({ k, list }: { k: KnownWork; list: Down[] }) {
  const t = useT();
  const act = useAct();
  const toast = useToast();
  const [done, setDone] = useState(false);
  const w = k.work;
  const down = list.filter((h) => !h.claim.off);
  const stage = organiserStage(k, list);
  const waiting = down.filter((h) => !h.done);
  const says = waiting.find((h) => h.claim.did);
  const next = down.find((h) => h.done && !h.told);
  const [step, link] = ORGANISE[stage];
  const hours = down.reduce((sum, h) => sum + (h.doneHours ?? 0), 0);
  const names = down[0] && (down.length === 1 ? t('works.org.down', { name: down[0].claim.name }) : t('works.org.downMore', { name: down[0].claim.name, count: down.length, people: w.people }));
  const words = stage === 'proof' ? t('works.org.proof', { name: next!.claim.name }) : stage === 'confirm' && says ? t('works.org.saysDone', { name: says.claim.name })
    : stage === 'open' || stage === 'sent' || stage === 'closed' ? t(`works.org.${stage}`) : stage === 'over' ? t('works.over') : names;
  const confirming = stage === 'confirm' || (done && (stage === 'early' || stage === 'full'));
  const room = !isOver(w) && down.length < w.people;
  const changed = k.told && w.at > k.told.at && room;
  const failed = () => toast(t('works.failed'));
  const share = (main: boolean) => <Share key="work" signed={k.signed} main={main} told={k.told} text={t('works.message.work', { title: w.title, place: w.place })} qrLabel={t('works.share.qrOf', { title: w.title })} onTold={(how) => act(noteWorkTold(w.id, how))} />;
  return (
    <>
      <Tracker side="organise" step={says ? 3 : step} link={stage === 'finished' ? undefined : link} words={words}>
        {(stage === 'open' || stage === 'sent') && <p>{t(stage === 'open' ? 'works.org.open.body' : 'works.org.answers')}</p>}
        {changed && <p>{t('works.org.changed')}</p>}
        {(stage === 'early' || stage === 'full') && !confirming && <p>{t(`works.org.${stage}`)}</p>}
        {stage === 'closed' && <div><Button variant="primary" onClick={() => act(close(w, false))}>{t('works.reopen')}</Button></div>}
        {stage === 'over' && <div><ButtonLink variant="primary" to={`/works/item/${w.id}/edit`}>{t('works.org.changeDay')}</ButtonLink></div>}
        {confirming && <ConfirmHours k={k} people={waiting.map((h) => ({ person: h.person, name: h.claim.name }))} onFail={failed} />}
        {stage === 'full' && !confirming && <div><Button variant="primary" icon={Check} onClick={() => setDone(true)}>{t('works.org.isDone')}</Button></div>}
        {stage === 'proof' && <p>{t('works.org.proof.body')}</p>}
        {stage === 'finished' && (
          <Finish title={t('works.org.finish', { count: hours })} actions={<ButtonLink to="/works/new" variant="primary" icon={Plus}>{t('works.new')}</ButtonLink>}>
            <LinkMark state="linked" size={44}>{down.map((h) => h.claim.name).join(', ')}</LinkMark>
            <p>{t('works.org.finish.body')}</p>
          </Finish>
        )}
        {(stage === 'open' || stage === 'sent' || stage === 'early') && !confirming && share(true)}
        {stage === 'early' && !confirming && <div><Button icon={Check} onClick={() => setDone(true)}>{t('works.org.isDone')}</Button></div>}
        {down.filter((h) => h.done).map((h) => (
          <div key={h.person} className="ll-stack-s">
            <Share signed={h.done!} main={stage === 'proof' && h === next} label={t(h.told ? 'works.person.sendAgain' : 'works.person.send', { name: h.claim.name })} told={h.told} text={t('works.message.done', { title: w.title })} qrLabel={t('works.message.done', { title: w.title })} onTold={(how) => act(noteProofTold(w.id, h.person, how))} />
          </div>
        ))}
      </Tracker>
      {list.length > 0 && (
        <Card title={t('works.whoIsDown', { count: down.length, people: w.people })}>
          <ul className="works-people">{list.map((h) => <Person key={h.person} h={h} />)}</ul>
        </Card>
      )}
      {(stage === 'confirm' || stage === 'proof' || stage === 'finished') && room && <Card title={t('works.org.early')}>{share(false)}</Card>}
    </>
  );
}

function Person({ h }: { h: Down }) {
  const t = useT();
  const state = h.claim.off ? t('works.person.off') : h.done ? t('works.person.confirmed', { count: h.doneHours ?? 0 }) : h.claim.did ? t('works.person.did') : undefined;
  return (
    <li>
      <h3>{h.claim.name}</h3>
      {state && <p><strong>{state}</strong></p>}
      {h.claim.contact && <p>{h.claim.contact}</p>}
      {h.claim.note && <p className="works-text">{h.claim.note}</p>}
    </li>
  );
}

function OrganiserActs({ k }: { k: KnownWork }) {
  const t = useT();
  const act = useAct();
  const navigate = useNavigate();
  const [removing, setRemoving] = useState(false);
  return (
    <>
      <More key={k.work.at}>
        <ButtonLink to="/works/open">{t('works.org.addAnswer')}</ButtonLink>
        <ButtonLink icon={Pencil} to={`/works/item/${k.work.id}/edit`}>{t('works.edit')}</ButtonLink>
        {!isOver(k.work) && <Button onClick={() => act(close(k.work, true))}>{t('works.close')}</Button>}
        {k.work.closed && <Button onClick={() => act(close(k.work, false))}>{t('works.reopen')}</Button>}
        <Button variant="danger" icon={Trash2} onClick={() => setRemoving(true)}>{t('works.delete')}</Button>
        <p className="ll-muted">{t('works.org.board')}</p>
      </More>
      {removing && (
        <Dialog title={t('works.delete.ask')} onClose={() => setRemoving(false)} actions={<><Button onClick={() => setRemoving(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => act(forget(k.work.id).then(() => navigate('/works', { replace: true })))}>{t('works.delete')}</Button></>}>
          <p>{t('works.delete.body')}</p>
        </Dialog>
      )}
    </>
  );
}
