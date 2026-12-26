import { formatNumber, useT } from '@/core';
import type { Figure } from '../types';

/** For a blank cell, which a screen reader would otherwise pass over or call "blank" without its place. */
const Unseen = ({ children }: { children: string }) => <span className="ll-visually-hidden">{children}</span>;

/** Drawn with plain elements, so it grows with the text and says the same to a screen reader as to the eye. */
export function FigureView({ figure: f }: { figure: Figure }) {
  const t = useT();
  const empty = <Unseen>{t('learn.place.table.empty')}</Unseen>;
  if (f.kind === 'table')
    return (
      <div className="learn-start-figure learn-start-figure--table" tabIndex={0} role="group" aria-label={f.caption}>
        <table>
          <caption>{f.caption}</caption>
          <thead><tr>{f.head.map((h, i) => <th key={i} scope="col">{h || <Unseen>{t(i === 0 ? 'learn.place.table.row' : 'learn.place.table.empty')}</Unseen>}</th>)}</tr></thead>
          <tbody>{f.rows.map((row, i) => <tr key={i}>{row.map((cell, j) => (j === 0 ? <th key={j} scope="row">{cell || empty}</th> : <td key={j}>{cell || empty}</td>))}</tr>)}</tbody>
        </table>
      </div>
    );
  if (f.kind === 'bars') {
    const most = Math.max(...f.bars.map((b) => b.value), 1);
    return (
      <figure className="learn-start-figure">
        <figcaption>{f.caption}</figcaption>
        <ul className="learn-start-bars">
          {f.bars.map((b) => (
            <li key={b.label}>
              <span>{b.label}</span>
              <span className="learn-start-bars__bar" aria-hidden><span style={{ inlineSize: `${(Math.max(0, b.value) / most) * 100}%` }} /></span>
              <strong>{formatNumber(b.value)}</strong>
            </li>
          ))}
        </ul>
      </figure>
    );
  }
  return (
    <figure className="learn-start-figure">
      <figcaption>{f.caption}</figcaption>
      <div className="learn-start-fraction" role="img" aria-label={t('learn.place.fraction', { shaded: f.shaded, parts: f.parts })}>
        {Array.from({ length: f.parts }, (_, i) => <span key={i} data-shaded={i < f.shaded || undefined} />)}
      </div>
    </figure>
  );
}
