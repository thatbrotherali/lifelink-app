/** Copies the researched lists (scripts/places/lists) into the app, without the notes on where each entry was seen. */
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
const from = new URL('./lists/', import.meta.url);
const to = new URL('../../src/modules/services/data/countries/', import.meta.url);
for (const f of readdirSync(from).filter((x) => x.endsWith('.json'))) {
  const { iso, checked, services, laws } = JSON.parse(readFileSync(new URL(f, from), 'utf8'));
  const clean = ({ seen, ...rest }) => rest;
  writeFileSync(new URL(f, to), `${JSON.stringify({ iso, checked, services: services.map(clean), laws: laws.map(clean) })}\n`);
}
