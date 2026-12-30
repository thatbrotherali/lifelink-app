import { Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useCircle, useStore, useT } from '@/core';
import { Button, Checkbox, IconButton, PageHeader, TextField, useToast } from '@/ui';
import { LENGTH, lists } from '../store';
import '../moments.css';

export default function ListsPage() {
  const t = useT();
  const toast = useToast();
  const { status, entries } = useStore(lists);
  const circle = useCircle();
  const known = circle.status === 'open' ? circle.people.filter((p) => !p.demo).map((p) => p.name) : [];
  const [name, setName] = useState('');
  const [chosen, setChosen] = useState<string[]>([]);
  const [others, setOthers] = useState('');
  const [error, setError] = useState(false);
  const ideas = [t('moments.lists.family'), t('moments.lists.friends'), t('moments.lists.street')].filter((x) => !entries.some((e) => e.value.name === x));
  const add = (e: FormEvent) => {
    e.preventDefault();
    const n = name.trim();
    setError(!n);
    if (!n) return;
    const people = [...new Set([...chosen, ...others.split(/[,\n]/).map((x) => x.trim().slice(0, LENGTH.name)).filter(Boolean)])];
    void lists.put(n.toLowerCase(), { name: n, people }).then(() => { setName(''); setChosen([]); setOthers(''); }, () => toast(t('moments.failed')));
  };
  return (
    <>
      <PageHeader title={t('moments.lists')} intro={t('moments.lists.intro')} back={{ to: '/moments', label: t('moments.name') }} />
      <div className="ll-stack ll-measure">
        {status === 'ready' && !entries.length && <p>{t('moments.lists.none')}</p>}
        {entries.length > 0 && <ul className="moments-list moments-lists">{entries.map((e) => <li key={e.key}><span><strong>{e.value.name}</strong><span className="ll-muted">{e.value.people.join(', ') || t('moments.lists.nobody')}</span></span><IconButton icon={Trash2} label={t('moments.lists.remove', { name: e.value.name })} onClick={() => void lists.delete(e.key)} /></li>)}</ul>}
        <form className="ll-stack" noValidate onSubmit={add} aria-labelledby="new-list">
          <h2 id="new-list">{t('moments.lists.make')}</h2>
          {ideas.length > 0 && <div className="ll-row">{ideas.map((x) => <Button key={x} onClick={() => setName(x)}>{x}</Button>)}</div>}
          <TextField label={t('moments.lists.name')} value={name} maxLength={LENGTH.list} error={error ? t('moments.lists.error') : undefined} onChange={(e) => setName(e.target.value)} />
          {known.length > 0 && <fieldset className="moments-who"><legend>{t('moments.lists.known')}</legend>{known.map((p) => <Checkbox key={p} label={p} checked={chosen.includes(p)} onChange={(on) => setChosen(on ? [...chosen, p] : chosen.filter((x) => x !== p))} />)}</fieldset>}
          <TextField label={t('moments.lists.others')} hint={t('moments.lists.others.hint')} optional value={others} maxLength={500} onChange={(e) => setOthers(e.target.value)} />
          <div><Button type="submit" variant="primary">{t('moments.lists.save')}</Button></div>
        </form>
      </div>
    </>
  );
}
