# Module guide

How to build a LifeLink module without touching the shell. `docs/SPEC.md` is binding; this explains the code.

## Rules in one minute
- Work only in `src/modules/<id>/`. Never import from another module or from `src/app`.
- Import from `@/core`, `@/platform`, `@/ui`, `react`, `react-router` and `lucide-react` (icons).
- No text in components: every word comes from `strings` through `t()`.
- Show real state only. Mark anything simulated with `<DemoTag />`.
- No requests to third parties. Bundle what you need. Ask the lead before adding a dependency.
- `npm run typecheck && npm test && npm run build && npm run test:e2e` must pass.
  `tests/unit/contract.test.ts` checks most of these rules and names the offending file.

## The contract
`src/modules/<id>/index.ts` default-exports a `LifeLinkModule` (typed and commented in `src/core/module.ts`).

| Field | Notes |
|---|---|
| `id` | Folder name, address `/<id>`, prefix for text keys and stores |
| `nameKey`, `descriptionKey` | Text keys. The description is one short line, shown in Find |
| `icon`, `order` | A Lucide icon; unique number, lower comes first |
| `status` | Change `'building'` to `'ready'` when the module works. Removes the tag and enables `HomeCard` |
| `routes` | `path` is relative to `/<id>`; `''` is the front page; `'course/:courseId'` works. `load` must be a dynamic `import()` of a default export |
| `area` | Its colour and place: `people`, `news`, `enjoy`, `learn`, `health`, `market`. CSS gets `--area` and `--on-area` |
| `placement`, `tabKey` | `'tab'` puts the module beside the main one of its area, as a tab in the header (Community in People) |
| `HomeRow` | Optional. `<ListRow>`s under "Pick up again" on Home, or `null`. Others may see Home: nothing private. Use `React.lazy` |
| `HomeCard` | Only for something that cannot wait, such as an open alert. Stands above everything on Home |
| `find` | Optional. Resolves to what "Find anything" can lead to. Loaded when Find opens; searched on the device only. `needs` (see `src/core/needs.ts`) and `call` put help first |
| `tools` | Optional. What an AI may do here for the member, see `src/core/tools.ts`. Public things only; use `confirm` for sound or anything that contacts others |
| `record` | Optional. What this module can say in My record: what is so now, the next step, what was achieved. Shown only to the member, after the passcode. See `src/core/record.ts` |
| `Dock` | Optional. A one-line strip above the bottom bar on every page while something runs, such as music. Return `null` otherwise |
| `strings` | `{ en: { '<id>.key': '…' } }` |
| `stores` | `{ name: 'standard' \| 'private' }`. Declare every store you use |
| `notExported` | Names of declared stores that hold keys, passwords or caches. The export names them but leaves them out |
| `start` | Runs once at start-up, opened or not. For accounts, reminders and similar. Must be quick |
| `exportData`, `deleteData` | Only for data **outside** declared stores (your own IndexedDB, a server). Declared stores are exported and deleted for you. `deleteData` also runs while the vault is locked |

Keep `index.ts` light: contract, icon, strings. Front pages are fetched in the background after start-up, so
load heavy libraries with `import()` inside the page, when they are needed.
Errors thrown while rendering are contained by the shell. Errors in event handlers and promises are not:
catch them and tell the member what to do.

## Core services (`@/core`)
**Storage.** `const entries = getStore<Entry>('wellbeing', 'entries')` at the top of a file. Methods: `get`,
`put(key, value)`, `delete`, `list` (sorted by key), `clear`, `count`, `subscribe`. In components use
`useStore(entries)`, which returns `{ status, entries: [{ key, value }] }` and follows changes in all tabs.
Values: plain JSON data, `Date`, `Blob`, `ArrayBuffer`, `Uint8Array`. Start keys with an ISO date to sort by time.
Store names are permanent; new fields should be optional, because old records will not have them.

**Private stores.** Same interface, encrypted, and only usable while unlocked. Wrap the page in `<VaultGate>`,
which handles "no passcode yet", "locked" and "not on https". Otherwise calls throw `VaultError` with a `code`.
The vault can lock at any moment, so catch errors on save and keep what the member typed.
`list()` decrypts everything: fine for thousands of small records, not for large media.
The store name and number of records are visible at rest; keys and contents are not.
SOS details are the one exception: `src/modules/safety/sealed.ts` explains why they are outside the vault.

