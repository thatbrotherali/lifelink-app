import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { declareStores, getStore } from '@/core/storage';
import { DraftNote, useDraft, type Draft } from './Draft';
import { ToastProvider } from './Toast';

interface V { title: string; place: string }
declareStores('drafttest', { drafts: 'standard' });
const store = getStore<Draft<V>>('drafttest', 'drafts');
const START: V = { title: '', place: 'here' };
let finish: () => Promise<void>;
function Form({ base }: { base?: string }) {
  const d = useDraft(store, 'new', START, base);
  finish = d.finish;
  if (!d.ready) return null;
  return <><input aria-label="Title" value={d.value.title} onChange={(e) => d.change({ title: e.target.value })} /><output>{d.value.place}</output><DraftNote draft={d} /></>;
}
const show = (base?: string) => render(<ToastProvider><Form base={base} /></ToastProvider>);
const field = async () => (await screen.findByLabelText('Title')) as HTMLInputElement;
const type = async (value: string) => fireEvent.change(await field(), { target: { value } });
beforeEach(() => store.clear());
afterEach(cleanup);

it('saves by itself, says so, and continues after coming back', async () => {
  show();
  await type('Creek');
  await screen.findByText('Draft saved on this device');
  await type('Creek and park');
  cleanup(); // Leaves before the pause is over.
  await waitFor(async () => expect((await store.get('new'))?.value.title).toBe('Creek and park'));
  show();
  expect((await field()).value).toBe('Creek and park');
  expect(screen.getByText('Here is the draft you left')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Discard draft' }));
  await waitFor(async () => expect((await field()).value).toBe(''));
  expect(await store.count()).toBe(0);
});
it('leaves nothing behind when the form is empty again, or finished', async () => {
  show();
  await type('Creek');
  await screen.findByText('Draft saved on this device');
  await type('');
  await waitFor(async () => expect(await store.count()).toBe(0));
  await type('Creek');
  await finish();
  cleanup();
  await new Promise((r) => setTimeout(r, 500));
  expect(await store.count()).toBe(0);
});
it('takes no draft of an older version of the same thing, and fills in fields that are new', async () => {
  await store.put('new', { value: { title: 'Old' } as V, at: '2027-01-01T00:00:00.000Z', base: 'v1' });
  show('v2');
  expect((await field()).value).toBe('');
  cleanup();
  show('v1');
  expect((await field()).value).toBe('Old');
  expect(screen.getByText('here')).toBeTruthy();
});
