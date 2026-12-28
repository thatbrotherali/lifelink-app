import { CircleSlash, Eye, UserRoundSearch } from 'lucide-react';
import { useRef, useState } from 'react';
import { useT } from '@/core';
import { Button } from '@/ui';
import { CHEATS, tryCheat, type Cheat, type Outcome } from '../cheats';
import { Header, PaperLink } from '../parts';

const ICONS = { stopped: CircleSlash, looked: UserRoundSearch, shown: Eye, through: Eye, unsure: Eye } as const;

export default function CheatPage() {
  const t = useT();
  const [results, setResults] = useState<Partial<Record<Cheat, Outcome>>>({});
  const answers = useRef<Partial<Record<Cheat, HTMLParagraphElement | null>>>({});
  const run = async (c: Cheat) => {
    // Signing needs a secure page. Without one, say so instead of showing a result that was not worked out.
    const outcome = await tryCheat(c).catch(() => undefined);
    setResults((r) => ({ ...r, [c]: outcome ?? { how: 'unsure' } }));
    // The button has gone. Its answer takes its place, also for the keyboard.
    requestAnimationFrame(() => answers.current[c]?.focus());
  };
  return (
    <>
      <Header title={t('credits.cheat')} intro={t('credits.cheat.intro')} />
      <div className="ll-stack credits">
        <ul className="credits-cheats">
          {CHEATS.map((c) => {
            const r = results[c];
            const Icon = r ? ICONS[r.how] : undefined;
            return (
              <li key={c}>
                <h2>{t(`credits.cheat.${c}`)}</h2>
                <p>{t(`credits.cheat.${c}.body`)}</p>
                {r && Icon && <p ref={(e) => { answers.current[c] = e; }} tabIndex={-1} className="credits-result" data-how={r.how}><Icon size={22} aria-hidden /><span><strong>{t(`credits.how.${r.how}`)}</strong> {r.rule === 'look' || r.rule === 'swap_look' || r.rule === 'circle' || r.rule === 'chain' ? t(`credits.how.${r.rule}`, { n: r.entry ?? 0 }) : r.rule ? t(`credits.rule.${r.rule}`) : null}</span></p>}
                {!r && <div><Button aria-label={t('credits.cheat.go.item', { what: t(`credits.cheat.${c}`) })} onClick={() => void run(c)}>{t('credits.cheat.go')}</Button></div>}
              </li>
            );
          })}
        </ul>
        <section className="credits-truth ll-measure" aria-labelledby="cheat-left"><h2 id="cheat-left">{t('credits.cheat.left')}</h2><ul>{(['agree', 'pressure', 'test'] as const).map((k) => <li key={k}>{t(`credits.cheat.left.${k}`)}</li>)}</ul></section>
        <PaperLink id="S1" /><PaperLink id="S4" /><PaperLink id="S7" />
      </div>
    </>
  );
}
