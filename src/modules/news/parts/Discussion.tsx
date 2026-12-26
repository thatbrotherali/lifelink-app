import { ExternalLink, Lightbulb, Reply } from 'lucide-react';
import { useState } from 'react';
import { formatDate, useProfile, useStore, useT } from '@/core';
import { Avatar, Button, Card, DemoTag, Dialog, LeaveDialog, SegmentedControl, TextArea, TextField, useToast } from '@/ui';
import { addPost, LENGTH, posts, problemWith, questions, removePost, SIDES, takeTurns, type Entry, type Problem, type Side } from '../talk';

interface Props { story: string; entries: Entry[]; keep: () => Promise<void> }

/** Ordinary comments, oldest first. */
export function Talk({ story, entries, keep }: Props) {
  const t = useT();
  return (
    <div className="ll-stack">
      <ul className="news-posts">{entries.filter((e) => !e.value.replyTo).map((e) => <PostItem key={e.key} entry={e} answers={entries.filter((a) => a.value.replyTo === e.key)} keep={keep} />)}</ul>
      <Card title={t('news.comment')}><Write story={story} keep={keep} /></Card>
    </div>
  );
}

/** One clear question, and each side heard in turn. */
export function Debate({ story, entries, keep }: Props) {
  const t = useT();
  const question = useStore(questions).entries.find((e) => e.key === story)?.value;
  const [draft, setDraft] = useState('');
  const [side, setSide] = useState<Side>('for');
  if (!question) {
    return (
      <Card title={t('news.ask')}>
        <form className="ll-stack" onSubmit={(e) => { e.preventDefault(); if (draft.trim()) void keep().then(() => questions.put(story, draft.trim())); }}>
          <TextField label={t('news.ask.label')} hint={t('news.ask.hint')} value={draft} maxLength={LENGTH.question} onChange={(e) => setDraft(e.target.value)} />
          <div><Button type="submit" variant="primary" disabled={!draft.trim()}>{t('news.ask.go')}</Button></div>
        </form>
      </Card>
    );
  }
  return (
    <div className="ll-stack">
      <h2 className="news-question">{question}</h2>
      <ul className="news-tally">{SIDES.map((s) => <li key={s} data-side={s}>{t(`news.tally.${s}`, { count: entries.filter((e) => e.value.side === s && !e.value.replyTo).length })}</li>)}</ul>
      <p className="ll-muted ll-small">{t('news.turns')}</p>
      <ul className="news-posts">{takeTurns(entries).map((e) => <PostItem key={e.key} entry={e} answers={entries.filter((a) => a.value.replyTo === e.key)} keep={keep} />)}</ul>
      <Card title={t('news.point')}>
        <div className="ll-stack">
          <SegmentedControl label={t('news.side')} value={side} onChange={setSide} options={SIDES.map((value) => ({ value, label: t(`news.side.${value}`) }))} />
          <Write story={story} side={side} keep={keep} />
        </div>
      </Card>
    </div>
  );
}

