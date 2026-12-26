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
1. No ads, purchases, autoplay-next, streaks, infinite feeds, engagement nudges or third-party trackers.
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
| safety | SOS | 2a | Trusted contacts; member-confirmed message with location |
| create | Create & enjoy | 2a | Music, video, reading, games, creator pages |
| community | Community | 2a | Events, volunteering, proposals, non-binding polls |
Until its stage, a module shows an honest "being built" page saying what will be there.

## 8. Deliberate differences from the planning documents
- Advertising and paid tiers are left out: they conflict with the ad-free, purchase-free goal.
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
