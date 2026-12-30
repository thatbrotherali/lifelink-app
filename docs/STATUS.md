# Status
- 1a Specification, shell, design: published
- 1b Messages and calls, Learn: built, merged and published (26 Dec 2026). Messages has no public server yet
- 2a SOS, Wellbeing, Create & enjoy, Community, Brain training: published. Chat server setup: written, tested without a real server (26 Dec 2026)
- 2b Independent review and packaging: not started

Open points
- Communication: nothing arrives while LifeLink is closed (no push). TURN relay and Docker files not yet run for real.
- Tested only in Chromium on Linux. Safari, Firefox, Windows, phones and screen readers still to do.
- 4 moderate npm advisories in build-time tools behind vite-plugin-pwa; revisit when fixed upstream.

Publishing (25 Dec 2026)
- Repository: thatbrotherali/lifelink-app. `main` holds the source; `gh-pages` holds only the built app.
- Address: https://app.peopleoftheworld.net (GitHub Pages, branch gh-pages, folder /). Search engines asked not to list it.
- To publish: `npm run build`, then replace the contents of `gh-pages` with `dist` plus CNAME, .nojekyll and the music folder at `media/music/` (not in the source branch).

## Stage 2b, first part: Market and World news (published 26 Dec 2026)
- Civic Credits trial seen as a member, program or business; open ledger; interest note for organisations. The old demo in Me is gone.
- World news with real headlines from three sources, comments and debates kept on the device, and a practice debate.
- `.github/workflows/news.yml` refreshes headlines every three hours. First run 26 Dec 2026: all five feeds answered. Turn it off under Actions on GitHub.
- When publishing the app, pull `gh-pages` first and keep its own `news/latest.json`: it is newer than the one in the build.
- Quiet mode is now saved at once; before, it could be lost if the app restarted immediately.
- Known: `learn.spec.ts` "private notes need the passcode" failed once in a full run and passed 16 repeats. Look for a race between saving and locking.

## Stage 2c: the Circle interface (published 26 Dec 2026)
- New look, navigation, Home, Find anything, person pages, big-button Home; every area's front page redrawn. See SPEC section 15.
- Not built yet, so not shown: health topic search, member search, group video.
- `/more` leads to `/find`.
- Never tried on real phones, Safari, Firefox or real screen readers.

## Stage 3, first part: starting point, radio, films (published 27 Dec 2026)
- **Find your starting point** (docs/PLACEMENT.md): 150 questions, five subjects, up to three sessions of seven. Each question
  was answered without the key by a reviewer; all 150 agreed. The difficulty levels are judgements, not measurements.
- Simulated learners, not real ones: about 19 questions place 47% exactly and 91% within one level per subject. A fixed test of
  the same length, marked by counting, manages 34% and 76%. People at levels 5 and 6 are placed 0.7 to 0.9 of a level too low.
- Next for it: real learners, to measure how hard each question really is. Some digital questions at levels 5 and 6 look too easy.
- The camera is not built and nothing in the app uses it.
- Learn has 97 linked lessons (12 seen only in a listing). The owner should read the Oak National Academy terms and the MDN licence page.
- **Radio** (7 stations) and **films** (8) in Enjoy. All played in a real browser on 27 Dec 2026. No subtitles yet.
- Health topic search waits for the MedlinePlus topic file.

## Stage 4: Ask LifeLink, and Government and help (published 27 Dec 2026)
- Ask LifeLink was tested with a stand-in AI only. Signing in to the real OpenRouter still has to be tried with a real account.
- Government and help: lists for 18 countries (AU, NZ, GB, IE, US, CA, ZA, KE, NG, GH, IN, PH, JM, TT, FJ, PG, BR, MX), 274 services
  and 68 laws, and worldwide entries for all others. A person in each country should check them. Gaps are in the researchers' notes below.