**SOS.** Before any sound, vibration or notification, check `alerts.isQuiet()` (or `useQuiet()`): the member may be
hiding. `useEmergencyNumber()` gives the number the member entered. A messaging module can offer itself to SOS with
`alerts.registerChannel()`; it must report only what it knows (`sent` means that the server has it).

**Circle.** Messaging gives Home its people with `circle.set()`; `useCircle()` reads them. Nothing about them is stored.

**Vault.** `useVaultStatus()` gives `loading | unavailable | unset | locked | unlocked`; `vault.lock()`.
Call `noteActivity()` during long hands-off use (a call, a video) so that the vault does not lock.

**Session.** `useProfile()` gives name, colour and contact code (always present inside a module page, except on
SOS, which also opens before the profile exists). `useAccount()` gives the online account state.
*Communication:* implement `AccountProvider` and call `session.registerAccountProvider(provider)` from `start`.
`getState()` must return the same object until something changes. The LifeLink card then includes the address,
and "Delete everything" calls `signOut()`. `parseContactCode(text)` reads a scanned card.
`src/modules/me/strings.ts` (privacy page, card notes) states that nothing leaves the device: when that stops
being true, send the lead the corrected wording in the same change.

**Text.** `const t = useT()`, then `t('learn.greeting', { name })`. Plurals: define `learn.done.one` and
`learn.done.other`, call `t('learn.done', { count })`. Use `formatDate` and `formatNumber`, never `toString`.
Write literal keys in `t('…')`, or a template such as `` t(`learn.level.${x}`) ``, so that tests can check them.

## Device features (`@/platform`)
`platform.share`, `.notifications` (while the app runs; not push), `.geolocation`, `.install`, `.network`,
`.storage`, `.files.save(name, blob)`, `.deviceCheck`
(fingerprint, face or device PIN); hooks `useOnline()` and `useInstallState()`. They return outcomes such as
`{ ok: false, reason: 'denied' }` instead of throwing. Need another device feature? Ask the lead to add it there.

## Interface (`@/ui`)
`PageHeader` (one per page: holds the `h1`, sets the title; use `back` on sub-pages. Without `back` it is the coloured band of a front page, and `children` stand in it), `Card`, `ListRow` inside
`<ul className="ll-list">`, `Button`, `ButtonLink`, `IconButton`, `TextField`, `TextArea`, `Select`, `Switch`,
`Checkbox`, `SegmentedControl`, `Tabs`, `Dialog`, `useToast`, `Banner`, `EmptyState`, `ProgressRing`, `Tag`,
`DemoTag`, `Avatar`, `VaultGate`, `RingsMark`, `BuildingPage` (delete your use of it once the module is real).
Helpers: `ll-stack`, `ll-stack-s`, `ll-row`, `ll-grid`, `ll-measure`, `ll-muted`, `ll-small`, `ll-visually-hidden`.

Styling: your own CSS file, class names starting with `<id>-`, colours and sizes from `src/ui/tokens.css` only.
- Lay out with `@container page (min-width: 48rem) { … }`, not `@media`. It accounts for the side navigation
  and text size. Roughly: phone 20rem, tablet 34rem, desktop 68rem of page width.
- Use logical properties (`margin-inline-start`, not `margin-left`) so right-to-left languages work.
- Give grid columns `minmax(0, 1fr)` so long words wrap instead of overflowing.
- `--sos` belongs to SOS. The rings belong to identity and connection; do not use them as decoration.
- One primary button per view. Targets 44px or more. No emoji as icons, no all-capitals labels.
- Copy: plain words, short, sentence case. Errors say what happened and what to do.

## Shared pieces
- Sound: before playing or recording, `claimSound(stop)` from `@/core`. It stops whatever else was playing, and returns
  `undefined` during a call or an SOS. Calls and SOS use `interruptSound(reason)`. Opening the SOS page does it already.
- A form that keeps what was typed: `useDraft` and `DraftNote` from `@/ui`, with a store named `drafts`.
- Acts that are rarely needed: `<details className="ll-more">`.
- A link out of LifeLink: `LeaveDialog` from `@/ui`. Keep addresses in a `.json` file.
- A member's own EPUB or course file: `createLibrary`, `FileOpener` and `Reader` in `@/ui/reader/`.
- QR codes: `QrCode`, `Scanner` and `readPicture` in `@/ui/qr/`.
- Files for the share sheet: `platform.share.canShareFile` and `shareFile`.

