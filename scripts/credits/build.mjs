/**
 * Turns the working groups' files in docs/civic-credits into what the app reads. Run after changing them:
 *   node scripts/credits/build.mjs
 * It stops at the first thing that does not fit, so a broken paper never reaches the app.
 */
import { readdirSync, readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const from = join(root, 'docs/civic-credits');
const to = join(root, 'src/modules/credits/content');
const json = (p) => JSON.parse(readFileSync(join(from, p), 'utf8'));
const problems = [];
const need = (ok, what) => { if (!ok) problems.push(what); return ok; };
for (const d of ['papers', 'minutes']) { rmSync(join(to, d), { recursive: true, force: true }); mkdirSync(join(to, d), { recursive: true }); }
const write = (name, value) => writeFileSync(join(to, name), `${JSON.stringify(value)}\n`);

const register = json('register/papers.json').filter((g) => g.id !== process.env.SKIP);
const papers = [];
const groups = [];
const decisions = [];
for (const g of register) {
  const group = json(`groups/${g.id}.json`);
  need(group.members.length >= 6, `${g.id}: fewer than 6 members`);
  groups.push({ id: g.id, name: g.name, remit: group.remit, bodies: group.bodies, members: group.members });
  writeFileSync(join(to, 'minutes', `${g.id}.json`), `${JSON.stringify({ text: readFileSync(join(from, `minutes/${g.id}.md`), 'utf8') })}\n`);
  for (const d of json(`decisions/${g.id}.json`)) {
    need(['settled', 'owner', 'expert', 'law'].includes(d.status), `${d.id}: status "${d.status}"`);
    // Numbers such as "C13:" point at our own list of contradictions. Readers do not need them.
    const question = d.question.replace(/^C\d+( and C\d+)*[:.]\s*/, '').replace(/\s*\(C\d+(, C\d+)*\)/g, '');
    decisions.push({ ...d, question: question[0].toUpperCase() + question.slice(1), group: g.id });
  }
  const found = new Map();
  for (const f of readdirSync(join(from, 'papers', g.id)).filter((f) => f.endsWith('.md')).sort()) {
    const m = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(readFileSync(join(from, 'papers', g.id, f), 'utf8'));
    if (!need(m, `${g.id}/${f}: no heading block`)) continue;
    const meta = Object.fromEntries(m[1].split('\n').filter((l) => l.includes(':')).map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim().replace(/^"|"$/g, '')]));
    need(!/\u2014/.test(m[2]), `${meta.id}: long dash`);
    need(!found.has(meta.id), `${meta.id}: twice`);
    const body = m[2].replace(/^\s*# .*\n/, '');
    found.set(meta.id, { id: meta.id, title: meta.title, group: g.id, version: meta.version, summary: meta.summary, audience: meta.audience, plan: meta.plan, file: `docs/civic-credits/papers/${g.id}/${f}`, words: body.split(/\s+/).length });
    write(`papers/${meta.id}.json`, { text: body });
  }
  for (const p of g.papers) need(found.has(p.id), `${p.id} ${p.title}: missing`);
  papers.push(...found.values());
}
for (const group of ['council', 'author']) for (const d of json(`decisions/${group}.json`)) decisions.push({ ...d, group });
need(new Set(decisions.map((d) => d.id)).size === decisions.length, 'two decisions share a number');
write('papers.json', papers);
write('groups.json', groups);
write('decisions.json', decisions);
// Certificates: what each job needs is written in words by the rates group, and matched here to the list. A word that is not on the list stops the build.
const quals = json('data/qualifications.json');
const tests = json('data/skill-tests.json');
const known = new Set(quals.qualifications.map((q) => q.id));
for (const [words, groups] of Object.entries(quals.covers)) for (const id of groups.flat()) need(known.has(id), `"${words}": no certificate "${id}"`);
for (const q of quals.qualifications) need((q.kind === 'test') === (q.id in tests), `${q.id}: a test and its questions belong together`);
for (const [id, x] of Object.entries(tests)) for (const y of x.questions) need(y.options.filter((o) => o.right).length === 1, `${id}: "${y.q}" needs one right answer`);
const roles = json('data/roles.json');
for (const r of roles.roles) r.requires = r.needs.flatMap((n) => (need(n in quals.covers, `${r.id}: "${n}" is not in qualifications.json`) ? quals.covers[n] : []));
write('roles.json', roles);
const { covers: _, ...list } = quals;
write('../../skills/content/qualifications.json', list);
write('../../skills/content/tests.json', tests);
write('qualifications.json', quals.qualifications.map(({ id, name, kind }) => ({ id, name, kind })));
// Where the plan and the law meet. Every entry needs at least two ways across, and papers that exist.
const changes = json('register/changes.json');
for (const c of changes) {
  need(c.options.length > 1, `${c.id}: needs two ways across`);
  need(['found', 'advised', 'checked', 'discussed', 'settled'].includes(c.stage), `${c.id}: stage "${c.stage}"`);
  for (const p of c.papers) need(papers.some((x) => x.id === p), `${c.id}: no paper ${p}`);
}
write('changes.json', changes);
for (const f of ['parameters', 'pilot', 'verification', 'funding']) write(`${f}.json`, json(`data/${f}.json`));
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
console.log(`${papers.length} papers, ${papers.reduce((n, p) => n + p.words, 0)} words, ${groups.length} groups, ${groups.reduce((n, g) => n + g.members.length, 0)} members, ${decisions.length} decisions`);
