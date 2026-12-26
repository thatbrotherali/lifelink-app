import { CircleCheck, Info, RotateCcw, TriangleAlert } from 'lucide-react';
import { useId, useState } from 'react';
import { useT } from '@/core';
import { Button } from '@/ui';
import type { Block } from '../types';

/** Shows the parts of a lesson. The content is plain data, so nothing in it can run or load. */
export function Blocks({ blocks }: { blocks: Block[] }) {
  return <div className="learn-blocks">{blocks.map((b, i) => <BlockView key={i} block={b} />)}</div>;
}

function BlockView({ block: b }: { block: Block }) {
  const t = useT();
  switch (b.type) {
    case 'heading':
      return <h2>{b.text}</h2>;
    case 'text':
      return <p>{b.text}</p>;
    case 'list': {
      const items = b.items.map((x) => <li key={x}>{x}</li>);
      return b.ordered ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case 'note': {
      const Icon = b.tone === 'warn' ? TriangleAlert : Info;
      return (
        <div className={`learn-note learn-note--${b.tone}`}>
          <Icon size={22} aria-hidden />
          <p>{b.title && <strong>{b.title} </strong>}{b.text}</p>
        </div>
      );
    }
    case 'phones':
      return (
        <section className="learn-phones">
          <h2>{b.title}</h2>
          <div>
            {([[t('learn.block.android'), b.android], [t('learn.block.iphone'), b.iphone]] as const).map(([name, steps]) => (
              <div key={name}>
                <h3>{name}</h3>
                {steps.length === 1 ? <p>{steps[0]}</p> : <ul>{steps.map((s) => <li key={s}>{s}</li>)}</ul>}
              </div>
            ))}
          </div>
        </section>
      );
    case 'example':
      return <figure className="learn-example"><figcaption>{b.title}</figcaption><blockquote>{b.text}</blockquote></figure>;
    case 'check':
      return <Check block={b} />;
  }
}

/** A question that explains. Nothing is scored, kept or needed in order to go on. */
function Check({ block: b }: { block: Extract<Block, { type: 'check' }> }) {
  const t = useT();
  const id = useId();
  const [chosen, setChosen] = useState<number>();
  const [answered, setAnswered] = useState<number>();
  const [asked, setAsked] = useState(false);
  const answer = answered === undefined ? undefined : b.options[answered];
  return (
    <form
      className="learn-check"
      onSubmit={(e) => {
        e.preventDefault();
        setAsked(chosen === undefined);
        setAnswered(chosen);
      }}
    >
      <fieldset aria-describedby={`${id}-p`}>
        <legend><span className="learn-check__label">{t('learn.check.label')}</span> {b.question}</legend>
        {b.options.map((o, i) => (
          <label key={o.text} className="learn-check__option">
            <input type="radio" name={id} checked={chosen === i} onChange={() => { setChosen(i); setAsked(false); setAnswered(undefined); }} />
            <span>{o.text}</span>
          </label>
        ))}
      </fieldset>
      <div className="ll-row">
        <Button type="submit">{t('learn.check.answer')}</Button>
        <span id={`${id}-p`} className="ll-muted ll-small">{t('learn.check.private')}</span>
      </div>
      <div role="status">
        {asked && <p className="learn-check__result">{t('learn.check.choose')}</p>}
        {answer && (
          <div className={answer.right ? 'learn-check__result learn-check__result--right' : 'learn-check__result'}>
            {answer.right ? <CircleCheck size={22} aria-hidden /> : <RotateCcw size={22} aria-hidden />}
            <p><strong>{t(answer.right ? 'learn.check.right' : 'learn.check.wrong')}.</strong> {answer.why}</p>
          </div>
        )}
      </div>
    </form>
  );
}
