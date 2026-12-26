import { useState } from 'react';
import { useNavigate } from 'react-router';
import { useT } from '@/core';
import { Banner, Button, Card, PageHeader, useToast } from '@/ui';
import { openItem, type Received, type Refusal } from '../exchange';
import { answers, isOwn, items, type Item } from '../items';
import { CodeReader } from '../parts/CodeReader';
import { Fields } from '../parts/Fields';
import '../community.css';

type Problem = Refusal | 'no-code' | 'unreadable' | 'own';

/** Opens something from another person. Nothing is kept until the member has seen it and says so. */
export default function AddPage() {
  const t = useT();
  const toast = useToast();
  const navigate = useNavigate();
  const [problem, setProblem] = useState<Problem>();
  const [found, setFound] = useState<{ received: Received; old?: Item }>();
  const open = async (text: string) => {
    setFound(undefined);
    const result = openItem(text);
    if (!result.ok) return setProblem(result.reason);
    const old = await items.get(result.received.id).catch(() => undefined);
    if (old && isOwn(old)) return setProblem('own');
    setProblem(undefined);
    setFound({ received: result.received, old });
  };
  const keep = async ({ received: { id, from, content }, old }: { received: Received; old?: Item }) => {
    try {
      // An answer belongs to the poll as it was.
      if (old && JSON.stringify(old.content) !== JSON.stringify(content)) await answers.delete(id);
      await items.put(id, { content, from, addedAt: new Date().toISOString() });
      await navigate(`/community/item/${id}`, { replace: true });
    } catch {
      toast(t('community.failed'));
    }
  };
  const c = found?.received.content;
  return (
    <>
      <PageHeader title={t('community.add')} intro={t('community.add.intro')} back={{ to: '/community', label: t('community.name') }} />
      <div className="ll-stack community-form">
        {found && c ? (
          <>
            <Banner tone="warn" title={found.received.from ? t('community.from', { name: found.received.from }) : t('community.fromUnknown')} live><p>{t('community.add.check')}</p></Banner>
            <Card title={c.title}>
              <div className="ll-stack">
                <p className="ll-muted">{c.kind === 'offer' ? t(`community.offer.${c.direction}`) : t(`community.kind.${c.kind}`)}</p>
                <Fields content={c} />
                {c.kind === 'poll' && <ul className="community-plain">{c.options.map((o) => <li key={o}>{o}</li>)}</ul>}
              </div>
            </Card>
            {found.old && <p>{t('community.add.replaces')}</p>}
            <div className="ll-row">
              <Button variant="primary" onClick={() => void keep(found)}>{t(found.old ? 'community.add.replace' : 'community.add.keep')}</Button>
              <Button onClick={() => setFound(undefined)}>{t('community.add.discard')}</Button>
            </div>
          </>
        ) : (
          <CodeReader files label={t('community.add.paste')} action={t('community.add.open')} onText={(x) => void open(x)} onProblem={setProblem} error={problem && t(`community.add.error.${problem}`)} />
        )}
      </div>
    </>
  );
}
