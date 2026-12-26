# Your own messaging server, step by step
For 5 to 20 invited testers at **chat.peopleoftheworld.net**. You do about half an hour of work, and the server sets
itself up in between. The details behind every step are in [REFERENCE.md](REFERENCE.md).

**It has been tried on a pretend server only, never on a rented one.** Go through all six steps with two test accounts
before you invite anybody. The address is final: member IDs end in it (`@amina:chat.peopleoftheworld.net`).

## Set up
1. **Rent a server.** Choose **Ubuntu 24.04**, 2 CPU cores, 4 GB memory, 40 GB disk or more, a public IPv4 address, in a
   country whose privacy law suits you. Before you press Create, find the box called "user data" or "cloud-init" (at
   BinaryLane, for example, tick "Enable Cloud-init User Data") and **paste the whole of
   [cloud-init.yaml](cloud-init.yaml)**, unchanged. It holds no secrets. Add an SSH public key if you have one. If not,
   keep the root password that the company gives you. Both work.
2. **Point the name at it.** Copy the server's IPv4 address. In Wix open Domains, your domain, Manage DNS Records, and under
   **A (Host)** add host name `chat` with that address as the value. Add no AAAA record.
3. **Open the company's own firewall**, if its control panel has one: TCP 22, 80, 443, 3478 and UDP 443, 3478, 49160-49260.
4. **Wait about 15 minutes, then log in.** Open PowerShell on Windows and type `ssh root@chat.peopleoftheworld.net` (or
   `root@` and the IPv4 address while the name does not work yet). Say `yes` to the first question. Then type the
   password, which stays invisible, unless you use a key. If you cannot get in, use the console in the company's control panel. Now type:
   ```
   lifelink status      how far it is. Repeat until it says "It is running"
   lifelink test        checks everything that can be checked from there
   ```
5. **Save the backup key.** Type `lifelink backup-key` and put what it shows in your password manager.
6. **Try it with two test accounts.** Type `lifelink invite` twice. Use each invitation on a different phone: Messages,
   "Connect to a server". Send messages both ways. Then call, one phone on mobile data and one on Wi-Fi, with
   **"Hide my network address in calls"** switched on. Only this proves that calls get through. After that, invite people the same way.

## If it fails
| What you see | What to do |
|---|---|
| "waiting for the DNS record" | It says what is wrong with the record. It goes on by itself; a new record can take an hour or more |
| "no https certificate yet" | Ports 80 and 443 are closed in step 3. Open them and wait. Do not restart things: too many tries can lock the name out for a week |
| Calls do not connect | Ports 3478 and 49160-49260 in step 3 |
| `lifelink` is not found | The text was not pasted. Delete the server and start again at step 1 |
| Anything else | `lifelink logs`, or `journalctl -u lifelink-bootstrap -u lifelink-install`. If nothing helps before anyone uses it, delete the server and start again |

## Your duties
- **Every week:** copy the newest backup to your computer. They are made every night and encrypted, but lie on the same
  server, so they are lost with it. `lifelink backup` prints the command to type in PowerShell. Delete copies older than 30 days.
- **Every month:** log in, read the greeting, then `lifelink update` and `lifelink test`. Ubuntu's security updates install
  themselves, with a restart at half past four at night when needed. The server cannot tell you when it is down; you notice, or a tester does.
- **Guard three logins with two-step verification:** the hosting company, Wix and **GitHub**. `lifelink update` installs
  whatever is on the main branch of thatbrotherali/lifelink-app, with full power over the server.
- Forgotten password: `lifelink reset-password ben`, once you are sure who asks. Leaving: `lifelink close-account ben`.
- Before inviting people outside your circle, write down who runs the server, where, what it keeps and how to complain. Get
  legal advice for your country.

## Switch it off, or delete everything
`lifelink stop` switches it off and keeps everything; `lifelink start` brings it back. To end it for good, tell the
members, delete the server **and its snapshots or backups** in the company's control panel, the `chat` record in Wix, and the backup
copies and key on your computer. That cannot be undone. What members have on their own devices stays there.

## What you, as operator, can see
| You can see | You cannot see |
|---|---|
| Member IDs, display names, who talks to whom, when, how much | What messages say |
| Names, purposes and members of groups | Photos and files, or their names |
| That a call began or ended, and when | What was said or shown |
| Network addresses, for about 7 days (in backups up to 30) | Passwords, passcodes, recovery keys |

You, or someone who breaks in, could still add a false device to an account and be included in later messages. Members
protect themselves by comparing emoji (Details in a conversation).
