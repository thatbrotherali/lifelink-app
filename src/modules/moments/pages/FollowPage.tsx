import { BadgeCheck, Send, Trash2, UserPlus } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { useOnline } from '@/platform';
import { Banner, Button, Dialog, IconButton, PageHeader, SegmentedControl, TextField, useToast } from '@/ui';
import { findBluesky, findMastodon, keyOf, makePage, pages, prefs, readAddress, today, voices, whoIs, type Network, type Post, type Voice } from '../follow';
import nets from '../networks.json';
import { Out } from '../parts/Out';
import '../moments.css';

/** Names who will be contacted before the first time, for each network. */
function useContact() {
  const { entries } = useStore(prefs);
  const [asking, setAsking] = useState<{ who: string[]; go: () => void }>();
  const contact = (who: string[], go: () => void) => {
    const fresh = [...new Set(who)].filter((w) => !entries.some((e) => e.key === `contact:${w}`));
    if (fresh.length) setAsking({ who: fresh, go });
    else go();
  };
  return { contact, dialog: asking && <Ask who={asking.who} go={asking.go} onClose={() => setAsking(undefined)} /> };
}
function Ask({ who, go, onClose }: { who: string[]; go: () => void; onClose: () => void }) {
  const t = useT();
  const names = who.join(', ');
  return (
    <Dialog title={t('moments.contact.title', { who: names })} onClose={onClose} actions={<><Button onClick={onClose}>{t('moments.contact.no')}</Button><Button variant="primary" onClick={() => { void Promise.all(who.map((w) => prefs.put(`contact:${w}`, true))).catch(() => undefined); onClose(); go(); }}>{t('moments.contact.yes')}</Button></>}>
      <p>{t('moments.contact.body', { who: names })}</p>
    </Dialog>
  );
}

export default function FollowPage() {
  const t = useT();
  const online = useOnline();
  const age = useStore(prefs);
  const followed = useStore(voices);
  const last = useStore(pages).entries.find((e) => e.key === 'latest')?.value;
  const { contact, dialog } = useContact();
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [failed, setFailed] = useState(false);
  const [no, setNo] = useState(false);
  const all = followed.entries.map((e) => e.value);
  const fresh = last?.day === today();
  const header = <PageHeader title={t('moments.follow')} intro={t('moments.follow.long')} back={{ to: '/moments', label: t('moments.name') }} />;
  if (age.status === 'loading' || followed.status === 'loading') return header;
  if (!age.entries.some((e) => e.key === 'adult')) {
    return (
      <>
        {header}
        <div className="ll-stack ll-measure">
          {no ? <Banner tone="info">{t('moments.age.no')}</Banner> : <><h2>{t('moments.age')}</h2><p>{t('moments.age.why')}</p><div className="ll-row"><Button variant="primary" onClick={() => void prefs.put('adult', true)}>{t('moments.age.yes')}</Button><Button onClick={() => setNo(true)}>{t('moments.age.under')}</Button></div></>}
        </div>
      </>
    );
  }
  const make = () => contact(all.map(whoIs), () => {
    setBusy(true);
    setFailed(false);
    void makePage(all).then((p) => setFailed(p.failed.length === all.length), () => setFailed(true)).finally(() => setBusy(false));
  });
  return (
    <>
      {header}
      <div className="ll-stack ll-measure">
        {!online && <Banner tone="warn">{t('moments.follow.offline')}</Banner>}
        {failed && <Banner tone="warn" live>{t('moments.follow.failed')}</Banner>}
        {all.length > 0 && !fresh && <div className="ll-row"><Button variant="primary" disabled={busy || !online} onClick={make}>{t(busy ? 'moments.follow.making' : 'moments.follow.get')}</Button></div>}
        {last && (
          <section className="ll-stack" aria-labelledby="follow-page">
            <h2 id="follow-page">{fresh ? t('moments.follow.today') : t('moments.follow.last', { day: formatDate(new Date(`${last.day}T12:00:00`), { dateStyle: 'full' }) })}</h2>
            {last.failed.length > 0 && <Banner tone="warn">{t('moments.follow.some', { who: last.failed.join(', ') })}</Banner>}
            {last.posts.map((p) => <PublicPost key={p.link} post={p} />)}
            <div className="moments-end"><strong>{t('moments.follow.end')}</strong><span>{t('moments.follow.end.body')}</span></div>
          </section>
        )}
        <section className="ll-stack-s" aria-labelledby="follow-voices">
          <h2 id="follow-voices">{t('moments.voices')}</h2>
          {all.length ? <ul className="moments-list moments-lists">{all.map((v) => <li key={keyOf(v)}><span><strong>{v.name}</strong><span className="ll-muted">{t('moments.voice.on', { handle: v.handle, who: whoIs(v) })}</span></span><IconButton icon={Trash2} label={t('moments.voices.stop', { name: v.name })} onClick={() => void voices.delete(keyOf(v))} /></li>)}</ul> : <p>{t('moments.voices.none')}</p>}
          {all.length > 0 && fresh && <p className="ll-muted">{t('moments.voices.next')}</p>}
          {adding ? <AddVoice contact={contact} onDone={() => setAdding(false)} /> : <div><Button icon={UserPlus} variant={all.length ? 'secondary' : 'primary'} onClick={() => setAdding(true)}>{t('moments.voices.add')}</Button></div>}
        </section>
      </div>
      {dialog}
    </>
  );
}

