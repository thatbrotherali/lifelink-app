import { CircleCheck, Send as SendIcon, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { formatDate, useProfile, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, Dialog, PageHeader, TextArea, useToast } from '@/ui';
import { Shown } from '../parts/Card';
import { NotHere } from '../parts/NotHere';
import { Send } from '../parts/Send';
import { LENGTH, moments, removeMoment, replies, type Reply } from '../store';
import '../moments.css';

export default function ItemPage() {
  const t = useT();
  const go = useNavigate();
  const toast = useToast();
  const { id = '' } = useParams();
  const { status, entries } = useStore(moments);
  const answers = useStore(replies).entries.map((e) => e.value).filter((r) => r.moment === id).sort((a, b) => a.at.localeCompare(b.at));
  const [removing, setRemoving] = useState(false);
  const m = entries.find((e) => e.key === id)?.value;
  if (status === 'loading') return null;
  if (!m) return <NotHere />;
  const from = m.copy.from || t('moments.someone');
  const change = (patch: Partial<typeof m>) => void moments.put(id, { ...m, ...patch }).catch(() => toast(t('moments.failed')));
  return (
    <>
      <PageHeader title={m.own ? t('moments.yours') : t('moments.from', { name: from })} back={{ to: '/moments', label: t('moments.name') }} />
      <div className="ll-stack ll-measure">
        <article className="moment" data-kind={m.copy.kind}><Shown copy={m.copy} mine={m.own ? t('moments.you') : undefined} /></article>
        {m.demo && <Banner tone="warn">{t('moments.demo.on')}</Banner>}
        {!m.own && !m.demo && <p className="ll-muted">{t('moments.unverified.long')}</p>}
        {m.own ? (
          <>
            <section className="ll-stack-s" aria-labelledby="moment-replies">
              <h2 id="moment-replies">{t('moments.replies.title')}</h2>
              <p className="ll-muted">{t('moments.replies.private')}</p>
              {answers.length ? answers.map((r) => <div key={r.id} className="moment"><strong>{r.from || t('moments.someone')}</strong><span className="ll-muted">{formatDate(new Date(r.at), { dateStyle: 'medium', timeStyle: 'short' })}</span><p className="moment__text">{r.text}</p></div>) : <p>{t('moments.replies.none')}</p>}
            </section>
            <div className="ll-row">
              <ButtonLink icon={SendIcon} to={`/moments/item/${id}/share`}>{t(m.shared ? 'moments.share.again' : 'moments.share')}</ButtonLink>
              {(m.copy.kind === 'need' || m.copy.kind === 'offer') && <Button icon={CircleCheck} aria-pressed={!!m.sorted} onClick={() => change({ sorted: m.sorted ? undefined : true })}>{t('moments.sorted')}</Button>}
            </div>
          </>
        ) : !m.demo && <Answer moment={id} name={from} help={m.copy.kind === 'need'} />}
        <div><Button variant="quiet" icon={Trash2} onClick={() => setRemoving(true)}>{t('moments.remove')}</Button></div>
      </div>
      {removing && (
        <Dialog title={t('moments.remove.title')} onClose={() => setRemoving(false)} actions={<><Button onClick={() => setRemoving(false)}>{t('moments.remove.no')}</Button><Button variant="danger" onClick={() => void removeMoment(id).then(() => go('/moments', { replace: true }), () => toast(t('moments.failed')))}>{t('moments.remove.yes')}</Button></>}>
          <p>{t('moments.remove.body')}</p>
        </Dialog>
      )}
    </>
  );
}

function Answer({ moment, name, help }: { moment: string; name: string; help: boolean }) {
  const t = useT();
  const profile = useProfile();
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const [reply, setReply] = useState<Reply>();
  if (reply) return <section className="ll-stack" aria-label={t('moments.reply.ready')}><h2>{t('moments.reply.ready')}</h2><blockquote className="moment moment__text">{reply.text}</blockquote><Send what={{ is: 'reply', reply }} words={t('moments.reply.words', { name: reply.from || t('moments.someone') })} /><div><Button variant="quiet" onClick={() => setReply(undefined)}>{t('moments.reply.change')}</Button></div></section>;
  return (
    <form className="ll-stack-s" noValidate onSubmit={(e) => { e.preventDefault(); setError(!text.trim()); if (text.trim()) setReply({ id: crypto.randomUUID(), moment, from: profile?.name ?? '', at: new Date().toISOString(), text: text.trim() }); }}>
      <TextArea label={t(help ? 'moments.reply.help' : 'moments.reply.to', { name })} hint={t('moments.reply.only', { name })} value={text} rows={3} maxLength={LENGTH.text} error={error ? t('moments.reply.empty') : undefined} onChange={(e) => setText(e.target.value)} />
      <div><Button type="submit" variant="primary">{t('moments.reply.make')}</Button></div>
    </form>
  );
}