function PostItem({ entry: { key, value: p }, answers = [], keep }: { entry: Entry; answers?: Entry[]; keep: () => Promise<void> }) {
  const t = useT();
  const toast = useToast();
  const profile = useProfile()!;
  const [replying, setReplying] = useState(false);
  const [side, setSide] = useState<Side>(p.side === 'for' ? 'against' : 'for');
  const [reporting, setReporting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const name = p.demoName ?? profile.name;
  const failed = () => toast(t('news.notSaved'));
  return (
    <li className="news-post" data-side={p.side}>
      <div className="news-post__who">
        <Avatar name={name} colour={p.demoName ? 'steel' : profile.colour} size={36} />
        <strong>{name}</strong>
        {p.demoName && <DemoTag />}
        {p.side && <span className="news-side">{t(`news.side.${p.side}`)}</span>}
        <span className="ll-muted ll-small">{formatDate(p.at, { day: 'numeric', month: 'short' })}</span>
      </div>
      {p.heard && <blockquote>{t('news.heardAs', { text: p.heard })}</blockquote>}
      <p className="news-post__text">{p.text}</p>
      {p.source && <div><Button variant="quiet" icon={ExternalLink} onClick={() => setLeaving(true)}>{t('news.seeSource')}</Button></div>}
      <div className="ll-row">
        {!p.replyTo && <Button variant="quiet" icon={Reply} aria-label={t('news.answer.label', { name })} aria-expanded={replying} onClick={() => setReplying(!replying)}>{t('news.answer')}</Button>}
        {p.demoName ? (
          <>
            <Button variant="quiet" icon={Lightbulb} aria-pressed={p.moved ?? false} onClick={() => void posts.put(key, { ...p, moved: p.moved ? undefined : true }).catch(failed)}>{t(p.moved ? 'news.moved' : 'news.move')}</Button>
            <Button variant="quiet" aria-label={t('news.report.label', { name })} onClick={() => setReporting(true)}>{t('news.report')}</Button>
          </>
        ) : <Button variant="quiet" onClick={() => void removePost(key).catch(failed)}>{t('news.remove')}</Button>}
      </div>
      {replying && (
        <div className="ll-stack news-reply">
          {p.side && <SegmentedControl label={t('news.side')} value={side} onChange={setSide} options={SIDES.map((value) => ({ value, label: t(`news.side.${value}`) }))} />}
          <Write story={p.story} side={p.side && side} replyTo={key} name={name} keep={keep} onDone={() => setReplying(false)} />
        </div>
      )}
      {answers.length > 0 && <ul className="news-posts news-posts--under">{answers.map((a) => <PostItem key={a.key} entry={a} keep={keep} />)}</ul>}
      {leaving && p.source && <LeaveDialog url={p.source} onClose={() => setLeaving(false)} />}
      {reporting && (
        <Dialog title={t('news.report.title')} onClose={() => setReporting(false)} actions={
          <><Button onClick={() => setReporting(false)}>{t('common.cancel')}</Button><Button variant="primary" onClick={() => void posts.put(key, { ...p, hidden: true }).then(() => toast(t('news.report.done')), failed)}>{t('news.report.hide')}</Button></>
        }>
          <p>{t('news.report.body')}</p>
        </Dialog>
      )}
    </li>
  );
}

function Write({ story, side, replyTo, name = '', keep, onDone }: { story: string; side?: Side; replyTo?: string; name?: string; keep: () => Promise<void>; onDone?: () => void }) {
  const t = useT();
  const toast = useToast();
  const [text, setText] = useState('');
  const [heard, setHeard] = useState('');
  const [source, setSource] = useState('');
  const [problem, setProblem] = useState<Problem>();
  const debating = side !== undefined;
  const send = async () => {
    const post = { story, side, replyTo, text, heard, source };
    const found = problemWith(post);
    setProblem(found);
    if (found) return;
    try {
      await keep();
      await addPost(post);
      setText('');
      setHeard('');
      setSource('');
      onDone?.();
    } catch {
      toast(t('news.notSaved'));
    }
  };
  const error = (which: Problem) => (problem === which ? t(`news.problem.${which}`) : undefined);
  return (
    <form className="ll-stack" noValidate onSubmit={(e) => { e.preventDefault(); void send(); }}>
      {debating && replyTo && <TextField label={t('news.heard', { name })} hint={t('news.heard.hint')} value={heard} maxLength={LENGTH.heard} error={error('heard')} onChange={(e) => setHeard(e.target.value)} />}
      <TextArea label={t(debating ? 'news.why' : 'news.say')} value={text} maxLength={LENGTH.text} error={error('empty')} onChange={(e) => setText(e.target.value)} />
      {debating && <TextField label={t('news.source')} hint={t('news.source.hint')} optional type="url" value={source} maxLength={LENGTH.source} error={error('source')} onChange={(e) => setSource(e.target.value)} />}
      <div><Button type="submit" variant="primary">{t('news.add')}</Button></div>
    </form>
  );
}