function PublicPost({ post: p }: { post: Post }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const host = new URL(p.link).host.replace('bsky.app', nets.bluesky.name);
  const share = `/moments/new?${new URLSearchParams({ title: (p.about?.title ?? p.text).slice(0, 150), by: p.name, link: p.about?.link ?? p.link })}`;
  return (
    <article className="moment">
      <div><strong>{p.name}</strong> <span className="ll-muted">{t('moments.post.when', { who: host, time: formatDate(new Date(p.at), { dateStyle: 'medium', timeStyle: 'short' }) })}</span></div>
      <p className="moment__text">{p.text}</p>
      {p.about && p.about.title !== p.text && <p className="ll-muted">{p.about.title}</p>}
      {p.pictures.length > 0 && (open ? p.pictures.map((x) => <img key={x.url} className="moment__photo" src={x.url} alt={x.alt || t('moments.photo.noWords')} referrerPolicy="no-referrer" />) : <div><Button onClick={() => setOpen(true)}>{t('moments.post.pictures', { count: p.pictures.length, who: host })}</Button></div>)}
      <footer>
        {p.about && <Out url={p.about.link} label={t('moments.post.read')} />}
        <Out url={p.link} name={host} label={t('moments.post.open', { who: host })} />
        <Link className="ll-button ll-button--secondary" to={share}><Send size={20} aria-hidden />{t('moments.post.share')}</Link>
      </footer>
    </article>
  );
}

function AddVoice({ contact, onDone }: { contact: (who: string[], go: () => void) => void; onDone: () => void }) {
  const t = useT();
  const toast = useToast();
  const [network, setNetwork] = useState<Network>('bluesky');
  const [text, setText] = useState('');
  const [state, setState] = useState<{ is: 'idle' | 'busy' | 'failed' | 'address' } | { is: 'here'; list: Voice[] }>({ is: 'idle' });
  const look = (e: FormEvent) => {
    e.preventDefault();
    const q = text.trim();
    if (!q) return;
    const address = network === 'mastodon' ? readAddress(q) : undefined;
    if (network === 'mastodon' && !address) return setState({ is: 'address' });
    contact([address ? address.server : nets.bluesky.name], () => {
      setState({ is: 'busy' });
      (address ? findMastodon(address).then((v) => [v]) : findBluesky(q)).then((list) => setState({ is: 'here', list }), () => setState({ is: 'failed' }));
    });
  };
  return (
    <form className="moment ll-stack" onSubmit={look} noValidate aria-label={t('moments.voices.add')}>
      <SegmentedControl label={t('moments.voices.where')} value={network} onChange={(n) => { setNetwork(n); setState({ is: 'idle' }); }} options={[{ value: 'bluesky', label: t('moments.net.bluesky') }, { value: 'mastodon', label: t('moments.net.mastodon') }]} />
      <TextField type="search" label={t(`moments.voices.find.${network}`)} value={text} maxLength={100} autoCapitalize="none" autoComplete="off" error={state.is === 'address' ? t('moments.voices.address') : undefined} onChange={(e) => setText(e.target.value)} />
      <div className="ll-row"><Button type="submit" variant="primary" disabled={state.is === 'busy'}>{t(state.is === 'busy' ? 'moments.voices.looking' : 'moments.voices.look')}</Button><Button onClick={onDone}>{t('moments.voices.done')}</Button></div>
      {state.is === 'failed' && <Banner tone="warn" live>{t('moments.voices.failed')}</Banner>}
      {state.is === 'here' && (
        <div className="ll-stack-s">
          <p role="status">{t(state.list.length ? `moments.voices.found.${network}` : 'moments.voices.nobody')}</p>
          <ul className="moments-list moments-lists">
            {state.list.map((v) => (
              <li key={keyOf(v)}>
                <span><strong>{v.name}</strong><span className="ll-muted">{v.handle}</span>{v.checked && <span className="moments-checked"><BadgeCheck size={18} aria-hidden />{t('moments.voices.checked')}</span>}</span>
                <Button aria-label={t('moments.voices.follow.label', { name: v.name })} onClick={() => void voices.put(keyOf(v), v).then(() => { toast(t('moments.voices.added', { name: v.name })); onDone(); }, () => toast(t('moments.failed')))}>{t('moments.voices.follow')}</Button>
              </li>
            ))}
          </ul>
          <p className="ll-muted">{t('moments.voices.warn')}</p>
        </div>
      )}
    </form>
  );
}
