# LifeLink Generation 1 prototype: specification

Owner: Shareef (product). Lead agent: architecture, merging, reporting.
Source: the LifeLink planning documents (Core Specification, Technical Roadmap, Health, Education,
Privacy, Security, Community). This file wins where it differs from them; section 8 lists where and why.

## 1. Goal
One app, one codebase, installable from a web link on Android, iOS/iPadOS, Windows, macOS, Linux and
ChromeOS. It connects members, teaches, entertains without ads or purchases, supports wellbeing, and
prepares for second-generation LifeLink hardware. Testers are invited adults.

Done means two people on different devices can: sign up, chat, call, finish a lesson offline, play media,
log their wellbeing, and send a test SOS.

## 2. Principles (testable; the reviewer checks each)
1. No ads or selling outside Market (section 13), and no autoplay-next, streaks, infinite feeds, engagement nudges or third-party trackers.
2. No third-party network requests in the background. Fonts, icons and libraries are bundled. The app contacts
   another organisation only when the member chooses to (opening a partner course, signing in to a messaging
   server), after saying plainly who will be contacted. No member data goes along except what that needs.
3. Private by default. Wellbeing data never leaves the device unless the member exports it.
4. The member can export everything and delete everything, from Settings.
5. Works offline: the shell, downloaded lessons and wellbeing always open without a connection.
6. Honest interface: anything simulated is labelled "Demo". Never claim encryption, delivery, an
   emergency call or a verified identity that did not happen.
7. Usable by a first-time smartphone user: plain words, labelled icons, targets of 44px or more,
   WCAG 2.2 AA, text to 200%, keyboard and screen reader, reduced motion respected.
8. AI, when added, advises only. It is optional, labelled, and never diagnoses.

## 3. Technology
- TypeScript (strict), React, Vite, React Router (hash routing, so it works from any static host),
  installable PWA with a service worker. Plain CSS with custom-property tokens; no CSS framework.
- IndexedDB for data. WebCrypto for the private vault.
- Messaging and calls: Matrix (matrix-js-sdk with its Rust crypto; Synapse as development server).
- Tests: Vitest for logic, Playwright for flows. Keep dependencies few; each needs a reason.
- Later packaging: Capacitor (mobile stores), Electron or Tauri (desktop). Keep device features behind
  `src/platform/` so a native or second-generation LifeLink OS version can replace them.

## 4. Structure and ownership
    src/app/         shell, routing, module registry          Platform
    src/ui/          tokens, shared components, icons         Platform
    src/core/        storage, vault, session, i18n, export    Platform
    src/platform/    device features behind interfaces        Platform
    src/modules/messages/                                     Communication
    src/modules/learn/                                        Education
    src/modules/wellbeing/  src/modules/safety/               Wellbeing and safety
    src/modules/create/  src/modules/community/               Entertainment and community
    server/          development messaging server              Communication
    tests/           cross-module tests                       Reviewer
An agent edits only what it owns. A change needed elsewhere is requested from the lead. Modules never
import from one another; they share through `src/core` only.

## 5. Module contract
Each module's `index.ts(x)` default-exports a `LifeLinkModule`:
- `id`, `nameKey` and `descriptionKey` (i18n), `icon`, `order`
- `routes`: lazy-loaded, mounted under `/<id>`
- `HomeCard?`: small component for the Home screen, showing real state only
- `strings`: `{ en: Record<string,string> }`; no hard-coded interface text in components
- `stores?`: names of its data stores, each marked `private` (vault) or `standard`
- `exportData?()` and `deleteData?()`, called by Settings
The shell finds modules through one registry file. A module that throws shows a contained error and
leaves the rest of the app working.

## 6. Core services
- **Session**: a profile on this device (display name, avatar colour/initials, language). An
  `AccountProvider` interface lets Communication add Matrix accounts without changing the shell.
