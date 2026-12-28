# LifeLink, generation 1 prototype

One app for phones, tablets and computers: messages, learning, wellbeing, entertainment and community, with no
ads or selling outside one separate section, Market. This stage has the shell, Home, Me, settings, the encrypted private space, export and
delete. The other areas open an honest "being built" page. Everything is stored on the device, except messages, which need a messaging server (see `server/`).

## Run it on Windows
1. Install [Node.js](https://nodejs.org) version 22 or later (the LTS installer, default options).
2. Open PowerShell in this folder: in File Explorer, Shift + right-click, "Open PowerShell window here".
   If PowerShell refuses to run `npm`, type `npm.cmd` instead, or use Command Prompt.
3. Run:

```
npm install
npm run dev
```

4. Open http://localhost:5173. Stop it with Ctrl + C.

The same commands work on macOS and Linux.

### The finished build
```
npm run build
npm run preview
```
Then open http://localhost:4173. Offline use and installing only work in this build, not with `npm run dev`.
The result is the `dist` folder. It has relative paths, so it can go in any folder of any static web host.
Opening `dist/index.html` by double-clicking does not work: it needs a web server.

## On a phone or tablet
**Phones need an https address.** Browsers only allow installing, offline use and encryption (the passcode)
over https, or on the computer's own `localhost`. Upload the contents of `dist` to a static host that provides
https, then open that address on the phone.

For a quick look at the layout only, run `npm run preview -- --host` and open the "Network" address on a phone
in the same Wi-Fi. LifeLink will say that the private space is unavailable there. That is expected.

| Device | How to install |
|---|---|
| Android | Chrome or Edge: menu, then "Install app" or "Add to home screen" |
| iPhone, iPad | Safari: Share, then "Add to Home Screen" |
| Windows, Linux, ChromeOS | Chrome or Edge: the install icon in the address bar, or the menu |
| macOS | Safari: File, then "Add to Dock". Or Chrome or Edge as above |

Data belongs to one browser on one device at one address. On iPhone and iPad the installed app may keep its data
apart from Safari, so install first and set up afterwards. Changing the address means starting again.

## Checks
| Command | What it does |
|---|---|
| `npm run typecheck` | Checks types |
| `npm test` | Unit tests: storage, encryption, export, delete, module rules |
| `npm run test:e2e` | Browser tests against the production build. Run `npm run build` first |
| `npm run test:server` | Messaging tests against a temporary server, see `server/README.md` |
| `npm run icons` | Redraws the app icons after changing the mark |

Browser tests need Chromium once: `npx playwright install chromium`. To use a Chromium that is already on the
machine, set `LIFELINK_CHROMIUM` to its full path. `E2E_PORT` changes the port.

## The owner's recordings
The music files are not in this source. To hear them while developing, set `LIFELINK_MEDIA` to the folder that holds
the `.mp3` files and `tracks.json` before `npm run dev` or `npm run preview`. When publishing, put that same folder at
`media/music/` beside `index.html`, **after** the build. Without it LifeLink says that music is not available there.
Browser tests make their own short tones and never use the recordings.

## Where things are
    src/app/        shell, navigation, welcome, Home, module registry
    src/ui/         design tokens and shared components
    src/core/       storage, vault, session, text, export, delete
    src/platform/   device features behind replaceable interfaces
    src/modules/    one folder per area
    server/         development messaging server, and how to run a real one
    docs/           SPEC.md, DESIGN_BRIEF.md, MODULE_GUIDE.md

New to the code? Start with `docs/MODULE_GUIDE.md`.

## Licence
The code is free software under the GNU AGPL, version 3 (`LICENSE`). `NOTICE.md` says what is not covered, such as the
owner's music. To help, see `CONTRIBUTING.md`.
