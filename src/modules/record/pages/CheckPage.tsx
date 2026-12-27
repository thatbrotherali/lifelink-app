import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { RECORD_AREAS, useT, type RecordArea } from '@/core';
import { Banner, Button, PageHeader, SegmentedControl, VaultGate } from '@/ui';
import { checks, QUESTIONS, REPLIES, type Reply } from '../store';
import '../record.css';

/** Five plain questions. Each may be left out, and none has a right answer. */
export default function CheckPage() {
  const t = useT();
  const { area: asked } = useParams();
  const area = RECORD_AREAS.find((a) => a === asked);
  if (!area) return <PageHeader title={t('record.notHere')} back={{ to: '/record', label: t('record.name') }} />;
  return <><PageHeader title={t('record.check.title', { area: t(`record.area.${area}`) })} intro={t('record.check.intro')} back={{ to: `/record/area/${area}`, label: t(`record.area.${area}`) }} /><VaultGate><Questions area={area} /></VaultGate></>;
}

function Questions({ area }: { area: RecordArea }) {
  const t = useT();
  const navigate = useNavigate();
  const [replies, setReplies] = useState<Record<string, Reply>>({});
  const [failed, setFailed] = useState(false);
  const save = () => {
    const at = new Date();
    const day = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`;
    checks.put(`${area}/${day}`, { area, at: at.toISOString(), replies }).then(() => navigate(`/record/area/${area}`, { replace: true }), () => setFailed(true));
  };
  return (
    <div className="ll-stack ll-measure">
      {QUESTIONS[area].map((q) => (
        <SegmentedControl<Reply | 'skip'> key={q.id} label={t(`record.q.${q.id}`)} value={replies[q.id] ?? 'skip'}
          options={[...REPLIES, 'skip' as const].map((x) => ({ value: x, label: t(`record.reply.${x}`) }))}
          onChange={(x) => setReplies(({ [q.id]: _old, ...rest }) => (x === 'skip' ? rest : { ...rest, [q.id]: x }))} />
      ))}
      {failed && <Banner tone="danger" live>{t('record.failed')}</Banner>}
      <div><Button variant="primary" disabled={Object.keys(replies).length === 0} onClick={save}>{t('record.check.save')}</Button></div>
      <p className="ll-muted">{t('record.check.private')}</p>
    </div>
  );
}
