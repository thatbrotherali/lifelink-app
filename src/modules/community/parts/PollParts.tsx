import { RotateCcw, Share2, UsersRound } from 'lucide-react';
import { useState } from 'react';
import { useStore, useT } from '@/core';
import { platform } from '@/platform';
import { Banner, Button, ButtonLink, Card, Dialog, useToast } from '@/ui';
import { QrCode } from '@/ui/qr/QrCode';
import { addAnswers, answerCode, countAnswers, emptyTally, newAnswerCode, type AnswerProblem } from '../exchange';
import { answers, tallies, type ContentOf } from '../items';
import { CodeReader } from './CodeReader';

type Poll = ContentOf<'poll'>;

/** For the member who made the poll. */
export function OwnPoll({ id, poll }: { id: string; poll: Poll }) {
  const t = useT();
  const toast = useToast();
  const tally = useStore(tallies).entries.find((e) => e.key === id)?.value ?? emptyTally(poll);
  const { counts, total } = countAnswers(poll, tally);
  const [problem, setProblem] = useState<AnswerProblem | 'no-code' | 'unreadable'>();
  const [asking, setAsking] = useState(false);
  const take = async (text: string) => {
    try {
      const result = addAnswers(text, id, poll, (await tallies.get(id)) ?? emptyTally(poll));
      if (!result.ok) return setProblem(result.reason);
      setProblem(undefined);
      await tallies.put(id, result.tally);
      toast(result.added || !result.changed ? t('community.poll.added', { count: result.added }) : t('community.poll.changed', { count: result.changed }));
    } catch {
      toast(t('community.failed'));
    }
  };
  const shareResults = async () => {
    const lines = poll.options.map((o, i) => `${o}: ${counts[i]}`);
    const text = [poll.title, lines.join('\n'), t('community.poll.count', { count: total }), t('community.poll.informal')].join('\n\n');
    const outcome = await platform.share.share({ title: poll.title, text });
    if (outcome === 'copied') toast(t('community.share.copied'));
    if (outcome === 'failed') toast(t('community.share.failed'));
  };
  return (
    <>
      <section className="ll-stack-s">
        <h2>{t('community.poll.results')}</h2>
        <Results poll={poll} counts={counts} />
        <p>{t('community.poll.count', { count: total })}</p>
        <Banner>{t('community.poll.informal')}</Banner>
        <div className="ll-row">
          <ButtonLink variant="primary" icon={UsersRound} to={`/community/item/${id}/room`}>{t('community.poll.room')}</ButtonLink>
          {total > 0 && <Button icon={Share2} onClick={() => void shareResults()}>{t('community.poll.shareResults')}</Button>}
          {total > 0 && <Button variant="quiet" icon={RotateCcw} onClick={() => setAsking(true)}>{t('community.poll.reset')}</Button>}
        </div>
      </section>
      <Card title={t('community.poll.codes')}>
        <div className="ll-stack">
          <p>{t('community.poll.codesDetail')}</p>
          <CodeReader label={t('community.poll.paste')} action={t('community.poll.add')} onText={(x) => void take(x)} onProblem={setProblem} error={problem && t(`community.answer.error.${problem}`)} />
          <p className="ll-muted ll-small">{t('community.poll.codesHonest')}</p>
        </div>
      </Card>
      {asking && (
        <Dialog
          title={t('community.poll.resetTitle')} onClose={() => setAsking(false)}
          actions={<><Button onClick={() => setAsking(false)}>{t('common.cancel')}</Button><Button variant="danger" onClick={() => { setAsking(false); void tallies.delete(id).catch(() => toast(t('community.failed'))); }}>{t('community.poll.resetYes')}</Button></>}
        >
          <p>{t('community.poll.resetBody', { count: total })}</p>
        </Dialog>
      )}
    </>
  );
}

function Results({ poll, counts }: { poll: Poll; counts: number[] }) {
  const most = Math.max(1, ...counts);
  return (
    <dl className="community-results">
      {poll.options.map((o, i) => (
        <div key={o}>
          <dt>{o}</dt>
          <dd><span className="community-results__bar" style={{ inlineSize: `${(counts[i]! / most) * 100}%` }} aria-hidden /><strong>{counts[i]}</strong></dd>
        </div>
      ))}
    </dl>
  );
}

export function Choices({ poll, value, onChange, legend }: { poll: Poll; value: number | undefined; onChange: (n: number) => void; legend: string }) {
  return (
    <fieldset className="community-choices">
      <legend>{legend}</legend>
      {poll.options.map((o, i) => (
        <label key={o}><input type="radio" name="community-choice" checked={value === i} onChange={() => onChange(i)} /><span>{o}</span></label>
      ))}
    </fieldset>
  );
}

/** For a poll from someone else: an answer to hand back to them. */
export function AnswerPoll({ id, poll, from }: { id: string; poll: Poll; from: string }) {
  const t = useT();
  const toast = useToast();
  const { status, entries } = useStore(answers);
  const mine = entries.find((e) => e.key === id)?.value;
  const [choice, setChoice] = useState<number>();
  const chosen = choice ?? mine?.choice;
  if (status === 'loading') return null;
  const code = mine && answerCode(id, poll, mine.choice, mine.code);
  const save = () => void answers.put(id, { choice: chosen!, code: mine?.code ?? newAnswerCode() }).catch(() => toast(t('community.failed')));
  const share = async () => {
    const outcome = await platform.share.share({ title: poll.title, text: code! });
    if (outcome === 'copied') toast(t('community.share.copied'));
    if (outcome === 'failed') toast(t('community.share.failed'));
  };
  return (
    <>
      <form className="ll-stack" onSubmit={(e) => { e.preventDefault(); if (chosen !== undefined) save(); }}>
        <Choices poll={poll} value={chosen} onChange={setChoice} legend={t('community.poll.yours')} />
        <div><Button type="submit" variant="primary" disabled={chosen === undefined || chosen === mine?.choice}>{t(mine ? 'community.poll.change' : 'community.poll.make')}</Button></div>
      </form>
      {code && (
        <Card title={t('community.poll.answerTitle')}>
          <div className="ll-stack">
            <p>{t('community.poll.answerDetail', { name: from || t('community.someone'), choice: poll.options[mine.choice]! })}</p>
            <QrCode className="community-qr" text={code} label={t('community.poll.answerQr')} />
            <div><Button icon={Share2} onClick={() => void share()}>{t('community.poll.answerShare')}</Button></div>
            <p className="ll-muted ll-small">{t('community.poll.answerHonest')}</p>
          </div>
        </Card>
      )}
      <Banner>{t('community.poll.informal')}</Banner>
    </>
  );
}