- **Storage**: `getStore(moduleId, name)` with get/put/delete/list/clear, typed.
- **Vault**: same interface for `private` stores, encrypted with AES-GCM. A random data key is wrapped
  by a key derived from the member's passcode (PBKDF2-SHA-256, 600,000 iterations, random salt), a fresh
  IV per write. The unwrapped key stays in memory, non-extractable. Locks on request and after
  inactivity. No recovery exists for a forgotten passcode, and the app says so before setting it.
- **Export/delete**: one JSON file with everything (private data only while unlocked); delete clears
  every store, cache and key after a typed or two-step confirmation.
- **Platform**: share, notifications, geolocation, install prompt, network status, persistent storage.

## 7. Areas
| Module | Name shown | Stage | Prototype scope |
|---|---|---|---|
| home | Home | 1a | Greeting, module cards, shortcuts, SOS always reachable |
| me | Me | 1a | Profile, demo LifeLink card with QR contact code, Civic Credits demo, settings |
| messages | Messages | 1b | Encrypted direct and group chat, rooms, one-to-one voice/video |
| learn | Learn | 1b | Doorway to existing open learning systems (section 10); open-format course player, progress, offline; digital basics |
| wellbeing | Wellbeing | 2a | Mood, sleep, activity journal; trends; breathing; support contacts |
| safety | SOS | 2a | Authenticated SOS to trusted contacts: who, where, when (section 11) |
| create | Create & enjoy | 2a | The owner's music first, then video, reading, creator pages (section 12) |
| community | Community | 2a | Events, volunteering, proposals, non-binding polls |
Until its stage, a module shows an honest "being built" page saying what will be there.

## 8. Deliberate differences from the planning documents
- Advertising is kept inside Market (section 13), which nothing else in the app feeds. Paid tiers are left out.
- No personal data on a blockchain: a permanent ledger conflicts with the promised right to delete.
- Civic Credits are demo units with no monetary value, and never reward health activity, because that
  would expose private health information.
- No AI diagnosis or AI therapist: the app tracks, informs and refers to professionals.
- SOS contacts people the member chose. It does not contact emergency services, and says so.
- The LifeLink card is self-declared, not verified ID, and is marked that way.
- No surveillance or crime prediction.
- Dates restart from this prototype.

## 9. Quality gate for each stage
Type check, unit tests, production build and browser tests pass; every screen checked at 360x740,
820x1180 and 1440x900, in light and dark; no console errors; no external requests; axe finds no serious
or critical issue; the agent reports what is unfinished or untested, plainly.

## 10. Learning: connect first, write last (owner decision, 26 Dec 2026)
- LifeLink interfaces with existing free and open learning systems instead of starting from scratch. Original
  lessons only fill gaps.
