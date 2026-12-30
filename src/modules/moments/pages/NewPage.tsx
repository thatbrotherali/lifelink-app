import { ImagePlus, X } from 'lucide-react';
import { useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useCircle, useProfile, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Checkbox, PageHeader, TextArea, TextField, useToast } from '@/ui';
import { checkFound } from '../carry';
import { ICONS } from '../parts/Card';
import { smallPhoto } from '../photo';
import { KINDS, LENGTH, lists, moments, type Found, type Kind } from '../store';
import '../moments.css';

/** What another part of LifeLink handed over, such as a song or a public post. Checked like anything from outside. */
function handed(params: URLSearchParams): Found | undefined {
  if (!params.get('title')) return undefined;
  try {
    return checkFound({ title: params.get('title')!.slice(0, LENGTH.title), by: (params.get('by') ?? '').slice(0, LENGTH.title), to: params.get('to'), link: params.get('link') });
  } catch {
    return undefined;
  }
}

export default function NewPage() {
  const t = useT();
  const go = useNavigate();
  const toast = useToast();
  const profile = useProfile();
  const [params] = useSearchParams();
  const [found] = useState(() => handed(params));
  const [kind, setKind] = useState<Kind>(found ? 'found' : 'news');
  const [text, setText] = useState('');
  const [title, setTitle] = useState('');
  const [link, setLink] = useState('');
  const [photo, setPhoto] = useState<{ data: string; alt: string }>();
  const [who, setWho] = useState<string[]>([]);
  const [error, setError] = useState<{ text?: string; who?: string; link?: string }>({});
  const file = useRef<HTMLInputElement>(null);
  const mine = useStore(lists).entries.map((e) => e.value);
  const circle = useCircle();
  const people = circle.status === 'open' ? circle.people.filter((p) => !p.demo) : [];
  const left = LENGTH.text - text.length;
  const choices = [...mine.map((l) => ({ name: l.name, detail: l.people.join(', ') })), ...people.map((p) => ({ name: p.name, detail: '' }))];

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const own = kind === 'found' && !found && title.trim() ? { title: title.trim(), ...(link.trim() && { link: link.trim() }) } : undefined;
    const problems = {
      ...(!text.trim() && !photo && !found && !own && { text: t('moments.error.empty') }),
      ...(!who.length && { who: t('moments.error.who') }),
      ...(own?.link && !(URL.canParse(own.link) && own.link.startsWith('https:')) && { link: t('moments.error.link') }),
    };
    setError(problems);
    if (Object.keys(problems).length) return;
    const id = crypto.randomUUID();
    void moments.put(id, {
      own: true, audience: who,
      copy: { id, from: profile?.name ?? '', at: new Date().toISOString(), kind, text: text.trim(), ...(photo && { photo: { data: photo.data, alt: photo.alt.trim() } }), ...((found ?? own) && { found: found ?? own }) },
    }).then(() => go(`/moments/item/${id}/share`, { replace: true }), () => toast(t('moments.failed')));
  };
  return (
    <>
      <PageHeader title={t('moments.new')} back={{ to: '/moments', label: t('moments.name') }} />
      <form className="ll-stack ll-measure" onSubmit={submit} noValidate>
        <fieldset className="moments-kinds">
          <legend>{t('moments.kind')}</legend>
          {KINDS.filter((k) => !found || k === 'found').map((k) => {
            const Icon = ICONS[k];
            return <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} /><span><Icon size={22} aria-hidden />{t(`moments.kind.${k}`)}</span></label>;
          })}
        </fieldset>
        {found && <div className="moment__found"><span><strong>{found.title}</strong>{found.by && <span>{found.by}</span>}</span></div>}
        <TextArea label={t('moments.words')} hint={left < 50 ? t('moments.words.left', { count: left }) : undefined} value={text} maxLength={LENGTH.text} rows={4} optional={!!found || !!photo} error={error.text} onChange={(e) => setText(e.target.value)} />
        {kind === 'found' && !found && (
          <>
            <TextField label={t('moments.found.title')} value={title} maxLength={LENGTH.title} onChange={(e) => setTitle(e.target.value)} />
            <TextField label={t('moments.found.link')} optional type="url" value={link} maxLength={1500} error={error.link} onChange={(e) => setLink(e.target.value)} />
          </>
        )}
        {kind === 'need' && <Banner tone="info"><p>{t('moments.need.note')}</p></Banner>}
        <div className="ll-stack-s">
          {photo ? (
            <>
              <img className="moment__photo" src={photo.data} alt="" />
              <TextField label={t('moments.photo.alt')} optional value={photo.alt} maxLength={LENGTH.alt} onChange={(e) => setPhoto({ ...photo, alt: e.target.value })} />
              <div><Button icon={X} onClick={() => setPhoto(undefined)}>{t('moments.photo.remove')}</Button></div>
            </>
          ) : <div><Button icon={ImagePlus} onClick={() => file.current?.click()}>{t('moments.photo.add')}</Button></div>}
          <p className="ll-muted">{t('moments.photo.note')}</p>
          <input
            ref={file} type="file" accept="image/*" hidden data-testid="moment-photo"
            onChange={(e) => {
              const f = e.target.files?.[0];
              e.target.value = '';
              if (f) void smallPhoto(f).then((data) => (data ? setPhoto({ data, alt: '' }) : toast(t('moments.photo.bad'))));
            }}
          />
        </div>
        <fieldset className="moments-who">
          <legend>{t('moments.who')}</legend>
          {choices.length ? choices.map((c) => <Checkbox key={c.name} label={<>{c.name}{c.detail && <span className="ll-muted"> ({c.detail})</span>}</>} checked={who.includes(c.name)} onChange={(on) => setWho(on ? [...who, c.name] : who.filter((x) => x !== c.name))} />) : <><p>{t('moments.who.none')}</p><div><ButtonLink to="/moments/lists">{t('moments.lists.make')}</ButtonLink></div></>}
          {error.who && <p className="ll-field__error" role="alert">{error.who}</p>}
        </fieldset>
        <div><Button type="submit" variant="primary">{t('moments.check')}</Button></div>
      </form>
    </>
  );
}
