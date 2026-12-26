import { Trash2 } from 'lucide-react';
import { useState } from 'react';
import { useStore, useT } from '@/core';
import { Banner, Button, Card, Dialog, PageHeader, Tag, VaultGate } from '@/ui';
import { forgetAlert, history } from '../alert';
import { clock, metres, moment } from '../message';
import '../safety.css';

export default function HistoryPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('safety.history.title')} intro={t('safety.history.intro')} back={{ to: '/safety', label: t('safety.name') }} />
      <VaultGate><Records /></VaultGate>
    </>
  );
}

function Records() {
  const t = useT();
  const { status, entries } = useStore(history);
  /** A key, or '' for all of them. */
  const [removing, setRemoving] = useState<string>();
  const [failed, setFailed] = useState(false);
  if (status === 'loading') return null;
  if (status === 'error') return <Banner tone="danger">{t('safety.unreadable.body')}</Banner>;
  if (entries.length === 0) return <p className="ll-muted">{t('safety.history.none')}</p>;
  const remove = () => void forgetAlert(removing || undefined).then(() => setRemoving(undefined), () => setFailed(true));
  return (
    <div className="ll-stack ll-measure">
      {[...entries].reverse().map(({ key, value: a }) => (
        <Card key={key} title={moment(a.startedAt)} action={<Tag tone={a.test ? 'demo' : 'neutral'}>{t(a.test ? 'safety.test.tag' : 'safety.history.real')}</Tag>}>
          <div className="ll-stack">
            <p>{t('safety.history.ref', { ref: a.ref })} {t(`safety.confirmed.${a.confirmation.by}`, { time: clock(a.confirmation.at) })}</p>
            <p>
              {a.position
                ? `${t('safety.position.found', { lat: a.position.latitude.toFixed(5), long: a.position.longitude.toFixed(5) })} ${t('safety.position.accuracy', { accuracy: metres(a.position.accuracy), time: clock(a.position.at) })}`
                : t('safety.history.nowhere')}
            </p>
            {a.steps.length > 0 ? (
              <ol className="safety-steps">
                {a.steps.map((s, i) => (
                  <li key={i}><span className="ll-muted">{clock(s.at)}</span> <span>{t(`safety.step.${s.what}`, { to: s.to?.join(', ') ?? '' })}{s.purpose === 'safe' && ` ${t('safety.step.safe')}`}</span></li>
                ))}
              </ol>
            ) : <p className="ll-muted">{t('safety.history.noSteps')}</p>}
            {a.safe ? <p>{t('safety.history.safe', { time: clock(a.safe.at) })}</p> : a.endedAt && <p>{t('safety.history.closed', { time: clock(a.endedAt) })}</p>}
            <div><Button variant="quiet" icon={Trash2} onClick={() => setRemoving(key)}>{t('safety.history.remove')}<span className="ll-visually-hidden"> {a.ref}</span></Button></div>
          </div>
        </Card>
      ))}
      <div><Button variant="danger" onClick={() => setRemoving('')}>{t('safety.history.removeAll')}</Button></div>
      {removing !== undefined && (
        <Dialog
          title={t(removing ? 'safety.history.removeTitle' : 'safety.history.removeAllTitle')}
          onClose={() => setRemoving(undefined)}
          actions={<><Button onClick={() => setRemoving(undefined)}>{t('safety.history.keep')}</Button><Button variant="danger" onClick={remove}>{t('safety.history.remove')}</Button></>}
        >
          <p>{t('safety.history.removeBody')}</p>
          {failed && <Banner tone="danger" live>{t('safety.saveFailed')}</Banner>}
        </Dialog>
      )}
    </div>
  );
}
