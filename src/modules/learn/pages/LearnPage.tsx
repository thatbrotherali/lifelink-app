import { BookMarked, FolderOpen, Layers, NotebookPen, Scale, Search, Target } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router';
import { formatDate, useStore, useT } from '@/core';
import { Button, ButtonLink, ListRow, PageHeader, ProgressRing, TextField, type IconType } from '@/ui';
import { listCatalogue } from '../adapters';
import { providers } from '../adapters/link';
import { courseMinutes, courses } from '../courses';
import { useLoaded, useProgressOf } from '../parts/hooks';
import { timeText } from '../parts/Items';
import { topicIcons } from '../parts/topics';
import { progress } from '../progress';
import { GAMES, type GameId } from '../games/types';
import { StartCard } from '../start/parts/StartCard';
import { TOPICS, type ItemRef } from '../types';
import '../learn.css';

const newestCheck = providers.map((p) => p.checked).sort().at(-1)!;

const gameIcons: Record<GameId, IconType> = { decision: Scale, memory: Layers, focus: Target };

export default function LearnPage() {
  const t = useT();
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const items = useLoaded(listCatalogue) ?? [];
  const find = (e: FormEvent) => {
    e.preventDefault();
    void navigate('/learn/find', { state: { text } });
  };
  return (
    <>
      <PageHeader title={t('learn.name')} intro={t('learn.intro')}><OwnCourse /></PageHeader>
      <StartCard />
      <div className="learn-front">
        <div className="learn-front__find">
          <form role="search" className="learn-search" onSubmit={find}>
            <TextField type="search" label={t('learn.search')} hint={t('learn.search.hint')} value={text} onChange={(e) => setText(e.target.value)} />
            <Button type="submit" icon={Search}>{t('learn.search.action')}</Button>
          </form>
          <section aria-labelledby="learn-needs" className="learn-needs">
            <h2 id="learn-needs">{t('learn.needs')}</h2>
            <ul>
              {TOPICS.map((topic) => {
                const Icon = topicIcons[topic];
                return (
                  <li key={topic}>
                    <Link to={`/learn/find?need=${topic}`}>
                      <Icon size={26} strokeWidth={1.75} aria-hidden />
                      <span><strong>{t(`learn.topic.${topic}`)}</strong><span className="ll-muted ll-small">{t('learn.topic.count', { count: items.filter((i) => i.topics.includes(topic)).length })}</span></span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
          <section aria-labelledby="learn-games">
            <h2 id="learn-games">{t('learn.games.name')}</h2>
            <ul className="learn-games">
              {GAMES.map((g) => { const Icon = gameIcons[g]; return <li key={g}><Link to={`/learn/games/${g}`}><Icon size={30} aria-hidden /><span>{t(`learn.games.${g}`)}</span></Link></li>; })}
            </ul>
            <ButtonLink variant="quiet" to="/learn/games">{t('learn.games.row')}</ButtonLink>
          </section>
        </div>
        <div className="learn-front__yours">
          <section aria-labelledby="learn-yours" className="learn-yours">
            <h2 id="learn-yours">{t('learn.yours')}</h2>
            <ul className="ll-list ll-card ll-card--flush">
              <ListRow icon={BookMarked} title={t('learn.mine')} detail={t('learn.mine.detail')} to="/learn/mine" />
              <ListRow icon={FolderOpen} title={t('learn.files')} detail={t('learn.files.detail')} to="/learn/files" />
              <ListRow icon={NotebookPen} title={t('learn.notes')} detail={t('learn.notes.detail')} to="/learn/notes" />
            </ul>
          </section>
        </div>
        <section aria-labelledby="learn-about" className="learn-about">
          <h2 id="learn-about">{t('learn.about')}</h2>
          <p>{t('learn.about.1')}</p>
          <p>{t('learn.about.2')}</p>
          <p className="ll-muted ll-small">{t('learn.about.checked', { date: formatDate(newestCheck) })}</p>
        </section>
      </div>
    </>
  );
}

/** LifeLink's own course, which always opens, also on the first day without a connection. */
function OwnCourse() {
  const t = useT();
  const course = courses[0]!;
  const ref: ItemRef = `carried:${course.id}`;
  const { progress: mine } = useProgressOf(ref);
  const { status } = useStore(progress);
  const done = mine?.lessonsDone?.length ?? 0;
  return (
    <section className="ll-card ll-card--plate learn-own" aria-labelledby="learn-own">
      <div className="learn-own__text">
        <p className="learn-own__offline">{t('learn.start.offline')}</p>
        <h2 id="learn-own">{course.title}</h2>
        <p>{course.summary}</p>
      </div>
      {status === 'ready' && (
        <div className="learn-own__go">
          {mine?.startedAt && <ProgressRing value={done} max={course.lessons.length} size={56} label={t('learn.course.progress')} />}
          <p>{mine?.startedAt ? t('learn.start.lessons', { done, total: course.lessons.length }) : timeText(t, courseMinutes(course))}</p>
          <ButtonLink variant="primary" to={`/learn/course/${course.id}`}>{t(mine?.startedAt && !mine.finishedAt ? 'learn.start.continue' : 'learn.start.action')}</ButtonLink>
        </div>
      )}
    </section>
  );
}
