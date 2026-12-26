import { describe, expect, it } from 'vitest';
import { buildExport, deleteEverything } from '@/core/data';
import { openVaultInTests, useModuleInTests } from '@/test';
import learn from './index';
import { notes, saveNote } from './notes';
import { finishLesson, markOpened, openPage, openStep, progress, remove, save, setFinished, statusOf } from './progress';

useModuleInTests(learn);
const LINK = 'link:x' as const;
const COURSE = 'carried:c' as const;

describe('progress', () => {
  it('goes from saved to started to finished and back', async () => {
    await save(LINK, 'X');
    expect(statusOf(await progress.get(LINK))).toBe('saved');
    await markOpened(LINK, 'X');
    expect(statusOf(await progress.get(LINK))).toBe('started');
    await setFinished(LINK, 'X', true);
    expect(statusOf(await progress.get(LINK))).toBe('finished');
    await setFinished(LINK, 'X', false);
    expect(statusOf(await progress.get(LINK))).toBe('started');
    await remove(LINK);
    expect(statusOf(await progress.get(LINK))).toBeUndefined();
  });

  it('keeps the place in a course and finishes it only when every lesson is done, in any order', async () => {
    const all = ['a', 'b', 'c'];
    await openStep(COURSE, 'C', 'b', 2, 3);
    expect(await progress.get(COURSE)).toMatchObject({ lesson: 'b', step: 2, lessonsTotal: 3 });
    await finishLesson(COURSE, 'C', 'b', all);
    expect(await progress.get(COURSE)).toMatchObject({ lesson: 'a', step: 0, lessonsDone: ['b'] });
    await finishLesson(COURSE, 'C', 'a', all);
    await finishLesson(COURSE, 'C', 'a', all);
    expect((await progress.get(COURSE))!.finishedAt).toBeUndefined();
    await finishLesson(COURSE, 'C', 'c', all);
    expect(await progress.get(COURSE)).toMatchObject({ lessonsDone: all });
    expect(statusOf(await progress.get(COURSE))).toBe('finished');
  });

  it('loses nothing when changes arrive together', async () => {
    await Promise.all([save(LINK, 'X'), openPage(LINK, 'X', 4, 9, 7), setFinished(LINK, 'X', true)]);
    expect(await progress.get(LINK)).toMatchObject({ page: 4, block: 7, savedAt: expect.any(String), finishedAt: expect.any(String) });
  });
});

describe('notes and data', () => {
  it('keeps notes private, removes empty ones, and exports them with the rest', async () => {
    await expect(saveNote(LINK, 'X', 'secret')).rejects.toThrow();
    await openVaultInTests();
    await saveNote(LINK, 'X', 'secret');
    await saveNote(COURSE, 'C', 'other');
    await saveNote(COURSE, 'C', '  ');
    expect((await notes.list()).map((n) => n.key)).toEqual([LINK]);
    await save(LINK, 'X');
    const { stores } = (await buildExport()).modules.learn!;
    expect(stores.progress).toHaveLength(1);
    expect(stores.notes![0]).toMatchObject({ value: { text: 'secret' } });
    expect(Object.keys(stores).sort()).toEqual(['files', 'gamePrefs', 'games', 'notes', 'pages', 'pictures', 'progress', 'start']);
    // That nothing is left afterwards is checked in a real browser: tests/e2e/learn.spec.ts.
    expect(await deleteEverything()).toEqual({ failed: [] });
  });
});
