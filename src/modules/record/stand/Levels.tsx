import { Check, LockKeyhole } from 'lucide-react';
import { useT } from '@/core';
import { ButtonLink } from '@/ui';
import { listFor, type Stand } from './dues';

/**
 * The way in, in four steps. Help is on the second, before any proof, and stays there. The last one is not LifeLink's to
 * give: only a government that takes part can confirm a citizen, so nothing here ever shows it as reached.
 */
export function Levels({ me, country, iso }: { me: Stand; country?: string; iso?: string }) {
  const t = useT();
  const list = listFor(iso);
  const papers = me.parts.papers;
  const steps = [
    { id: 'look', open: true }, { id: 'help', open: true },
    { id: 'prove', open: papers === 'ok', next: papers !== 'ok' }, { id: 'full', open: false },
  ];
  return (
    <section aria-labelledby="stand-levels" className="ll-stack-s">
      <h2 id="stand-levels">{t('record.level')}</h2>
      <ol className="stand-levels">
        {steps.map((s, i) => (
          <li key={s.id} data-state={s.open ? 'open' : s.next ? 'next' : 'later'}>
            <span className="stand-levels__dot" aria-hidden>{s.open ? <Check size={18} strokeWidth={3} /> : s.id === 'full' ? <LockKeyhole size={16} /> : i + 1}</span>
            <div>
              <strong>{t(`record.level.${s.id}`)}</strong>
              <p>{t(s.id === 'prove' && s.open ? 'record.level.prove.have' : `record.level.${s.id}.body`, { country: country ?? '' })}</p>
              {s.next && <ButtonLink to={me.who === 'other' || !me.who || !list ? '/services/topic/documents' : `/record/due/${list.identity}`}>{t('record.level.prove.go')}</ButtonLink>}
            </div>
          </li>
        ))}
      </ol>
      <p className="ll-muted">{t('record.level.never')}</p>
    </section>
  );
}