## Tests
- Logic: `something.test.ts` beside the code. Storage and WebCrypto work in tests and start empty each time.
- Flows: `tests/e2e/<id>.spec.ts`, importing `test`, `expect` and `firstRun` from `./helpers`. That `test` also
  fails on console errors and on requests to other hosts.
- Add your page paths to `PATHS` in `tests/e2e/screens.spec.ts` for axe, three sizes, both themes and 200% text.
- When you replace a "being built" page, update the checks for it in `tests/e2e/shell.spec.ts`.

## Worked example: a private notes module
`src/modules/notes/index.ts`
```ts
import { NotebookPen } from 'lucide-react';
import type { LifeLinkModule } from '@/core';
import { strings } from './strings';

const module: LifeLinkModule = {
  id: 'notes',
  nameKey: 'notes.name',
  descriptionKey: 'notes.description',
  icon: NotebookPen,
  order: 55,
  status: 'ready',
  routes: [{ path: '', load: () => import('./NotesPage') }],
  strings,
  stores: { entries: 'private' },
};

export default module;
```
`src/modules/notes/strings.ts`
```ts
import type { StringTable } from '@/core';

export const strings: StringTable = {
  en: {
    'notes.name': 'Notes',
    'notes.description': 'Private notes on this device',
    'notes.new': 'New note',
    'notes.saveFailed': 'The note was not saved. Unlock your private space and try again.',
    'notes.empty': 'No notes yet. Write the first one above.',
    'notes.count.one': '{count} note',
    'notes.count.other': '{count} notes',
  },
};
```
`src/modules/notes/entries.ts`
```ts
import { getStore } from '@/core';

export interface Note {
  text: string;
  at: string;
}
export const entries = getStore<Note>('notes', 'entries');

export async function addNote(text: string, now = new Date()): Promise<void> {
  const at = now.toISOString();
  await entries.put(`${at}-${crypto.randomUUID()}`, { text: text.trim(), at });
}
```
`src/modules/notes/NotesPage.tsx`
```tsx
import { useState, type FormEvent } from 'react';
import { formatDate, useStore, useT } from '@/core';
import { Button, Card, ListRow, PageHeader, TextArea, useToast, VaultGate } from '@/ui';
import { addNote, entries } from './entries';

export default function NotesPage() {
  const t = useT();
  return (
    <>
      <PageHeader title={t('notes.name')} intro={t('notes.description')} />
      <VaultGate><Notes /></VaultGate>
    </>
  );
}

function Notes() {
  const t = useT();
  const toast = useToast();
  const { status, entries: notes } = useStore(entries);
  const [text, setText] = useState('');
  const [error, setError] = useState<string>();
  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;
    try {
      await addNote(text);
      setText('');
      setError(undefined);
      toast(t('common.saved'));
    } catch {
      setError(t('notes.saveFailed')); // The text stays in the field.
    }
  };
  return (
    <div className="ll-stack ll-measure">
      <form className="ll-stack" onSubmit={(e) => void save(e)}>
        <TextArea label={t('notes.new')} value={text} onChange={(e) => setText(e.target.value)} error={error} />
        <div><Button type="submit" variant="primary">{t('common.save')}</Button></div>
      </form>
      {status === 'ready' && notes.length === 0 && <p className="ll-muted">{t('notes.empty')}</p>}
      {notes.length > 0 && (
        <Card title={t('notes.count', { count: notes.length })}>
          <ul className="ll-list">
            {[...notes].reverse().map(({ key, value }) => (
              <ListRow key={key} title={value.text} detail={formatDate(value.at)} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}
```
`src/modules/notes/entries.test.ts`
```ts
import { expect, it } from 'vitest';
import { openVaultInTests, useModuleInTests } from '@/test';
import { addNote, entries } from './entries';
import notes from './index';

useModuleInTests(notes);

it('saves a trimmed note', async () => {
  await openVaultInTests();
  await addNote('  Water the plants ');
  expect((await entries.list())[0]?.value.text).toBe('Water the plants');
});
```
Only a brand-new module needs one line in `src/app/registry.ts`, which the lead adds. The planned ones are there.
