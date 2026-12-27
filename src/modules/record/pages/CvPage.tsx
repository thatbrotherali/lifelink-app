import { Download, Pencil, Plus, Printer } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { formatDate, recordFacts, useProfile, useStore, useT, type RecordFact } from '@/core';
import { platform } from '@/platform';
import { Button, ButtonLink, Card, Checkbox, Dialog, PageHeader, TextArea, TextField, useToast } from '@/ui';
import { asJsonResume, proofsOf, SECTIONS, years, type Cv } from '../cv';
import { RecordGate } from '../parts/RecordGate';
import { about, entries, type About } from '../store';
import '../record.css';

export default function CvPage() {
  const t = useT();
  return <><PageHeader title={t('record.cv')} intro={t('record.cv.intro')} back={{ to: '/record', label: t('record.name') }} /><RecordGate><Editor /></RecordGate></>;
}

function Editor() {
  const t = useT();
  const name = useProfile()?.name ?? '';
  const [e, a] = [useStore(entries), useStore(about)];
  const [facts, setFacts] = useState<RecordFact[]>();
  const [off, setOff] = useState<ReadonlySet<string>>(new Set());
  const [editing, setEditing] = useState(false);
  useEffect(() => {
    let current = true;
    void recordFacts().then((f) => current && setFacts(f));
    return () => { current = false; };
  }, []);
  if (!facts || e.status === 'loading' || a.status === 'loading') return <p>{t('common.loading')}</p>;
  const me = a.entries[0]?.value ?? {};
  const learned = facts.filter((f) => f.area === 'learning' && f.kind === 'done');
  const proofs = proofsOf(facts);
  const on = (key: string) => !off.has(key);
  const box = (key: string, label: string) => <Checkbox key={key} label={label} checked={on(key)} onChange={(yes) => setOff((s) => { const n = new Set(s); if (yes) n.delete(key); else n.add(key); return n; })} />;
  const cv: Cv = {
    name, about: me, entries: e.entries.filter((x) => on(x.key)).map((x) => x.value), learned: learned.filter((l) => on(`l${l.title}`)).map((l) => ({ title: l.title, at: l.at })),
    proofs: proofs.filter((p) => on(p.link)),
  };
  const empty = e.entries.length === 0 && proofs.length === 0 && learned.length === 0;
  const save = () => platform.files.save('cv.json', new Blob([JSON.stringify(asJsonResume(cv), null, 1)], { type: 'application/json' }));
  return (
    <div className="record-cv">
      <div className="ll-row record-noprint record-cv__do">
        {/* An empty CV is no use to anyone yet, so then writing comes first. */}
        <Button variant={empty ? 'secondary' : 'primary'} icon={Printer} onClick={() => window.print()}>{t('record.cv.print')}</Button>
        <Button variant="quiet" icon={Download} onClick={save}>{t('record.cv.file')}</Button>
      </div>
      <Sheet cv={cv} />
      <div className="ll-stack record-noprint record-cv__edit">
        <Card title={t('record.cv.write')}>
          <div className="ll-stack-s">
            <div className="ll-row"><ButtonLink icon={Plus} to="/record/cv/add" variant={empty ? 'primary' : 'secondary'}>{t('record.entry.add')}</ButtonLink><Button icon={Pencil} onClick={() => setEditing(true)}>{t('record.cv.about')}</Button></div>
            {e.entries.length > 0 && <ul className="record-entries">{e.entries.map((x) => <li key={x.key}>{box(x.key, x.value.title)}<Link to={`/record/cv/entry/${encodeURIComponent(x.key)}`}>{t('record.entry.change')}<span className="ll-visually-hidden"> {x.value.title}</span></Link></li>)}</ul>}
          </div>
        </Card>
        {(proofs.length > 0 || learned.length > 0) && (
          <Card title={t('record.cv.from')}>
            {proofs.map((p) => box(p.link, t('record.cv.proof', { title: p.title, org: p.org })))}
            {learned.map((l) => box(`l${l.title}`, l.title))}
          </Card>
        )}
        <p className="ll-muted">{t('record.cv.never')}</p>
      </div>
      {editing && <EditAbout me={me} onClose={() => setEditing(false)} />}
    </div>
  );
}

function Sheet({ cv }: { cv: Cv }) {
  const t = useT();
  const skills = [...new Set([...cv.entries.filter((e) => e.kind === 'skill').map((e) => e.title), ...cv.proofs.flatMap((p) => p.skills)])];
  return (
    <article className="record-sheet" aria-label={t('record.cv.preview')}>
      <h2>{cv.name}</h2>
      {cv.about.headline && <p><strong>{cv.about.headline}</strong></p>}
      {cv.about.contact && <p>{cv.about.contact}</p>}
      {cv.about.about && <p className="record-sheet__text">{cv.about.about}</p>}
      {SECTIONS.map((kind) => {
        const list = cv.entries.filter((e) => e.kind === kind);
        if (kind === 'skill') return skills.length > 0 && <section key={kind}><h3>{t('record.kinds.skill')}</h3><p>{skills.join(', ')}</p></section>;
        return list.length > 0 && (
          <section key={kind}><h3>{t(`record.kinds.${kind}`)}</h3>
            {list.map((e, i) => <div key={i} className="record-sheet__entry"><p><strong>{e.title}</strong>{e.org && `, ${e.org}`}</p>{years(e) && <p>{years(e)}</p>}{e.details && <p className="record-sheet__text">{e.details}</p>}</div>)}
          </section>
        );
      })}
      {cv.proofs.length > 0 && (
        <section><h3>{t('record.kinds.works')}</h3>
          {cv.proofs.map((p) => <div key={p.link} className="record-sheet__entry"><p><strong>{p.title}</strong>, {p.org}</p><p>{t('record.cv.hours', { count: p.hours, date: formatDate(`${p.day}T12:00:00`) })} <a href={p.link}>{t('record.cv.checkIt')}</a></p></div>)}
        </section>
      )}
      {cv.learned.length > 0 && <section><h3>{t('record.kinds.learned')}</h3><ul>{cv.learned.map((l) => <li key={l.title}>{l.title}{l.at && `, ${formatDate(l.at)}`}</li>)}</ul><p className="record-sheet__note">{t('record.cv.own')}</p></section>}
    </article>
  );
}

function EditAbout({ me, onClose }: { me: About; onClose: () => void }) {
  const t = useT();
  const toast = useToast();
  const [v, setV] = useState({ headline: me.headline ?? '', contact: me.contact ?? '', about: me.about ?? '' });
  const save = (e: FormEvent) => {
    e.preventDefault();
    about.put('me', { headline: v.headline.trim() || undefined, contact: v.contact.trim() || undefined, about: v.about.trim() || undefined }).then(onClose, () => toast(t('record.failed')));
  };
  return (
    <Dialog title={t('record.cv.about')} onClose={onClose} actions={<><Button onClick={onClose}>{t('common.cancel')}</Button><Button type="submit" form="record-about" variant="primary">{t('common.save')}</Button></>}>
      <form id="record-about" className="ll-stack" onSubmit={save}>
        <TextField label={t('record.about.headline')} optional hint={t('record.about.headlineHint')} maxLength={100} value={v.headline} onChange={(e) => setV({ ...v, headline: e.target.value })} />
        <TextField label={t('record.about.contact')} optional maxLength={160} value={v.contact} onChange={(e) => setV({ ...v, contact: e.target.value })} />
        <TextArea label={t('record.about.about')} optional rows={4} maxLength={800} value={v.about} onChange={(e) => setV({ ...v, about: e.target.value })} />
      </form>
    </Dialog>
  );
}
