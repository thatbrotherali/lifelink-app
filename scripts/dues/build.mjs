/**
 * Copies the lists of what people may be due (scripts/dues) into the app: whole for My record, and without the questions
 * for the open page in Get help. The two parts may not import each other. Run after every change: node scripts/dues/build.mjs
 */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const from = new URL('./', import.meta.url);
const src = new URL('../../src/modules/', import.meta.url);
for (const f of readdirSync(from).filter((x) => x.endsWith('.json'))) {
  const list = JSON.parse(readFileSync(new URL(f, from), 'utf8'));
  writeFileSync(new URL(`record/stand/lists/${f}`, src), `${JSON.stringify(list)}\n`);
  const open = list.dues.map(({ id, area, title, about, owner, url, phone, region, who }) => ({ id, area, title, about, owner, url, phone, region, who }));
  writeFileSync(new URL(`services/data/dues/${f}`, src), `${JSON.stringify({ checked: list.checked, dues: open })}\n`);
}
