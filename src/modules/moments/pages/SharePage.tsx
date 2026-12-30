import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { ButtonLink, Finish, PageHeader } from '@/ui';
import { Shown } from '../parts/Card';
import { NotHere } from '../parts/NotHere';
import { Send } from '../parts/Send';
import { lists, moments } from '../store';
import '../moments.css';

export default function SharePage() {
  const t = useT();
  const go = useNavigate();
  const { id = '' } = useParams();
  const { status, entries } = useStore(moments);
  const all = useStore(lists).entries.map((e) => e.value);
  const [passed, setPassed] = useState(false);
  const m = entries.find((e) => e.key === id)?.value;
  if (status === 'loading') return null;
  if (!m?.own) return <NotHere />;
  const names = [...new Set((m.audience ?? []).flatMap((a) => all.find((l) => l.name === a)?.people ?? [a]))];
  if (passed) {
    return (
      <>
        <PageHeader title={t('moments.passed')} back={{ to: '/moments', label: t('moments.name') }} />
        <Finish arrived title={t('moments.passed.title')} actions={<ButtonLink variant="primary" to="/moments">{t('moments.back')}</ButtonLink>}><p>{t('moments.passed.body')}</p></Finish>
      </>
    );
  }
  return (
    <>
      <PageHeader title={t('moments.share')} intro={t('moments.share.intro')} back={{ to: '/moments', label: t('moments.name') }} />
      <div className="ll-stack ll-measure">
        <article className="moment" data-kind={m.copy.kind}><Shown copy={m.copy} /></article>
        <div><p><strong>{t('moments.share.for', { who: names.join(', ') })}</strong></p><p className="ll-muted">{t('moments.share.secret')}</p></div>
        <Send
          what={{ is: 'moment', copy: m.copy }} words={t('moments.send.words', { name: m.copy.from || t('moments.someone') })}
          onShared={() => void moments.put(id, { ...m, shared: true }).then(() => setPassed(true), () => go('/moments'))}
        />
        <p className="ll-muted">{t('moments.share.final')}</p>
      </div>
    </>
  );
}
