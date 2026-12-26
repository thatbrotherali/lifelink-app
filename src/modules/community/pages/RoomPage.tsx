import { useEffect, useRef, useState } from 'react';
import { useParams } from 'react-router';
import { useStore, useT } from '@/core';
import { Banner, Button, ButtonLink, PageHeader } from '@/ui';
import { countAnswers, emptyTally } from '../exchange';
import { isOwn, items, tallies, type ContentOf } from '../items';
import { NotHere } from '../parts/common';
import { Choices } from '../parts/PollParts';
import '../community.css';

/** One device goes round the room. Nobody sees what the others chose until the poll is ended. */
export default function RoomPage() {
  const id = useParams().id ?? '';
  const { status, entries } = useStore(items);
  const item = entries.find((e) => e.key === id)?.value;
  if (status === 'loading') return null;
  if (!item || !isOwn(item) || item.content.kind !== 'poll') return <NotHere />;
  return <Room id={id} poll={item.content} />;
}

function Room({ id, poll }: { id: string; poll: ContentOf<'poll'> }) {
  const t = useT();
  const { entries } = useStore(tallies);
  const { total } = countAnswers(poll, entries.find((e) => e.key === id)?.value ?? emptyTally(poll));
  const [stage, setStage] = useState<'pass' | 'answer' | 'thanks'>('pass');
  const [choice, setChoice] = useState<number>();
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else heading.current?.focus();
  }, [stage]);
  const save = async () => {
    if (choice === undefined || busy.current) return;
    busy.current = true;
    try {
      const now = (await tallies.get(id)) ?? emptyTally(poll);
      await tallies.put(id, { ...now, room: poll.options.map((_, i) => (now.room[i] ?? 0) + (i === choice ? 1 : 0)) });
      setChoice(undefined);
      setFailed(false);
      setStage('thanks');
    } catch {
      setFailed(true);
    }
    busy.current = false;
  };
  return (
    <>
      <PageHeader title={poll.title} intro={t('community.poll.informal')} />
      <div className="community-room">
        {stage === 'answer' ? (
          <form className="ll-stack" onSubmit={(e) => { e.preventDefault(); void save(); }}>
            <h2 ref={heading} tabIndex={-1}>{t('community.room.choose')}</h2>
            {poll.details && <p className="community-text">{poll.details}</p>}
            <Choices poll={poll} value={choice} onChange={setChoice} legend={t('community.poll.yours')} />
            {failed && <Banner tone="danger" live>{t('community.failed')}</Banner>}
            <div className="ll-row">
              <Button type="submit" variant="primary" disabled={choice === undefined}>{t('community.room.save')}</Button>
              <Button onClick={() => { setChoice(undefined); setStage('pass'); }}>{t('community.room.skip')}</Button>
            </div>
          </form>
        ) : (
          <div className="ll-stack">
            <h2 ref={heading} tabIndex={-1}>{t(stage === 'thanks' ? 'community.room.thanks' : 'community.room.pass')}</h2>
            <p>{t(stage === 'thanks' ? 'community.room.thanksDetail' : 'community.room.passDetail')}</p>
            <div className="ll-row">
              <Button variant="primary" onClick={() => setStage('answer')}>{t('community.room.ready')}</Button>
              <ButtonLink to={`/community/item/${id}`}>{t('community.room.end')}</ButtonLink>
            </div>
            <p className="ll-muted" role="status">{t('community.poll.count', { count: total })}</p>
          </div>
        )}
      </div>
    </>
  );
}
