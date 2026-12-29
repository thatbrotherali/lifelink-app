"""Writes docs/civic-credits/README.md from the files beside it. Run after adding a source, paper or decision."""
import json, pathlib, re
D = pathlib.Path(__file__).resolve().parents[2] / 'docs/civic-credits'
load = lambda p: json.loads((D / p).read_text())
o = []
w = o.append
w('''# Civic Credits: the framework, version 0.1

The Plan to End Poverty names the bodies that would run Civic Credits and the papers they owe. None of those bodies exists yet.
Here ten **simulated** working groups wrote first drafts, so that real lawyers, accountants, economists, workers and shopkeepers
have something exact to correct, and so that LifeLink can run a practice version.

**Every member is invented. No real person or organisation took part, agreed or was consulted. Nothing has been trialled. Nothing
here is legal, tax or money advice.**

## How it fits together
1. `sources/`: copies of the plan's documents, taken 29 December 2026, with links and fingerprints in `sources.json`. The live
   pages are the original. Text by Shareef Ali Rashada; the app's licence does not cover it.
2. `register/conflicts.md`: where the documents disagree. `register/papers.json`: which papers are owed, and by which group.
3. `BRIEF.md`: the rules every group worked under.
4. `groups/`, `minutes/`, `papers/`, `decisions/`, `data/`: what they produced. `decisions/council.json` settles clashes between groups.
5. `review/`: what independent reviewers found.
6. The app reads these files: `node scripts/credits/build.mjs` copies them into `src/modules/credits/content`. Change a number in
   `data/` and the practice town changes with it. Then `python3 scripts/credits/readme.py` rewrites this page.

## What to know first
- As the law group reads it, wages cannot be paid in credits under today's law in Australia or the United States (paper L4).
- Work decides how many credits are created. Public bills, public money and income from common resources decide how many can be
  honoured (paper T3, which has a paragraph for the plan).
- The common pool (papers T7 to T9) has three sources, kept apart: hours in hospitals and schools, what those places do for the town over
  time, and income from what everyone owns. The jobs that common income pays for do not create more credits; those workers
  receives them. `decisions/author.json` holds what the author has decided himself.
- A pilot backed fully by cash tests the machinery. It does not test the plan's main claim (council-8).

## Correct something
Open an issue, or change the file and send a pull request. Say what you do for a living if it bears on the point. A real person's
correction outranks any simulated vote.
''')
w('## The papers\n')
for g in load('register/papers.json'):
    grp = load(f"groups/{g['id']}.json")
    w(f"### {g['name']}\n\n{grp['remit']}\n")
    w('| | Paper | What it settles |\n|---|---|---|')
    for f in sorted((D / 'papers' / g['id']).glob('*.md')):
        m = dict(re.findall(r'^(\w+): (.*)$', f.read_text().split('---')[1], re.M))
        clean = lambda s: s.strip().strip('"').replace('|', '/')
        w(f"| {m['id']} | [{clean(m['title'])}]({f.relative_to(D)}) | {clean(m['summary'])} |")
    n = len(load(f"decisions/{g['id']}.json"))
    w(f"\n[Members](groups/{g['id']}.json), [minutes](minutes/{g['id']}.md), [{n} decisions](decisions/{g['id']}.json)\n")
w('## The documents they come from\n\n| Document | Words | On the website | Copy |\n|---|---|---|---|')
for d in load('sources.json')['documents']:
    w(f"| {d['title'].replace('|', '/')} | {d['words']:,} | [open]({d['url']}) | [file]({d['file']}) |")
(D / 'README.md').write_text('\n'.join(o) + '\n')
print(len(o), 'lines')
