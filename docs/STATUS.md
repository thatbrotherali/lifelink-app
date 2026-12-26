# Status
- 1a Specification, shell, design: built, awaiting owner review (25 Dec 2026)
- 1b Messages: built on branch stage-1b-messages, awaiting merge. Needs a server for real use: server/DEPLOY.md
- 1b Learn: in progress in its own worktree
- 2a Wellbeing, Safety, Create, Community: not started
- 2b Independent review and packaging: not started

Open points
- Safety: contacts in a private store cannot be read while locked. Decide how SOS works when locked.
- Communication: nothing arrives while LifeLink is closed (no push). TURN relay and Docker files not yet run for real.
- Tested only in Chromium on Linux. Safari, Firefox, Windows, phones and screen readers still to do.
- 4 moderate npm advisories in build-time tools behind vite-plugin-pwa; revisit when fixed upstream.

Publishing (25 Dec 2026)
- Repository: thatbrotherali/lifelink-app. `main` holds the source; `gh-pages` holds only the built app.
- Address: https://app.peopleoftheworld.net (GitHub Pages, branch gh-pages, folder /). Search engines asked not to list it.
- To publish: `npm run build`, then replace the contents of `gh-pages` with `dist` plus CNAME and .nojekyll.