- Three levels, used honestly: **Link** (opens the provider's own site; no permission normally needed),
  **Carry** (openly licensed content shown or stored inside LifeLink, exactly as its licence allows),
  **Connect** (accounts, progress or enrolment through a standard such as LTI, xAPI, OneRoster or a provider API;
  usually needs an agreement).
- Every item shows its provider, licence, attribution, cost, language and level. Content is never changed
  silently. NonCommercial and NoDerivatives terms are respected and recorded per item.
- Never say or imply "partner", "endorsed" or "official" about an organisation that has not agreed in writing.
  No provider logos without permission.
- Providers are data plus an adapter behind one interface, so one can be added or removed without touching the rest.
- Outreach is drafted for the owner. Agents never contact anyone.
- A finished lesson ends in `Finish`: what it covered in the lesson's own words, "Added to My record", one next lesson. A finished course
  lists its own aims. My record shows finished lessons under "now", so that a half-finished course never reaches the CV.

## 11. SOS is authenticated (owner decision, 26 Dec 2026)
The people who receive an SOS must be able to tell **who** is asking for help and **where** they are.
- Setting up SOS requires the passcode. The member confirms the name, phone number and short facts to send, chooses
  trusted contacts, enters the local emergency number, and grants location while calm.
- Pressing SOS asks the member to confirm it is them: fingerprint, face or device PIN through WebAuthn where the
  device offers it, or the LifeLink passcode. An unlocked private space counts only if it was confirmed in the last minutes.
- The message states name, member ID if any, position with accuracy and the time it was measured, time of sending,
  a short reference, and that identity was confirmed on the device.
- If the person cannot confirm (injured, panicking, a helper is holding the phone), after a failed try or on request the
  alert may still go, marked clearly "Not confirmed: sent from <name>'s phone". Help is never blocked by a passcode.
  The false-alarm cost is lower than the cost of silence. This escape route is the lead's safety choice; it can be
  switched off by the member in SOS settings.
- So that this works while locked, SOS details are kept apart from the vault, encrypted with a non-extractable device key,
  and the settings page says plainly that this is weaker than the passcode.
- Delivery: LifeLink Messages (signed by the member's account, encrypted) when connected and unlocked, and always the
  phone's own text message and call, prefilled, which the member sends. Show only what is known: "Your messaging app
  opened" is not "sent". Record every alert on the device. Offer "I am safe now" and a practice mode marked TEST.
- LifeLink does not contact emergency services. The local emergency number is always one tap away, first on the page.

## 12. Entertainment and games (owner decision, 26 Dec 2026)
- **Create & enjoy** leads with the owner's own music: That Brother Ali (Shareef Ali Rashada), 23 recordings from two
  released albums. Free to listen; use in anything that earns money needs a licence.
- Audio files are not in the source branch. They sit in `media/music/` on the published site, with `tracks.json`.
  They are never downloaded at install; a member may save chosen tracks for offline use and see the space used.
- The front page has one thing to play: the track that was on last ("Carry on listening"), or else the owner's album. Then five ways:
  Listen (`/create/listen`: albums, saved music, radio), Watch, Read, Make, and Play, which leads to the games in Learn.
- No autoplay, no endless queue, no recommendations engine, no play counts sent anywhere.
- **Radio** (27 Dec 2026): a short, hand-picked list (`radio/stations.json`), not an open directory. Only public or
  listener-supported stations that publish a stream address for listeners, over https. Stopping really disconnects.
- **Films** (27 Dec 2026): only films under Creative Commons Attribution, or whose copyright has ended in most of the
  world (`films/films.json`), with their credit and licence shown. They play from the Internet Archive.
- Both name who will see the member's internet address before anything is contacted. A yes can be kept per sender.
- Left out: SomaFM (its streams would not play in LifeLink) and Radio Paradise (terms not confirmed); Chaplin and Keaton
  films (still protected in some countries); music added later to silent films.
- **Games belong in Learn**, as "Brain training": the owner's Decision, Memory and Focus games, rebuilt to work offline.
  Own bests stay on the device. No streaks, no leaderboard and no player ID in LifeLink. No claim that they improve
  intelligence or prevent illness.

## 13. Market and Civic Credits (owner, 26 Dec 2026)
Market is a separate place, always one tap away behind a dividing line. Ads never appear outside it; it never reads
messages, health, learning or music; it sends no alerts; every ad names who paid. It is the showplace for Civic Credits.

The trial follows the owner's plan (Civic Credits technical white paper) wherever a prototype can:
- **Work creates credits.** Only a program confirming finished hours can issue them, once for each piece of work.
- **Businesses back credits; they cannot buy or create them.** A pledge of goods, services or places is what a credit
  can be used for. Money sponsorship and donations are kept apart and never turn into credits.
- **No debt.** Nobody goes below zero. Issued always equals held plus retired, and the open ledger shows it without names.
- **Different from the plan for now:** 10 credits for every hour whoever works it, and no dollar value. The plan pegs one
  credit to one dollar and pays wages; that needs a legal framework first. Health activity never earns credits.
- All places in the trial are made up. Real organisations are named only after they agree.
Before real use, take advice on: tax and GST on exchanges, benefit payments to volunteers, financial services law for
payment facilities, charity fundraising and receipts, volunteer insurance and checks.

## 14. World news (owner, 26 Dec 2026)
- News is a place of its own in the main navigation, not part of Create & enjoy.
- `scripts/collect-news.mjs` collects headline, link, writer and date from sources whose licence allows it
  (`scripts/news-sources.json`). No article text or pictures. Members get the file from LifeLink, not from the newsroom.
- UN News is switched off until the owner has told the UN, as its terms ask. Other newsrooms are links only.
- Newest first, no ranking, no alerts, and the list ends. Headlines are never hand-picked.
- The page about a story says what LifeLink knows (writer, time, list, licence) and that it has not read the story. Up to three other
  headlines follow: those that share a word, which is named, then those from the same region (`related.ts`, on the device).
  Then the member's comment or debate, and last the way out, which stays within reach at the bottom of the screen.
- Debates have one question. Points alternate between sides. An answer starts with what the writer heard the other say.
- Comments are for members of 16 and over and stay on the device until the server can carry them. Before they are shared:
  moderators, a complaints route that acts within seven days, an age check, and advice on defamation and on whether
  public comments would make LifeLink an age-restricted platform in Australia.

## 15. Interface: Circle, Instrument and Simple (owner, 26 Dec 2026)
Approved on the canvas "LifeLink interface directions". Where sections 1 to 12 describe the earlier navigation, this one applies.
- Home is the ring of what the member is linked to (docs/JOURNEY.md), with My record in the middle.
- Seven places in the bar, and no more: Home, People, News, Enjoy, Learn, Health, then Market behind a line. There is no More page.
  With text of 130% or larger the bar keeps Home, People, All and Market; All leads to every place.
- The same on every page: the member's initials (profile and settings), Find anything, SOS in the top corner.
- Each area has one colour. The front page of an area opens under a band of it, with the main action at the top.
- Circle is the light theme and Instrument the dark one: one layout, two looks. Simple is a setting, with six large buttons.
- Module ids and addresses did not change: `messages` is People, `create` is Enjoy, `wellbeing` is Health.
- The circle of six people stands at the top of People, with "Add someone" in the middle. Empty seats are dashed. Made-up people, marked Demo,
  appear only when the member chooses "See an example". A face travels to the page about the person; nothing else moves.
- Health: how the member is comes first and takes one tap. Without a passcode, or while locked, the answer waits in memory only, and the page
  says so; it is written when the private space opens.
- The welcome says in one sentence what LifeLink is for. The two rings join when there is a name. The passcode can be skipped in one tap.
- Home never shows whether a member wrote in their journal.

## 16. Ask LifeLink: an AI may drive the app (owner, 27 Dec 2026)
LifeLink should be driven by asking, not only by menus. It has no server and no budget for AI, so the member brings one.
- There is one place to ask or find: `/find`, behind the search bar on every page. `/ask` leads there. While typing, things are found on
  the device. Enter gives the full answer on the same screen: from the member's AI, or else from LifeLink itself. That must stay useful:
  many members will never connect an AI.
- **People's own words** (`src/core/needs.ts`): everyday phrases ("lost my flat", "he hits me", "im broke") and small misspellings are
  read as needs, on the device, with rules in English only. A sentence about a need leads with numbers to call, then help pages; news is
  left out. When nothing fits, the help topics are shown instead of weak matches. It decides what is shown first, never who may have help.
- With an AI, LifeLink's own numbers to call stand above the answer. Under it: "An AI wrote this. Check it here:" and LifeLink's own rows.
- A question about danger is never shown on other pages. `conversation.forget()` in `@/core` lets a page have everything asked forgotten.
- Ways to connect: OpenRouter (sign-in without a password in LifeLink; free AIs), the browser's own AI (nothing leaves the
  device), a key from an AI company, or a program such as Ollama on the member's own computer. For subscriptions, LifeLink copies
  the question with a map of the app (`public/llms.txt`) for the member to paste into the app they pay for.
- Subscriptions inside LifeLink: Anthropic does not allow it. OpenAI allows it for programs on the member's own computer, and for
  chosen partners on websites. The owner could apply to OpenAI; a small LifeLink server could offer the same tools to
  ChatGPT and Claude as a connector.
- **Tools** (`src/core/tools.ts`): each module offers what an AI may do there. The same list serves the assistant and, as an
  experiment, AIs built into browsers (WebMCP). A tool reads only public things. Anything that contacts others or makes sound asks
  the member first. No tool sends, buys, deletes, or reads messages, contacts, health notes, SOS details or test results.
- Words of danger are recognised on the device before anything is sent, and show the emergency number, SOS and people to talk to.
- What an AI writes is shown as plain text, never as links or code. Rows under it come from LifeLink's own tools. It always says
  that an AI answered. The conversation is forgotten when LifeLink closes. Keys are encrypted with the passcode and never exported.

## 17. Government and help (owner, 27 Dec 2026)
A tab in People: official services, aid, laws and parliament, by country and state.
- Lists come with the app (`src/modules/services/data`), so nobody learns what a member looks up. Sources and the page where each
  entry was seen are in `scripts/places/lists`. A phone number is only listed when it was seen on an official page.
- Place: guessed from the device's clock, chosen by hand, or found from the position **on the device**. Never kept as a position.
- Emergency numbers: one number is shown only where two open sources agree and no other is needed; otherwise all are listed.
- "Near you" asks OpenStreetMap's volunteers' server, after a yes, with a position rounded to about a kilometre.
- Home says only that services are kept, never which: the name of a refuge can put someone at risk.
- LifeLink is not part of any government and says so, once, at the end of a page.
- **Get help** (`/services`) is for someone who needs help today: the six most urgent needs first. On a topic page the first thing is
  whom to call: a line of its own before a general number. Goal: from Home to a real number in two taps, where the list has one.
- **Life events** (`/services/events`): six things that happen, each with steps for now, next and later that lead to places in LifeLink.
  The steps are general and true everywhere. They say "You may be able to get this. Check with them", never that someone will get it.
  Ticks are in memory only until the member keeps the list, which needs a passcode. Home then says "Your list" and nothing else.
- **"I feel unsafe"** (`/services/events/support`): the address and the page title do not say what it is. Nothing can be ticked, kept or
  read aloud. "Leave this page" replaces it in the history with World news and forgets what was asked under Ask or find. The page
  says that the browser's history is not cleared. It must be reviewed by a domestic violence worker before a public launch.

## 18. The premise, and its parts (owner, 27 Dec 2026)
Everyone in a country is represented, and reaches its knowledge and resources through LifeLink. Four parts carry this, side by side on Home:
Local works, My record, Government and help, Community. Assumption to confirm: "citizen" means everyone who lives in a place; only voting
would need legal citizenship. Safeguards:
- Being verified never decides who gets help, SOS or learning.
- A record belongs to the member. It is never a score, and no government, employer or organiser can look into it.
- Local works do not replace paid jobs. Terms (paid, voluntary, expenses) and who carries the insurance are shown, or "Not stated".

## 19. Local works (owner, 27 Dec 2026)
- Works, answers and confirmations are **signed links** (`src/modules/works/signed.ts`): ECDSA P-256 with a key that cannot leave the device.
  They travel by any messenger or as a code to scan, because there is no shared server yet. A changed link is refused.
- `public/works/board.json` is the public board: the same signed works, added by hand by whoever runs LifeLink. Empty for now.
- One page follows a work, the same for both sides. Helper: Chosen, Told them, Done, Confirmed. Organiser: Posted, Someone is helping, Done, Confirmed.
  Each state has one filled button (`helperStage` and `organiserStage` in `store.ts`). Rare acts are under "More".
- LifeLink notes only what the member pressed: Send, Copy, or showing the code. It says so, and that it cannot see whether anything arrived.
- "I did it" signs the answer again with `did`, so the organiser confirms in one step. `result` in a confirmation says what the work did.
  Both are optional: older versions open these links, and links of 27 Dec 2026 still open (tested).
- Hours go into the record without a question only when the member said they would help with that work on this device and its organiser signed.
  Any other confirmation is asked about first.
- Posting needs what, where and how to reach the organiser; the day may be left out. The form shows what people will also read, such as
  "Voluntary" and "insurance not stated". Drafts save themselves (`useDraft` in `@/ui`).
- Members say "I will help"; nobody is allocated by someone else. Only the organiser's device can confirm hours.
- A signature proves which device signed, **not who the person is**. One person with two devices can confirm themselves. Community vouching
  and official identity are the answer, and come after the shared server. Until then no Civic Credits are paid for these hours.
- The key belongs to one device: a new device cannot confirm what the old one posted.
- The link itself carries what the person typed, so contact details go only to those who get the link.

## 20. My record (owner, 27 Dec 2026)
- Four areas: health, learning, safety, work and community. Each has five questions, goals with steps, one next step, and what was done.
- Encrypted with the passcode. Not on Home, not visible to the AI, not in Find.
- The passcode is asked for where it is needed, with what waits behind it ("Your 3 hours are safe"), and the page then goes on.
- The front page has the CV first, then one card for each area with one action, in words. A look is one question at a time, saved after each answer.
- My record > Health is the longer view; Health in the bar is for today.
- The private space can also open with the device's own unlock (WebAuthn PRF, `src/core/vault.ts`): off by default, turned on with the passcode
  in Settings. The same secret is wrapped a second time by a key that only the device can compute. The passcode always keeps working.
  Whoever can unlock the device, also with its PIN, can then open the private space, and the page says so.
- Other modules add facts with `record` (MODULE_GUIDE). "2 of 3 in place" counts the member's own answers and is compared only with their own past.
- The CV takes what the member wrote and what others confirmed. Health, safety and levels cannot go into it (tested). Print, PDF, or JSON Resume.

## 21. Where I stand, and what I am due (owner, 27 Dec 2026)
Aid is directed at a person with a name, not at a problem. Part of My record (`src/modules/record/stand`), private on the device.
- **Who is a member.** Citizens first: they are documented and the state's duty to them is clear. Then refugees whose protection has been granted. Rights are claimed by people who are represented. Someone not yet settled sees what is open to everyone, and that settling their place comes first. Permanent residents are listed too, because Australian law gives them claims, with a note on waiting periods.
- **Standing** never changes with how life goes. **Situation** does; the member sets it, and it decides only what comes first (`focusOf`: tonight, hold, build, steady). Never a grade, never set by LifeLink.
- **What I am due** (`dues.json`): for each, what it is, who is responsible, the last day to ask, what to have ready, what to say, and whether it was asked for, came or was refused, with the review day. Food and a bed for today come first, then the nearest last day.
- Words: "you may be able to get this". Only the office can say yes. A day that is LifeLink's own suggestion says so.
- The safety question leads to help and is never saved. The page to show leaves health out until it is ticked. Home says only "Your next step", and only while unlocked.
- Four rules: rights belong to the person, not the device; missing papers are the first thing to put right; nobody can switch off someone's standing; the member holds the record.
- Only Australia and Queensland have a list. `checked` is the day it was compared with the official pages: do so again at least every three months, since amounts change on 1 January, 20 March, 1 July and 20 September.
- Needs a government partner: confirmed status, answers and payments inside LifeLink, and counting unmet needs without names.

## 22. Help first (owner's notes, 28 Dec 2026)
"Help first, prove citizenship with assistance, allocate only to verified citizens, make every decision trackable."
- **Before a name.** `I need help now` on the welcome opens Get help and SOS with no profile (`App.tsx`, `outside`). What is private is not offered there.
- **Four steps** (`stand/Levels.tsx`): look around, get help now, show who I am, confirmed citizen. The first two are open to everyone, always. The fourth is never shown as reached: only a government that takes part can confirm a citizen.
- **Any request can be tracked** (`own-` keys in the `dues` store): what, whom, since when, the office's own case number, who said what, when they will answer. LifeLink gives out no number of its own, because no office would know it.
- **Someone is helping me** (`record/helper`): who, from where, what with. A note, not a key: helpers get no access. Finishing locks the private space. This one list is not encrypted, so that it works before there is a passcode; the page says so.
- **Left for partners or later:** centres, appointments and queue tickets; one case across app, phone and paper; verified messages from offices; recovery of a lost device; guardians; published response times; a second language, translated by people; offline downloads with their size, in the media stage.

## 23. The plan, open to everyone (owner, 28 Dec 2026)
"A portal for those trying to understand the overarching goal and mechanisms, so they can also see what is not built and what is needed."
- `src/modules/plan`, at `/plan`: open before a name, from the welcome, Home and Find. The documents stay on peopleoftheworld.net (`documents.json`).
- `progress.ts` is the one list of what works, what can only be tried and what is not built. **Change it in the same commit as the thing itself.** What runs on made-up places is never called working.
- LifeLink stands on its own evidence: the first page says that nobody has to agree with the plan to use LifeLink or to be a partner.
- Open questions are named by us first. Where this version is stricter than the plan (no fingerprints or faces, no shared record, health never earns, help never depends on work) the page says so.
- No organisation is named as a place or partner before it has agreed.

## 24. Countries side by side (owner, 28 Dec 2026)
- `/services/in/<country>` is one page for a country, without a name, that can be sent to anyone: help, what people may be due, laws, and what is missing. Nothing is remembered until a button is pressed.
- Lists of what people may be due are written in `scripts/dues/<ISO>.json` and copied with `node scripts/dues/build.mjs` into My record and Get help. A new country needs only a file there, its line in `dues.ts`, and its texts `record.due.region.<ISO>` and `.resident.<ISO>`.
- **United States** (24 entries, checked 28 Dec 2026): national programs only. State programs, amounts and names are not in it. Since 2025 and 2026 most refugees cannot get SNAP or Medicaid without a green card, so their list differs. Work rules for SNAP and Medicaid are named. Not reviewed by a legal aid lawyer or a benefits worker.
- Check again at least every three months. In the US rules changed in January, July and October.

## 25. Civic Credits, in practice (owner, 29 Dec 2026)
"Identify the working groups, simulate the members, create the foundational prototype documents, and slot a prototype module into LifeLink."
- `docs/civic-credits/` holds the copied source documents, the contradictions found in them, and 69 draft papers by ten simulated groups. Its README explains the rest. Every member is invented and every page says so.
- `src/modules/credits`, at `/credits`, open before a name. It reads the groups' own data through `scripts/credits/build.mjs`: change a number in a paper's data and the practice town changes.
- `engine/` is pure rules. `decide` never changes anything and gives a reason from `RULES` for every no; `apply` works out all balances from entries. `faults` must be empty after every entry (tested with 20,000 random attempts). `chain.ts` seals entries with fingerprints and signatures.
- The rules that matter most: the money is set aside before work starts; hours that were worked are never cut, a person looks instead; pay over the wallet limit goes on as cash; two confirmations and two keys; nobody goes below zero; a credit ends when it is swapped or pays a public bill.
- **Always shown as practice.** `DemoTag` on every page. The front page says that wages in credits are not lawful today and that nothing has been trialled.
- **Not the same as Local works credits** in `works` and `market` (one hour is the same for everyone, no money value). Those stay as they are.
- Rates are not checked by a pay expert. Nobody may be booked at them for real. Check pay sources again each 1 July.
- **Who may join** (owner, 29 Dec 2026): citizens of a country that has adopted Civic Credits, people lawfully moving between two such countries, and refugees whose protection has been granted. Help never depends on it. **Care for a relative** earns when an authorised assessor says that it is needed and the carer is qualified.
- **The common pool** (`/credits/pool`, `engine/pool.ts`, papers T7 to T9): pays in credits only and starts full with one year. Three sources, never mixed (paper T9): hours in hospitals and schools, owed to the staff; the measured benefit of those places over time, for the town; income from what everyone owns, split 60/20/20. Broad figures come from `docs/civic-credits/data/funding.json`, made by `data/tools/funding.py` from public budgets. The page always says that this income already pays for hospitals and schools.

## 26. Certificates and fit for work (owner, 29 Dec 2026)
- `src/modules/skills` (tab in Learn): six tests on the device, 26 official certificates with the way to each, the member's own list. Data: `docs/civic-credits/data/{qualifications,skill-tests}.json`, copied by `scripts/credits/build.mjs`, which stops if a job asks for something that is not on the list.
- `src/core/ready.ts` joins certificates (`skills`) and the weekly answer (`skills/fit`, opened from Health) for whoever books work. It holds no reason, mark, card number or failed test.
- Civic Credits: the jobs page opens with work the member may do; "All jobs" says what is missing. `book` refuses with `not_certified`. Neither door touches a shift that has begun. Help never depends on either.
- "Fit" means fit for this task this week (author-12, confirmed 29 Dec 2026).

## 27. Changes to discuss with government (owner, 29 Dec 2026)
- One running list of every place where the plan and the law meet: `docs/civic-credits/data/tools/changes.py` writes `register/changes.json` and paper L7. Shown at `/credits/changes`.
- Each entry: aim, law today, gap, at least two ways across, best practice, what can be done now, office, question to ask, source. Kinds from easiest to hardest: letter, agreement, policy, rule, act. Always try the easiest first.
- Stages: found, advised, checked (by a real lawyer), discussed, settled. Never skip "checked". Offices are named, never people, because ministers change.
- **Every new paper or feature asks: does this meet a law? If so, add an entry.** Australia only so far.

## 28. Media: one door to the open libraries (owner, 30 Dec 2026)
- `media` is the front of Enjoy ("Everything"); the older `create` is its second tab ("Yours"). One search asks six open libraries at once, straight from the browser: Internet Archive (with LibriVox), the Apple Podcasts directory, Radio Browser, Open Library, Openverse and NASA. No key, no account, no server of ours.
- Asked once before the first contact, with every name. Nothing is contacted before that. Playing goes to whoever keeps the thing.
- **Rights.** Anyone can upload to the Archive, so only kept collections are searched. Films and albums need an open licence that also allows commercial use. No Apple artwork, no station logos. "Public domain" follows United States law, and the page says so. Live concerts are free trading only: they never count towards pay.
- This widens section 12 on purpose: radio search is an open directory, while the shelves hold public stations only. LifeLink adds no ads, but stations and podcast makers may have their own, and the pages say so. A station whose owner has not agreed yet (today the ABC, `elsewhere.json`) is listed, says why, and opens in the owner's own service.
- Nothing starts by itself and nothing is put on next. Episodes play one at a time; chapters and tracks of one work follow each other.
- **Makers are paid in the background** (paper M1, author-14): the member sees no price. `used` counts seconds by maker on the device only.
- Before real use: written yes from the Internet Archive, Apple, Openverse and the broadcasters; a person looks at every shelf; no children's mode until each item is approved by hand. Sources and terms: docs/media/MEDIA_SOURCES.md.

## 29. Moments: social without the selling (owner, 30 Dec 2026)
- A tab in People. Small news, asks, offers and things found, for people the member chooses. No ads, no selling, no strangers, no counts, no suggestions, no feed that goes on. Design and evidence: docs/social/SOCIAL_DESIGN.md.
- **A Moment travels inside a link**, after the "#", so it never reaches a server of ours. With a photo it is a file. LifeLink never says "sent". A link opens for anyone, also without a profile.
- **Follow openly**: public posts from Bluesky and Mastodon voices the member picked. One page a day, 30 posts at most, in order of time, no refresh. For people who say they are 16 or over. Contacted only after a yes, by name.
- **Australian minimum age rules:** an endless feed (also one that grows on refresh), a recommender, public counts or posts that disappear would each bring LifeLink closer to being an age-restricted platform. Do not add any of them. A lawyer must look at the whole app before a public launch.
- We must not claim that Moments improves mental health.