- Links, 27 Dec 2026: 311 of 353 answered. The rest gave no answer that could be read from Brisbane, which may mean a block, a slow
  site or a dead link: NSW legislation, New Brunswick, Yukon and Justice Canada laws, AEC, Fala.BR, FLAC, NHRC India, RGD, NHT and MLSS Jamaica, Work and Income
  (phone), Fiji employment law, Ghana births and legal aid, Kenya GBV page and Boma Yangu, PNG Public Solicitor, Mexico IFDP and Diputados,
  Scotland SDAFMH, ten Philippine sites, six from Trinidad and Tobago, CCMA, NATLEX, FAOLEX, ILO, Refworld, OHCHR.
- To check first: both ombudsman numbers in Australia, New Zealand food help, food and cash help in Fiji and
  PNG, housing in NG, GH, PG and MX. USA.gov's phone line closes on 29 Dec 2026 and is not listed. "079" in Mexico was left out as unconfirmed.
- Next: the same lists for more countries; a check of all links every month; Open Referral and 211 data where they are free.

## Stage 6: the journey (published 27 Dec 2026)
- See docs/JOURNEY.md. Built by three agents on stage 5, then reviewed by one who had not built it. Its four "must fix" points are fixed and
  tested (`src/core/urgent.test.ts`, `tests/e2e/danger.spec.ts`): emergencies in people's own words, a way out on every violence page,
  sensitive questions forgotten, and calling people without a server.
- Everyday words: about 40 to 50% of unusual sentences were understood in the fairest held-back tests. Danger to life is tested with 39
  sentences and 21 that must not raise it, all known to the author: real people will find more.
- Crisis lines with a number are listed for AU, BR, CA, GB, IE and US only. Elsewhere the page leads to a directory of helplines.
- Before a wide launch: someone who works with domestic violence reads "I feel unsafe"; someone who works in crisis support reads the
  words for people in despair; an educator reads the 30 phrases of the starting point.
- Not tried: real phones, real screen readers, Safari, Firefox, fingerprint unlock on a real device, the phone's contact list.

## Stage 5, first part: Local works and My record (published 27 Dec 2026)
- See SPEC sections 18 to 20. Tested between two separate browsers on one computer: post, open, put down, accept, confirm, record, CV.
- Not tried on real phones or between real people. The board is empty: a first real organiser is needed.
- Next: a shared server, then vouching and official identity, then one council or community partner.

## Stage 6, works and record (branch stage-6-do, not published)
- One tracker for helper and organiser, drafts, passcode at the moment of value, calmer record, volunteering only in Local works. See SPEC 19 and 20.
- Device unlock: built, and tested with Chromium's test authenticator, which computes a real PRF. Not tried on any real fingerprint reader, iPhone,
  Android phone, Safari or Firefox. A passkey may be synced by the device's password manager.
- The camera scanner in Local works ignored work codes, because it only accepted codes starting with "lifelink:". Fixed; not tried with a real camera.
- To add in Health (another folder): a link to `/record/area/health`, "The longer view is in My record".

## Stage 7: Where I stand, and what I am due (published 27 Dec 2026)
- See SPEC section 21. 23 entries for Australia and Queensland; missing housing, food and energy listings added to Get help.
- Not reviewed by a social worker, a community legal centre or a settlement service. Do this before a wide launch.

## Stage 8: Help first (published 28 Dec 2026)
- Code licence: AGPL-3.0-only, with `NOTICE.md` for what it does not cover.
- See SPEC section 22.

## Stage 9: the plan, and the United States (published 28 Dec 2026)
- See SPEC sections 23 and 24. US services: 42 national, every state's government and laws.
- Some US facts come from official pages as shown in search results, because the pages themselves could not be opened: unemployment, wages, SSI, Lifeline, Medicaid's 45 days. A person should open each once.

## Stage 10: Civic Credits, in practice (published 29 Dec 2026)
- Ten simulated working groups, 69 draft papers, 156 decisions, a list of 23 changes to discuss with government; the common pool with broad public figures; practice town with jobs, two confirmations, reserve, book and eleven ways to cheat.
- Checked at the source by us: Fair Work Act s 323 (wages in money); the BIS working papers 943 and 972 that chapter 8 cites are not about local currencies.
- Not checked by any real lawyer, accountant, economist, payroll officer or security tester. Most award pages would not open, so 47 of 55 jobs rest on the national minimum wage and broad market pay.
