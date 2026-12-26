import { describe, expect, it } from 'vitest';
import digital from './questions/digital.json';
import language from './questions/language.json';
import maths from './questions/maths.json';
import science from './questions/science.json';
import world from './questions/world.json';

/** The shape is described in docs/PLACEMENT.md. JSON is read as unknown so that every field is really checked. */
type Raw = Record<string, unknown>;
interface Option {
  text: string;
  right: boolean;
}

const BANK: Record<string, Raw[]> = { language, maths, science, world, digital };
const BANDS = [1, 2, 3, 4, 5, 6];
const ALL = Object.values(BANK).flat();

const LIMITS = { prompt: 160, promptEasy: 100, option: 60, skill: 60, caption: 90, passageWords: 90, whyWords: 35 };
const FIELDS = new Set(['id', 'subject', 'band', 'skill', 'passage', 'figure', 'prompt', 'options', 'why']);

const words = (s: string) => s.trim().split(/\s+/).length;
const isText = (v: unknown): v is string => typeof v === 'string' && v.length > 0 && v === v.trim();
const options = (q: Raw) => q.options as Option[];
const rightAt = (q: Raw) => options(q).findIndex((o) => o.right);

/** Every text a member can see, for the wording checks. */
function strings(value: unknown): string[] {
  if (typeof value === 'string') return [value];
  if (Array.isArray(value)) return value.flatMap(strings);
  if (value && typeof value === 'object') return Object.values(value).flatMap(strings);
  return [];
}

function checkFigure(figure: Raw) {
  expect(isText(figure.caption)).toBe(true);
  expect((figure.caption as string).length).toBeLessThanOrEqual(LIMITS.caption);
  if (figure.kind === 'table') {
    expect(Object.keys(figure).sort()).toEqual(['caption', 'head', 'kind', 'rows']);
    const head = figure.head as string[];
    const rows = figure.rows as string[][];
    expect(head.length).toBeGreaterThan(1);
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) expect(row).toHaveLength(head.length);
    for (const cell of [...head, ...rows.flat()]) expect(typeof cell).toBe('string');
  } else if (figure.kind === 'bars') {
    expect(Object.keys(figure).sort()).toEqual(['bars', 'caption', 'kind']);
    const bars = figure.bars as { label: string; value: number }[];
    expect(bars.length).toBeGreaterThan(1);
    for (const bar of bars) {
      expect(isText(bar.label)).toBe(true);
      expect(bar.value).toBeGreaterThan(0);
    }
  } else {
    expect(figure.kind).toBe('fraction');
    expect(Object.keys(figure).sort()).toEqual(['caption', 'kind', 'parts', 'shaded']);
    const parts = figure.parts as number;
    const shaded = figure.shaded as number;
    expect(Number.isInteger(parts) && Number.isInteger(shaded)).toBe(true);
    expect(shaded).toBeGreaterThan(0);
    expect(shaded).toBeLessThanOrEqual(parts);
  }
}

describe('question bank', () => {
  it('has 150 questions, each with its own id and its own prompt and passage', () => {
    expect(ALL).toHaveLength(150);
    expect(new Set(ALL.map((q) => q.id)).size).toBe(150);
    expect(new Set(ALL.map((q) => `${String(q.passage ?? '')}|${String(q.prompt)}`)).size).toBe(150);
  });

  for (const [subject, questions] of Object.entries(BANK)) {
    describe(subject, () => {
      it('has 5 questions in each band, with ids that match and different skills', () => {
        expect(questions).toHaveLength(30);
        for (const band of BANDS) {
          const inBand = questions.filter((q) => q.band === band);
          expect(inBand.map((q) => q.id)).toEqual([1, 2, 3, 4, 5].map((n) => `${subject}-${band}-${n}`));
          expect(new Set(inBand.map((q) => q.skill)).size).toBe(5);
        }
      });

      it('spreads the right answers over the four positions', () => {
        for (const position of [0, 1, 2, 3]) {
          const count = questions.filter((q) => rightAt(q) === position).length;
          expect(count / questions.length, `position ${position}`).toBeLessThanOrEqual(0.35);
        }
      });
    });

    it.each(questions.map((q) => [String(q.id), q] as const))('%s follows the schema and the limits', (_id, q) => {
      for (const key of Object.keys(q)) expect(FIELDS.has(key), key).toBe(true);
      expect(q.subject).toBe(subject);
      expect(BANDS).toContain(q.band);

      expect(isText(q.skill)).toBe(true);
      expect((q.skill as string).length).toBeLessThanOrEqual(LIMITS.skill);

      expect(isText(q.prompt)).toBe(true);
      const easy = (q.band as number) <= 2;
      expect((q.prompt as string).length).toBeLessThanOrEqual(easy ? LIMITS.promptEasy : LIMITS.prompt);

      if ('passage' in q) {
        expect(isText(q.passage)).toBe(true);
        expect(words(q.passage as string)).toBeLessThanOrEqual(LIMITS.passageWords);
      }
      if ('figure' in q) checkFigure(q.figure as Raw);

      expect(isText(q.why)).toBe(true);
      expect(words(q.why as string)).toBeLessThanOrEqual(LIMITS.whyWords);

      expect(options(q)).toHaveLength(4);
      for (const option of options(q)) {
        expect(Object.keys(option).sort()).toEqual(['right', 'text']);
        expect(isText(option.text)).toBe(true);
        expect(option.text.length).toBeLessThanOrEqual(LIMITS.option);
        expect(typeof option.right).toBe('boolean');
        expect(option.text).not.toMatch(/\b(all|none|both) of (the above|these)\b/i);
      }
      expect(options(q).filter((o) => o.right)).toHaveLength(1);
      expect(new Set(options(q).map((o) => o.text.toLowerCase())).size).toBe(4);

      for (const text of strings(q)) expect(text).not.toMatch(/[\u2013\u2014]/);
    });
  }

  it('spreads the right answers over the four positions in the whole bank', () => {
    for (const position of [0, 1, 2, 3]) {
      expect(ALL.filter((q) => rightAt(q) === position).length / ALL.length).toBeLessThanOrEqual(0.35);
    }
  });

  it('does not give the right answer away by its length', () => {
    const lengths = (q: Raw, right: boolean) => options(q).filter((o) => o.right === right).map((o) => o.text.length);
    const longest = ALL.filter((q) => Math.max(...lengths(q, true)) > Math.max(...lengths(q, false)));
    const shortest = ALL.filter((q) => Math.max(...lengths(q, true)) < Math.min(...lengths(q, false)));
    expect(longest.length / ALL.length).toBeLessThanOrEqual(0.35);
    expect(shortest.length / ALL.length).toBeLessThanOrEqual(0.35);
  });

  it('uses figures sparingly', () => {
    const figures = ALL.filter((q) => 'figure' in q).length;
    expect(figures).toBeGreaterThanOrEqual(12);
    expect(figures).toBeLessThanOrEqual(20);
  });
});
