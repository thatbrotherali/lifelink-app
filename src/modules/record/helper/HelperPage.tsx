import { Trash2 } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { formatDate, useStore, useT, vault } from '@/core';
import { Banner, Button, Card, Checkbox, IconButton, ListRow, PageHeader, TextField, useToast } from '@/ui';
import { helpers, TOGETHER, type Help } from './store';
import '../record.css';

export default function HelperPage() {
  const t = useT();
  const toast = useToast();
  const { status, entries } = useStore(helpers);
  const now = entries.find((e) => !e.value.end);
  const past = entries.filter((e) => e.value.end).sort((a, b) => b.value.start.localeCompare(a.value.start));
  const failed = () => toast(t('record.failed'));
  const finish = () => {
    if (!now) return;
    // Whatever they opened together closes when the helper goes.
    vault.lock();
    void helpers.put(now.key, { ...now.value, end: new Date().toISOString() }).then(() => toast(t('record.helper.done', { name: now.value.name })), failed);
  };
  return (
    <>
      <PageHeader title={t('record.helper')} intro={t('record.helper.intro')} back={{ to: '/record', label: t('record.name') }} />
      {status !== 'loading' && (
        <div className="ll-stack ll-measure">
          {now ? (
            <section className="stand-focus" aria-labelledby="helper-now">
              <h2 id="helper-now">{t('record.helper.now', { name: now.value.name })}</h2>
              <p>{t('record.helper.since', { time: formatDate(now.value.start, { hour: 'numeric', minute: '2-digit' }) })}</p>
              <ul className="ll-list">{now.value.what.map((w) => <ListRow key={w} title={t(`record.helper.what.${w}`)} to={TOGETHER[w]!} />)}</ul>
              <div><Button variant="primary" onClick={finish}>{t('record.helper.finish')}</Button></div>
              <p>{t('record.helper.finish.note')}</p>
            </section>
          ) : null}
          <Card title={t('record.helper.safe')}><ul className="stand-rules">{(['hold', 'pass', 'free', 'stop'] as const).map((r) => <li key={r}>{t(`record.helper.safe.${r}`)}</li>)}</ul></Card>
          {!now && <Start onFail={failed} />}
          {past.length > 0 && (
            <section className="ll-stack-s" aria-labelledby="helper-past">
              <h2 id="helper-past">{t('record.helper.past')}</h2>
              <ul className="stand-past">{past.map((e) => (
                <li key={e.key}>
                  <div><strong>{e.value.name}</strong>{e.value.from && `, ${e.value.from}`}<p className="ll-muted">{formatDate(e.value.start)}: {e.value.what.map((w) => t(`record.helper.what.${w}`)).join(', ')}</p></div>
                  <IconButton icon={Trash2} label={t('record.helper.remove', { name: e.value.name })} onClick={() => void helpers.delete(e.key).catch(failed)} />
                </li>
              ))}</ul>
            </section>
          )}
          <p className="ll-muted">{t('record.helper.note')}</p>
        </div>
      )}
    </>
  );
}

function Start({ onFail }: { onFail: () => void }) {
  const t = useT();
  const [name, setName] = useState('');
  const [from, setFrom] = useState('');
  const [what, setWhat] = useState<string[]>([]);
  const [error, setError] = useState<'name' | 'what'>();
  const busy = useRef(false);
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('name');
    if (what.length === 0) return setError('what');
    if (busy.current) return;
    busy.current = true;
    const help: Help = { name: name.trim(), from: from.trim() || undefined, what: Object.keys(TOGETHER).filter((w) => what.includes(w)), start: new Date().toISOString() };
    await helpers.put(crypto.randomUUID(), help).then(() => window.scrollTo(0, 0), onFail);
    busy.current = false;
  };
  return (
    <form className="ll-stack" onSubmit={(e) => void submit(e)} noValidate>
      <TextField label={t('record.helper.name')} maxLength={60} value={name} error={error === 'name' ? t('record.helper.name.error') : undefined} onChange={(e) => { setName(e.target.value); setError(undefined); }} />
      <TextField label={t('record.helper.from')} hint={t('record.helper.from.hint')} optional maxLength={80} value={from} onChange={(e) => setFrom(e.target.value)} />
      <fieldset className="stand-choose"><legend>{t('record.helper.what')}</legend>{Object.keys(TOGETHER).map((w) => <Checkbox key={w} label={t(`record.helper.what.${w}`)} checked={what.includes(w)} onChange={(yes) => { setWhat((l) => (yes ? [...l, w] : l.filter((x) => x !== w))); setError(undefined); }} />)}</fieldset>
      {error === 'what' && <Banner tone="warn" live>{t('record.helper.what.error')}</Banner>}
      <div><Button type="submit" variant="primary">{t('record.helper.start')}</Button></div>
    </form>
  );
}
