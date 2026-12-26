# Messaging server: reference
The guide is [DEPLOY.md](DEPLOY.md). This page is for whoever wants to know how it works, or has to repair it.

## What runs
| Program | Task | Reachable from outside |
|---|---|---|
| Caddy | https, certificate from Let's Encrypt, passes on `/_matrix/client` and `/_matrix/media` only | 80, 443 |
| Synapse | The messaging server. Invitation only, no federation with other servers | No (8008 on the machine itself) |
| Postgres | Its database, in a network without a way out | No |
| coturn | Call relay, with passwords that last an hour | 3478, UDP 49160-49260 |

Versions are in `versions.env`, the containers in `deploy/compose.yaml`. Each container has only the rights it needs.
Synapse and coturn do not run as root; Caddy and the start of Postgres do, inside their containers. The LifeLink scripts for
accounts and configuration run as the user `lifelink`, who can do nothing else.

| Place | What |
|---|---|
| `/opt/lifelink/app` | This source, at one exact version |
| `/etc/lifelink/server.conf`, `backup.key` | The name of the server; the key of the backups |
| `/var/lib/lifelink/chat/data` | Configuration and **all secrets**. Written again by every update: change `setup.mjs`, not these files |
| `/var/lib/lifelink/backups` | Encrypted backups: 14, none older than 30 days |
| Docker volumes `lifelink-chat_*` | Database, uploaded files, certificates |

## How it sets itself up
`cloud-init.yaml` fetches the commit it names and runs `install.sh`: packages (Docker from Ubuntu's own signed archive),
daily security updates, logs for 7 days, SSH, firewall, secrets, timers. Then `lifelink-install.service` downloads the
programs, waits for DNS and starts everything. No certificate is requested before the name leads to the machine twice in a
row. After that Caddy tries again more and more slowly, first with Let's Encrypt's test service, so leave it alone.

- **SSH.** Login with a password is switched off only if a key was found that really opens an administrator's account.
  Otherwise it stays on and the firewall slows guessing down. Key added later: `sudo lifelink install`.
- **Address translation (NAT).** The server asks itself a question through its public address. If the network does not allow that,
  `lifelink status` says so, and after checking the address by hand you type `sudo lifelink trust-dns`.
- **Firewall.** `ufw`. Ports that Docker publishes (80, 443) pass it by, so do not start other containers with open ports here.
- **IPv6.** An AAAA record is only accepted if it leads to this machine. Calls over IPv6 have not been tried.

**An existing empty Ubuntu 24.04 server**, instead of cloud-init:
```
sudo apt install git
sudo git clone https://github.com/thatbrotherali/lifelink-app /opt/lifelink/app
sudo bash /opt/lifelink/app/server/install.sh chat.peopleoftheworld.net
```
It can be run again at any time and does only what is missing.

## Commands
`lifelink help` lists them. If you are not root, it asks for `sudo` by itself. From another computer,
`node server/relay-check.mjs --outside --host chat.peopleoftheworld.net` shows whether the call relay answers there.

## Backup, restore, move
`lifelink backups` lists them, `lifelink restore <file>` puts one back, after making one of the present state. A backup holds the
database, the uploaded files and all secrets, encrypted with the key from `lifelink backup-key`. Without that key a copy is worthless.
Practise a restore once before you invite anyone.

**To a new server:** set it up with the same name (guide, steps 1 to 4), copy the file there
(`scp <file> root@<address>:/root/`), then `lifelink restore /root/<file>`. It asks for the old key. The new server has a
new backup key: save that one too.

## Updates
`lifelink update` compares `LIFELINK_SERVER` in `versions.env` with that on the main branch. If that one is higher, it downloads
the programs, makes a backup, starts the new version and checks it. If the check fails it goes back, database included. There
is no signature check: **whoever can write to main becomes root on the server.** Protect that GitHub account and branch.

For whoever publishes a version:
1. Change what is needed in `server/` and add 1 to `LIFELINK_SERVER`. Watch github.com/element-hq/synapse/releases for security releases.
2. `npm run test:server-scripts`, then push to main.
3. For new servers: `node server/make-cloud-init.mjs --commit <that commit>`, and commit `cloud-init.yaml`. The commit it names
   must stay on GitHub, so do not squash it away.

A new main version of Postgres (17 to 18) needs an export and import. `lifelink update` refuses it, and it has not been prepared.

## Limits and retention
- Files: 25 MB each; 500 MB a day and 3 GB a month for each member. They stay until the account is closed.
- Deleted messages stay in the database, encrypted, for a day; network addresses for 7 days; both in backups for up to 30.
- Closing an account deletes the files it sent, for everybody. Messages that others received stay on their devices.
- The relay logs warnings only, not who called whom. It cannot be used to reach private networks.

## What has been tested
- `npm run test:server-scripts`: the logic of the scripts, with pretend programs, including failures and second runs.
- By hand on 26 December 2026: the whole route on a pretend rented server, a container with Ubuntu 24.04, real cloud-init, systemd,
  Docker and ufw, a pretend DNS and a pretend Let's Encrypt. Docker Hub was not reachable, so its images were imitated: the same Synapse
  and coturn versions, but an older Caddy (2.6) and Postgres (16).
- **Never tried:** a rented server, the real images, the real Let's Encrypt, a hosting company's firewall, a real call through
  the relay from mobile data, IPv6, a server with an ARM processor, weeks of use.

To offer the address in the app, build it with `VITE_LIFELINK_SERVER=chat.peopleoftheworld.net npm run build`.
