# Status
- 1a Specification, shell, design: published
- 1b Messages and calls, Learn: built, merged and published (26 Dec 2026). Messages has no public server yet
- 2a Wellbeing, SOS, Create & enjoy, Community, Brain training, one-step chat server: in progress
- 2b Independent review and packaging: not started

Open points
- Communication: nothing arrives while LifeLink is closed (no push). TURN relay and Docker files not yet run for real.
- Tested only in Chromium on Linux. Safari, Firefox, Windows, phones and screen readers still to do.
- 4 moderate npm advisories in build-time tools behind vite-plugin-pwa; revisit when fixed upstream.

Publishing (25 Dec 2026)
- Repository: thatbrotherali/lifelink-app. `main` holds the source; `gh-pages` holds only the built app.
- Address: https://app.peopleoftheworld.net (GitHub Pages, branch gh-pages, folder /). Search engines asked not to list it.
- To publish: `npm run build`, then replace the contents of `gh-pages` with `dist` plus CNAME and .nojekyll.
