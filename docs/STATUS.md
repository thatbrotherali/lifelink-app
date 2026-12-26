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

## Stage 2c: the Circle interface (branch `stage-2c-circle`)
- New look, navigation, Home, Find anything, person pages, big-button Home; every area's front page redrawn. See SPEC section 15.
- Not built yet, so not shown: radio, films, health topic search, member search, group video.
- `/more` leads to `/find`.
- Never tried on real phones, Safari, Firefox or real screen readers.
