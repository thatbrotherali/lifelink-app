# Learning content

How to add a provider, an item, a course or a copied page. The rules are in SPEC.md, sections 2 and 10.
After any change run `npm test`: `src/modules/learn/content.test.ts` names the entry that is wrong.

| Kind | Where | What the member gets |
|---|---|---|
| Link | `content/providers.json`, `content/catalogue.json` | A page about it, then the provider's own site in a new tab |
| Carried | `content/carried/` | A copied, reviewed page that works offline |
| Own course | `content/courses/` | Lessons written for LifeLink, offline |
| Imported | On the member's device only | A file they opened themselves |
| Connected | `adapters/connected.ts` | Nothing yet. Types and notes only: **not built** |

Paths are inside `src/modules/learn/`. Pages reach all of these through `adapters/`, never directly.

## Before adding anything
- Read the provider's own licence and terms page. Record what you saw, not what you expect.
- Leave out providers that charge, push loans, need an account before anything useful, or whose terms are unclear.
- Never write "partner", "endorsed" or "official". No logos. The front page says once that nobody has endorsed LifeLink.
- Unknown is a valid answer: use `"signIn": "unknown"`, `"minutes": null`, `"level": "not-stated"`.

## Add a provider
Add an entry to `providers.json`:
- `licence`: `name`, `url`, and a `note` for exceptions. `attribution`: the credit line the provider asks for.
- `country`: where rules and examples come from, or `null`. `cost`: only `"free"` is allowed.
- `signIn`: `not-needed`, `none-seen` (you looked and saw none), `optional`, `unknown`.
- `checked`: the date you checked, as `2026-12-26`.
- `notices`: things that are true for a while. `until` needs a time zone, and the notice disappears by itself then.
  Be Connected gave "9am, 4 January 2027" without a zone; Queensland time is used, the later of the eastern ones.

## Add an item
Add an entry to `catalogue.json`. Open the address yourself first.
- `url` must be https and on the provider's own host.
- `topics`: one or more of `devices`, `safety`, `english`, `maths`, `science`, `world`, `money`, `work`, `health`, `services`.
- `kind`: `lesson`, `article`, `links` (a page of links to elsewhere), `course`, `collection`.
- `summary` and `outcomes`: your own plain words, never copied. Say it if it is for children or one country only.
- `evidence`: `opened` if somebody read the page, `listing` if only its address was seen in the provider's own list.
  With `listing`, the page tells members that the description comes from the title.
- `keywords`: other words people may type.
- `level`: `beginner`, `introductory`, `intermediate`, `advanced` (up to first-year college), `children` or `not-stated`.
  Use the provider's own word where it gives one; OpenLearn's levels 1 and 2 are `introductory` and `intermediate`.
- `audience`: `"adults"` if it was made for adults. Leave it out otherwise.

To remove an item, delete it. Members who saved it keep the title in My learning.

## Starting paths
`src/modules/learn/start/paths.json` gives the first lessons after "Find your starting point" (`docs/PLACEMENT.md`).
Each subject and band has one to three ids for `adult` and for `young`, best first: catalogue ids or `course:<id>`.
Before deleting an item, replace it there. `start/paths.test.ts` finds missing ids, adult items offered to young people,
and first digital lessons that may need an account. Which band an item suits is our judgement, not the provider's.

## Add or change a course
One JSON file per course, format `lifelink-course` version 1, typed as `Course` in `types.ts`. Import it in `courses.ts`.

    course   id, title, summary, language, level, topics, keywords, outcomes, licence, attribution, updated, origin, lessons, next
    lesson   id, title, summary, minutes, steps
    step     title, blocks              one screen; titles differ within a lesson
    block    { "type": "text", "text" }        { "type": "heading", "text" }
             { "type": "list", "ordered", "items" }
             { "type": "note", "tone": "info" | "warn", "title"?, "text" }
             { "type": "phones", "title", "android": [], "iphone": [] }
             { "type": "example", "title", "text" }
             { "type": "check", "id", "question", "options": [{ "text", "right", "why" }] }

- All text is plain text. There is no HTML, so a course cannot run or load anything.
- A check has one right answer, and every option explains itself kindly. Vary the place of the right answer.
- Lesson ids are permanent: progress is stored under them. `next` holds catalogue ids, offered at the end.
- Keep lessons at 3 to 5 minutes, true for Android and iPhone, and not tied to one country.
- "Digital basics" has `licence: To be decided by the owner` and `reviewedBy: null`. Have a second person check it.
  Phone menus change: check the steps again at least once a year.

## Carry a page
Only for licences that allow a changed copy in an app run by a company: CC BY, CC BY-SA, CC0 and public domain.
NonCommercial and NoDerivatives pages need a written agreement first, and the script refuses them.

`scripts/carry-list.json` holds three candidates from the eSafety Commissioner. **None is approved, and nothing has been copied.**

1. The owner reads the licence page and the page itself, then fills in `approvedBy` and `approvedOn`.
2. `npm run carry` shows the list. `npm run carry -- esafety-online-scams` copies one page.
   It takes headings, paragraphs and lists only. It refuses redirects, unlisted pages and existing files.
   It prints the licence stated on the page, and warns if it differs from the list.
3. The copy is in `content/carried/pending/` with `reviewedBy: null`. It is not part of the app.
4. A person compares it with the original. Correct joined words, delete leftovers such as "Read more", check that no
   excluded material is there, and describe every change in `origin.changes`.
5. Fill in `reviewedBy` and `reviewedOn`, and move the file to `content/carried/`. It appears after the next build.

LifeLink refuses to show a carried file without both fields, and the tests fail if one is in the app folder.
Pages go out of date: compare again every few months. Reporting abuse must always go to the live site, never to a copy.

## Files members open
EPUB, Common Cartridge (`.imscc`) and web pages in a zip. Not PDF, H5P (needs scripts), SCORM or locked books.

| Protection | Where |
|---|---|
| Limits: 60 MB file, 5,000 parts, 25 MB of text, 50 MB of pictures, 1,000 pages, 150 MB for all files | `import/errors.ts` |
| Zip: real output is counted while unpacking; overlapping parts, odd names, links and locked files are refused | `import/zip.ts` |
| Pages: DOMPurify with a short list of text elements, when saved and again each time shown | `import/clean.ts` |
| No addresses from the file remain. Outside links are numbered and ask first; pictures come from the file | `import/clean.ts` |
| Pictures: PNG, JPEG, GIF and WebP by their bytes, up to 40 megapixels. No SVG | `import/picture.ts` |

What the file says about its author and licence is shown as unchecked, or as "not found". Keep DOMPurify up to date.
