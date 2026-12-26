# LifeLink messaging server
A Synapse (Matrix) server with an address of its own. People join by invitation only, and it talks to no other
server. For real members see [DEPLOY.md](DEPLOY.md). This page is about trying it on your own computer.

## Windows, macOS or Linux with Docker Desktop
Run these in the LifeLink folder. Docker Desktop must be running.

```
node server/setup.mjs
docker compose -f server/compose.yaml up -d
node server/admin.mjs test-accounts amina ben
```

The last command prints two made-up accounts with passwords. Then start LifeLink on the same computer
(`npm run dev`, or `npm run build` and `npm run preview`), open Messages, choose "Connect to a server" and enter
`localhost:8008`. To be two people at once, use two browsers, or a normal and a private window.

| To | Command |
|---|---|
| Make an invitation, to try creating an account | `node server/admin.mjs invite` |
| Stop, and keep everything | `docker compose -f server/compose.yaml down` |
| See what the server reports | `docker compose -f server/compose.yaml logs synapse` |
| Start again from nothing | `docker compose -f server/compose.yaml down -v`, then delete the folder `server/data` |

**Phones cannot use this server.** The phone app comes from an https address, and browsers do not let such a page
talk to an unprotected computer in your home. Phones need the real server in DEPLOY.md.

## Without Docker (Linux, macOS, WSL)
```
python3 -m venv synapse && synapse/bin/pip install matrix-synapse==1.167.1
node server/setup.mjs --pip
synapse/bin/python -m synapse.app.homeserver -c server/data/homeserver.yaml
```

## Automatic tests
```
npm run build
LIFELINK_SYNAPSE=$PWD/synapse/bin/python npm run test:server
```
They make their own temporary server on port 8008 and delete it afterwards, so stop yours first.

`npm run test:server-scripts` tests the scripts of the real server, with pretend programs (Linux or WSL, no root).

## Secrets
`setup.mjs` makes new secrets each time and writes them to `server/data`, which git ignores. Never commit, send or
publish that folder. Whoever has it can make accounts, including an administrator's.
