import { ChevronLeft } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { RECORD_AREAS, useStore, useT, type RecordArea } from '@/core';
import { Banner, Button, PageHeader } from '@/ui';
import { RecordGate } from '../parts/RecordGate';
import { checks, dayKey, QUESTIONS, REPLIES, type Check, type Reply } from '../store';
import '../record.css';

/** Five plain questions, one at a time. Each may be skipped, and none has a right answer. */
export default function CheckPage() {
  const t = useT();
  const { area: asked } = useParams();
  const area = RECORD_AREAS.find((a) => a === asked);
  if (!area) return <PageHeader title={t('record.notHere')} back={{ to: '/record', label: t('record.name') }} />;
  return <><PageHeader title={t('record.check.title', { area: t(`record.area.${area}`) })} back={{ to: `/record/area/${area}`, label: t(`record.area.${area}`) }} /><RecordGate><Load area={area} /></RecordGate></>;
}

function Load({ area }: { area: RecordArea }) {
  const { status, entries } = useStore(checks);
  // One look for each day. Coming back on the same day goes on where it was left.
  const [key] = useState(() => `${area}/${dayKey()}`);
  if (status === 'loading') return null;
  return <Questions area={area} id={key} old={entries.find((e) => e.key === key)?.value} />;
}

function Questions({ area, id, old }: { area: RecordArea; id: string; old?: Check }) {
  const t = useT();
  const navigate = useNavigate();
  const list = QUESTIONS[area];
  const [replies, setReplies] = useState<Record<string, Reply>>(old?.replies ?? {});
  const [at, setAt] = useState(() => Math.max(0, list.findIndex((q) => !old?.replies[q.id])));
  const [failed, setFailed] = useState(false);
  const busy = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);
  useEffect(() => {
    if (moved.current) heading.current?.focus();
    moved.current = true;
  }, [at]);
  const q = list[at]!;
  /** Each answer is kept at once, so that leaving in the middle loses nothing. */
  const answer = async (reply?: Reply) => {
    if (busy.current) return;
    busy.current = true;
    const { [q.id]: _old, ...rest } = replies;
    const next = reply ? { ...rest, [q.id]: reply } : rest;
    try {
      if (Object.keys(next).length) await checks.put(id, { area, at: new Date().toISOString(), replies: next });
      else if (Object.keys(replies).length) await checks.delete(id);
      setReplies(next);
      setFailed(false);
      if (at + 1 < list.length) setAt(at + 1);
      else await navigate(`/record/area/${area}`, { replace: true });
    } catch {
      setFailed(true);
    }
    busy.current = false;
  };
  return (
    <div className="ll-stack ll-measure">
      <p className="ll-muted">{t('record.check.of', { count: at + 1, of: list.length })}</p>
      <h2 ref={heading} tabIndex={-1} className="record-question" id="record-question">{t(`record.q.${q.id}`)}</h2>
      <div role="group" aria-labelledby="record-question" className="record-replies">
        {REPLIES.map((x) => <button key={x} type="button" className="ll-choice" aria-pressed={replies[q.id] === x} onClick={() => void answer(x)}>{t(`record.reply.${x}`)}</button>)}
      </div>
      {failed && <Banner tone="danger" live>{t('record.failed')}</Banner>}
      <div className="ll-row">
        {at > 0 && <Button variant="quiet" icon={ChevronLeft} onClick={() => setAt(at - 1)}>{t('record.check.back')}</Button>}
        <Button variant="quiet" onClick={() => void answer()}>{t('record.reply.skip')}</Button>
      </div>
      <p className="ll-muted">{t('record.check.private')}</p>
    </div>
  );
}
