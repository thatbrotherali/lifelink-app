import { useState } from 'react';
import { useT } from '@/core';
import { Banner, Select, Tag } from '@/ui';
import data from '../content/changes.json';
import { Header, PaperLink } from '../parts';

/** From the easiest to the hardest. */
const KINDS = ['letter', 'agreement', 'policy', 'rule', 'act'] as const;
const FACTS = ['goal', 'today', 'gap'] as const;

export default function ChangesPage() {
  const t = useT();
  const [kind, setKind] = useState('all');
  const free = data.filter((c) => c.kind === 'letter' || c.kind === 'agreement').length;
  return (
    <>
      <Header title={t('credits.changes')} intro={t('credits.changes.intro')} />
      <div className="ll-stack credits ll-measure">
        <p><strong>{t('credits.changes.sum', { free, count: data.length, act: data.filter((c) => c.kind === 'act').length })}</strong></p>
        <Banner tone="info" title={t('credits.changes.none')} />
        <Select label={t('credits.changes.kind')} value={kind} onChange={(e) => setKind(e.target.value)} options={['all', ...KINDS].map((k) => ({ value: k, label: t(`credits.changes.${k}`) }))} />
        {KINDS.filter((k) => kind === 'all' || k === kind).map((k) => (
          <section key={k} className="ll-stack-s" aria-labelledby={`changes-${k}`}>
            <h2 id={`changes-${k}`}>{t(`credits.changes.${k}`)}</h2>
            <p>{t(`credits.changes.${k}.body`)}</p>
            {data.filter((c) => c.kind === k).map((c) => (
              <details key={c.id} className="credits-decision">
                <summary><span><strong>{c.title}</strong><span>{c.office}</span></span><Tag>{t(`credits.changes.stage.${c.stage}`)}</Tag></summary>
                <dl className="credits-proof">
                  {FACTS.map((f) => <div key={f}><dt>{t(`credits.changes.${f}`)}</dt><dd>{c[f]}</dd></div>)}
                  <div><dt>{t('credits.changes.options')}</dt><dd><ul>{c.options.map((o) => <li key={o}>{o}</li>)}</ul></dd></div>
                  <div><dt>{t('credits.changes.best')}</dt><dd>{c.best}</dd></div>
                  <div><dt>{t('credits.changes.now')}</dt><dd>{c.now}</dd></div>
                  {c.precedent && <div><dt>{t('credits.changes.precedent')}</dt><dd>{c.precedent}</dd></div>}
                  <div><dt>{t('credits.changes.ask')}</dt><dd>{c.ask}</dd></div>
                </dl>
                {c.source ? <p><a href={c.source.url} target="_blank" rel="noreferrer">{t('credits.changes.source', { name: c.source.name })}</a></p> : <p>{t('credits.changes.nosource')}</p>}
                {c.papers.map((p) => <PaperLink key={p} id={p} />)}
              </details>
            ))}
          </section>
        ))}
        <PaperLink id="L7" />
      </div>
    </>
  );
}
