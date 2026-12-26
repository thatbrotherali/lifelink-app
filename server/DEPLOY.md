# Running the messaging server for real
For a small group of testers at **chat.peopleoftheworld.net**. Allow an afternoon. Everything below runs on one rented
Linux server. These files have been checked as far as possible, but **not yet run on a real server**: do a trial with
made-up accounts before inviting anybody.

## What you need
- A server with a public IPv4 address, Ubuntu 24.04 or Debian 13, 2 CPU cores, 4 GB memory, 40 GB disk. Choose a
  country whose privacy law you are content with.
- Access to the DNS settings of peopleoftheworld.net.
- Someone who will install updates every month and answer when it breaks. An abandoned server is a danger to members.

**Decide the name first.** Member IDs end in it (`@amina:chat.peopleoftheworld.net`) and it can never be changed.

## Set up
1. In DNS, add an `A` record: `chat` to the server's IPv4 address. Add no `AAAA` record unless you also set up and test
   IPv6 for the call relay. Wait until `ping chat.peopleoftheworld.net` shows the address.
2. On the server, install Docker Engine with the Compose plugin (docs.docker.com/engine/install), Node.js 20 or later, and git.
3. Open the firewall, both in the rental company's control panel and on the server itself:

   | Port | For |
   |---|---|
   | 22 TCP | You, with an SSH key. Turn off password login |
   | 80 and 443 TCP, 443 UDP | The app |
   | 3478 TCP and UDP | Call relay |
   | 49160 to 49260 UDP | Sound and picture of relayed calls |

4. Get the LifeLink source and write the configuration:
   ```
   git clone <address of the LifeLink repository> lifelink && cd lifelink
   node server/setup.mjs --deploy chat.peopleoftheworld.net
   ```
5. Start it. Caddy fetches the https certificate by itself:
   ```
   cd server/deploy
   docker compose --env-file ../data/.env up -d
   ```
   If the server is behind NAT (its own address is a private one), add `external-ip=<public address>` to
   `server/data/turnserver.conf` and run `docker compose --env-file ../data/.env restart coturn`.
6. Check from another computer:
   - `https://chat.peopleoftheworld.net/_matrix/client/versions` shows a list of versions.
   - `https://chat.peopleoftheworld.net/_synapse/admin/v1/register` shows nothing (404).
   - Two made-up accounts, one phone on mobile data and one on Wi-Fi, can call each other **with "Hide my network
     address in calls" switched on**. That proves that the relay works.

## Invite people
In the `lifelink` folder on the server: `node server/admin.mjs invite`. One invitation makes one account and lasts a week.
Send it privately, together with the server address. The other commands are listed at the top of `server/admin.mjs`,
among them `reset-password` and `close-account`. There is no "forgotten password" email: you do it with that command,
so agree on how you make sure who is asking.

To offer the address in the app, build it with `VITE_LIFELINK_SERVER=chat.peopleoftheworld.net npm run build`.

## Backups
Every night, and copied to another place, encrypted:
```
cd ~/lifelink/server/deploy
docker compose --env-file ../data/.env exec -T postgres pg_dump -U synapse -Fc synapse > synapse.dump
docker run --rm -v lifelink-chat_synapse:/data:ro -v "$PWD":/out alpine tar czf /out/files.tgz -C /data media
tar czf config.tgz -C .. data
```
`config.tgz` holds every secret. Without `signing.key` and the rest of it a restored server does not work. Keep backups
no longer than 30 days, since deleted accounts live on in them, and practise restoring once before you invite anyone.

## Updates
Once a month, and at once when Synapse announces a security release (github.com/element-hq/synapse/releases): make a
backup, read the notes, change the version of **both** `matrixdotorg/synapse` lines in `compose.yaml`, then
```
docker compose --env-file ../data/.env pull
docker compose --env-file ../data/.env up -d
sudo apt update && sudo apt upgrade
```
Never move `postgres` to a new main version (17 to 18) this way; that needs an export and import.

## What the operator can and cannot see
| Can see | Cannot see |
|---|---|
| Member IDs, display names and password hashes | Passwords as typed, and passcodes |
| Who talks to whom, when, how often, and how big each message is | What messages say |
| Names and purposes of groups, who is in them, which message answers which | Photos and files, or their names |
| That a call took place, when, and roughly how long | What was said or shown |
| Network addresses of members, for 7 days in the database | Recovery keys |
| Which messages were read, if the member shares that | |

An operator, or someone who breaks in, could also **add a false device or false keys to an account** and so try to be
included in later messages. Comparing emoji (Details in a conversation) is what protects against that. The app itself is
delivered from app.peopleoftheworld.net: whoever controls that address could deliver a changed app. Guard both logins
with two-step verification.

Deleted messages stay in the database in encrypted form for a day, and uploaded files, also encrypted, until you remove
them. Closing an account does not remove copies that other members have.

## Your duties
As operator you hold personal data (the left column above). Before inviting people outside your own circle, write down who
runs the server, where it is, what it keeps and for how long, how members can complain about abuse, and how you answer
requests from authorities. Get legal advice for your country.
