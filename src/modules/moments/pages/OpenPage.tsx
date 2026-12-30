import { FileUp, QrCode } from 'lucide-react';
import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { useProfile, useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, PageHeader, TextArea, useToast } from '@/ui';
import { Scanner } from '@/ui/qr/Scanner';
import { MAX_FILE, openIt, type Opened } from '../carry';
import { Shown } from '../parts/Card';
import { moments, replies } from '../store';
import '../moments.css';

/** Where a link from a friend leads. It opens for anyone, also before they have a name in LifeLink. */
export default function OpenPage() {
  const t = useT();
  const go = useNavigate();
  const toast = useToast();
  const profile = useProfile();
  const [params, setParams] = useSearchParams();
  const code = params.get('d');
  const [given, setGiven] = useState<Opened>();
  const [text, setText] = useState('');
  const [scanning, setScanning] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const known = useStore(moments).entries;
  const got = given ?? (code ? openIt(code) : undefined);
  const again = () => { setGiven(undefined); setParams({}, { replace: true }); };

  if (got?.ok) {
    const r = got.received;
    const from = (r.is === 'moment' ? r.copy.from : r.reply.from) || t('moments.someone');
    const about = r.is === 'reply' ? known.find((e) => e.key === r.reply.moment && e.value.own) : undefined;
    const have = r.is === 'moment' && known.some((e) => e.key === r.copy.id);
    const keep = () => {
      const work = r.is === 'moment' ? moments.put(r.copy.id, { copy: r.copy, own: false }) : replies.put(r.reply.id, r.reply);
      void work.then(() => go(`/moments/item/${r.is === 'moment' ? r.copy.id : r.reply.moment}`, { replace: true }), () => toast(t('moments.failed')));
    };
    return (
      <>
        <PageHeader title={t(r.is === 'moment' ? 'moments.got' : 'moments.got.reply')} intro={t('moments.got.from', { name: from })} back={profile ? { to: '/moments', label: t('moments.name') } : undefined} />
        <div className="ll-stack ll-measure">
          {r.is === 'moment' ? <article className="moment" data-kind={r.copy.kind}><Shown copy={r.copy} /></article> : <blockquote className="moment moment__text">{r.reply.text}</blockquote>}
          {!profile ? <><p>{t('moments.got.new')}</p><div><ButtonLink variant="primary" to="/">{t('moments.got.start')}</ButtonLink></div></>
            : r.is === 'reply' && !about ? <Banner tone="warn">{t('moments.got.noMoment')}</Banner>
            : have ? <div><ButtonLink variant="primary" to={`/moments/item/${r.is === 'moment' ? r.copy.id : ''}`}>{t('moments.got.have')}</ButtonLink></div>
            : <div className="ll-row"><Button variant="primary" onClick={keep}>{t('moments.keep')}</Button><Button onClick={() => void go('/moments', { replace: true })}>{t('moments.leave')}</Button></div>}
        </div>
      </>
    );
  }
  return (
    <>
      <PageHeader title={t('moments.open')} intro={t('moments.open.intro')} back={profile ? { to: '/moments', label: t('moments.name') } : undefined} />
      <div className="ll-stack ll-measure">
        {got && <Banner tone="warn" live>{t(`moments.refused.${got.why}`)}</Banner>}
        <form className="ll-stack-s" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { again(); setGiven(openIt(text)); } }}>
          <TextArea label={t('moments.open.paste')} rows={3} value={text} spellCheck={false} autoCapitalize="none" autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <div><Button type="submit" variant="primary">{t('moments.open.go')}</Button></div>
        </form>
        <div className="ll-row">
          <Button icon={FileUp} onClick={() => file.current?.click()}>{t('moments.open.file')}</Button>
          <Button icon={QrCode} onClick={() => setScanning(true)}>{t('moments.open.scan')}</Button>
        </div>
        <input
          ref={file} type="file" hidden data-testid="moment-file"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = '';
            if (!f) return;
            if (f.size > MAX_FILE * 1.4) setGiven({ ok: false, why: 'too-big' });
            else void f.text().then((s) => setGiven(openIt(s)), () => setGiven({ ok: false, why: 'damaged' }));
          }}
        />
        {scanning && <Scanner accept={(c) => c.includes('#/moments/open?d=')} title={t('moments.open.scan')} body={t('moments.scan.body')} denied={t('moments.scan.denied')} picture={t('moments.scan.picture')} onClose={() => setScanning(false)} onCode={(c) => { setScanning(false); setGiven(openIt(c)); }} />}
      </div>
    </>
  );
}
