import { useT } from '@/core';
import { ButtonLink } from '@/ui';
import { inSession, startingPoints, unfinished } from '../state';
import { useStart } from './hooks';
import '../start.css';

/** On the Learn page: an invitation, then "continue", then the starting points. */
export function StartCard() {
  const t = useT();
  const { ready, state } = useStart();
  if (!ready) return null;
  const waiting = state && unfinished(state);
  const points = state && !waiting ? startingPoints(state) : [];
  return (
    <section className="learn-start-card" aria-labelledby="learn-start">
      <div className="learn-start-card__text">
        <h2 id="learn-start">{t(points.length > 0 ? 'learn.place.yours' : 'learn.place.name')}</h2>
        {points.length > 0 ? (
          <dl className="learn-start-card__points">
            {/* The one the member wanted first. The others are a tap away. */}
            {points.slice(0, 1).map((p) => <div key={p.subject}><dt>{t(`learn.place.subject.${p.subject}`)}</dt><dd>{t(`learn.place.at.${p.subject}.${p.use}`)}</dd></div>)}
          </dl>
        ) : (
          <p>{waiting ? t('learn.place.card.continue', { number: inSession(state).length + 1 }) : t('learn.place.card.invite')}</p>
        )}
      </div>
      {points.length > 0 ? (
        <ButtonLink to="/learn/start/results">{t('learn.place.card.see')}</ButtonLink>
      ) : waiting ? (
        <ButtonLink to="/learn/start/question">{t('learn.place.continue')}</ButtonLink>
      ) : (
        <ButtonLink to="/learn/start">{t('learn.place.card.look')}</ButtonLink>
      )}
    </section>
  );
}
