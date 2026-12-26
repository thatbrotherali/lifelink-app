#!/bin/bash
# Tests the logic of server/install.sh and server/lifelink.sh without a server: every program that would touch the
# machine is replaced by fake.sh, and every path lies in a temporary folder. Needs Linux with bash, git, node and
# python3, no root:   npm run test:server-scripts
# They do not prove that Docker, the firewall or the certificate work. server/REFERENCE.md says what does.
set -uo pipefail
here=$(dirname "$(readlink -f "$0")")
source=$(readlink -f "$here/../../..")
REAL_NODE=$(command -v node)
export REAL_NODE
base=$(mktemp -d)
trap 'rm -rf "${base:?}"' EXIT
passed=0 failed=0
expect() { # expect <what> command...
  local what=$1
  shift
  if "$@"; then passed=$((passed + 1)); else
    failed=$((failed + 1))
    printf 'FAIL  %s: %s\n' "$TEST" "$what"
    tail -n 6 "$FAKE/out" 2>/dev/null | sed 's/^/        /'
  fi
}
says() { grep -qF -- "$1" "$FAKE/out"; }
called() { grep -qE -- "$1" "$FAKE/calls"; }
not() { ! "$@"; }
file_is() { [ "$(cat "$1")" = "$2" ]; }
run() { "$@" >"$FAKE/out" 2>&1; }
install() { run timeout 60 "$APP/server/install.sh" "$@"; }
lifelink() { run timeout 60 "$APP/server/lifelink.sh" "$@"; }
git_() { git -c push.negotiate=false -c user.name=t -c user.email=t@example.org -c commit.gpgsign=false "$@"; }

machine() { # machine <name of the test>: an empty server with the source in place and the DNS record right
  TEST=$1
  export FAKE=$base/$RANDOM$RANDOM/fake
  export LIFELINK_ROOT=$FAKE/root LIFELINK_TEST_PATH=$FAKE/bin LIFELINK_TEST_PAUSE=0
  APP=$LIFELINK_ROOT/opt/lifelink/app HOME_DIR=$LIFELINK_ROOT/var/lib/lifelink
  STATE=$HOME_DIR/state DATA=$HOME_DIR/chat/data BACKUPS=$HOME_DIR/backups
  mkdir -p "$FAKE/bin" "$FAKE/volume/media" "$APP" "$LIFELINK_ROOT"/{etc/lifelink,root/.ssh}
  chmod 755 "$LIFELINK_ROOT/root"
  for p in id sleep dig ip df ss sshd ssh-keygen getent useradd ufw install runuser node python3 openssl age age-keygen curl docker apt-get systemctl chgrp chown; do ln -s "$here/fake.sh" "$FAKE/bin/$p"; done
  printf 'ID=ubuntu\nVERSION_ID="24.04"\n' >"$LIFELINK_ROOT/etc/os-release"
  printf 'pubkeyauthentication yes\npermitrootlogin yes\nport 22\nauthorizedkeysfile .ssh/authorized_keys .ssh/authorized_keys2\n' >"$FAKE/sshd"
  echo 45.10.0.10 | tee "$FAKE/own" >"$FAKE/A"
  echo old >"$FAKE/db"
  echo photo >"$FAKE/volume/media/photo"
  : >"$FAKE/calls"
  cp -R "$source/server" "$APP/"
  rm -rf "$APP/server/data"
  git init -q "$APP" 2>/dev/null
  git -C "$APP" add -A
  git_ -C "$APP" commit -qm 1
  git init -q --bare "$FAKE/origin.git" 2>/dev/null
  git -C "$APP" remote add origin "file://$FAKE/origin.git"
  git_ -C "$APP" push -q origin HEAD:refs/heads/main
}
ready() { machine "$1" && install chat.example.org && install --finish; }
release() { # release <sed command>: publishes the next version
  rm -rf "$FAKE/work"
  git clone -q -b main "file://$FAKE/origin.git" "$FAKE/work"
  sed -i "s/^LIFELINK_SERVER=.*/LIFELINK_SERVER=99/; $1" "$FAKE/work/server/versions.env"
  git_ -C "$FAKE/work" commit -qam 99
  git_ -C "$FAKE/work" push -q origin HEAD:main
}
backup_file() { find "$BACKUPS" -name 'lifelink-*' | sort | tail -n 1; }

# ---- Setting up ----
machine 'a new server'
expect 'prepares' install chat.example.org
expect 'hands over to the background' called 'systemctl start --no-block lifelink-install'
expect 'opens SSH before the firewall goes on' test "$(grep -n 'ufw limit 22/tcp' "$FAKE/calls" | head -n 1 | cut -d: -f1)" -lt "$(grep -n 'ufw --force enable' "$FAKE/calls" | cut -d: -f1)"
expect 'does not start anything yet' not called 'docker compose .* up '
expect 'finishes' install --finish
expect 'is ready' test -e "$STATE/installed"
expect 'made a first backup' test -n "$(backup_file)"
expect 'keeps the secrets closed' test "$(stat -c %a "$DATA/homeserver.yaml" "$DATA/.env" "$LIFELINK_ROOT/etc/lifelink/backup.key" | sort -u)" = 600
secrets=$(grep -oE '[0-9a-f]{64}' "$DATA/secrets.json")
expect 'has secrets' test "$(wc -l <<<"$secrets")" = 6
expect 'names no secret in a command' not grep -qF "$secrets" "$FAKE/calls"
before=$(cat "$DATA/secrets.json" "$DATA/signing.key" "$LIFELINK_ROOT/etc/lifelink/backup.key")
expect 'runs again' install
expect 'keeps its secrets' test "$before" = "$(cat "$DATA/secrets.json" "$DATA/signing.key" "$LIFELINK_ROOT/etc/lifelink/backup.key")"
expect 'refuses another name' not install other.example.org
expect 'says why' says 'can never change'

machine 'wrong machines'
echo 'ID=debian VERSION_ID=13' >"$LIFELINK_ROOT/etc/os-release"
expect 'refuses another system' not install chat.example.org
printf 'ID=ubuntu\nVERSION_ID="24.04"\n' >"$LIFELINK_ROOT/etc/os-release"
expect 'refuses a bad name' not install 'chat;reboot'
echo 'LISTEN 0 511 0.0.0.0:80' >"$FAKE/ss"
expect 'refuses a server in use' not install chat.example.org
expect 'changed nothing' not called 'apt-get|ufw|systemctl'

ssh_file=etc/ssh/sshd_config.d/00-lifelink.conf
key='ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIBncIX6hBNZH5fJW4CCjHqQ1XYLj8q//kAm5E6KdNnf6 me'
ssh_case() { # ssh_case <what> <yes or no: passwords off> <line in authorized_keys>
  machine "ssh: $1"
  echo "$3" >"$LIFELINK_ROOT/root/.ssh/authorized_keys"
  chmod 600 "$LIFELINK_ROOT/root/.ssh/authorized_keys"
  [ "${4:-}" != norootlogin ] || sed -i 's/permitrootlogin yes/permitrootlogin no/' "$FAKE/sshd"
  [ "${4:-}" != badsettings ] || touch "$FAKE/sshd-bad"
  install chat.example.org
  if [ "$2" = yes ]; then expect 'passwords go off' test -e "$LIFELINK_ROOT/$ssh_file"; else expect 'passwords stay' not test -e "$LIFELINK_ROOT/$ssh_file"; fi
}
ssh_case 'a key' yes "$key"
ssh_case 'no key' no ''
ssh_case 'a key that only says "log in as ubuntu"' no "command=\"echo no\" $key"
ssh_case 'a key for root, who may not log in' no "$key" norootlogin
ssh_case 'settings that sshd refuses' no "$key" badsettings

machine 'waits for DNS'
rm "$FAKE/A"
echo 45.10.0.10 >"$FAKE/A.next"
install chat.example.org
expect 'finishes after the record arrives' install --finish
expect 'waited' says 'has no address yet. In the DNS settings, add an A record for it with the value 45.10.0.10'
expect 'started only after that' test "$(grep -n 'docker compose .* up ' "$FAKE/calls" | head -n 1 | cut -d: -f1)" -gt "$(grep -n '^sleep' "$FAKE/calls" | sed -n 3p | cut -d: -f1)"

machine 'the record leads elsewhere'
echo 9.9.9.9 >"$FAKE/A" && echo 45.10.0.10 >"$FAKE/A.next"
install chat.example.org && install --finish
expect 'says so' says 'leads to 9.9.9.9, which is not this server'

machine 'a wrong AAAA record'
echo 2001:db8::1 >"$FAKE/AAAA" && echo 45.10.0.10 >"$FAKE/A.next"
install chat.example.org && install --finish
expect 'says so' says 'AAAA record (2001:db8::1)'

machine 'behind address translation'
echo 10.0.0.4 >"$FAKE/own" && echo 46.10.0.77 >"$FAKE/A" && touch "$FAKE/nat-works"
install chat.example.org
expect 'finishes' install --finish
expect 'tells the relay its public address' grep -qx external-ip=46.10.0.77/10.0.0.4 "$DATA/turnserver.conf"

machine 'problems while finishing'
install chat.example.org
touch "$FAKE/no-download"
expect 'stops without a download' not install --finish
rm "$FAKE/no-download" && touch "$FAKE/no-certificate"
expect 'stops without a certificate' not install --finish
expect 'points at the firewall' says "hosting company's own firewall"
expect 'does not restart Caddy' not called 'docker.*restart'
expect 'is not ready' not test -e "$STATE/installed"
rm "$FAKE/no-certificate"
expect 'gets there the next time' install --finish

# ---- Checking ----
ready 'lifelink test'
expect 'is content' lifelink test
touch "$FAKE/leak"
expect 'notices open administration pages' not lifelink test
rm "$FAKE/leak" && touch "$FAKE/open"
expect 'notices open registration' not lifelink test
rm "$FAKE/open" && date -d '+2 days' >"$FAKE/until"
expect 'notices an old certificate' not lifelink test
rm "$FAKE/until" "$FAKE/running"
expect 'notices a dead server' not lifelink test
expect 'reports weekly' not lifelink health
expect 'greets with it' lifelink greeting
expect 'and says PROBLEMS' says PROBLEMS

# ---- Backup and restore ----
ready 'backup and restore'
for i in $(seq 10 28); do touch "$BACKUPS/lifelink-2020-01-$i-000000.tar.age"; done
echo monday >"$FAKE/db"
expect 'makes one' lifelink backup
expect 'keeps 14' test "$(find "$BACKUPS" -name 'lifelink-*' | wc -l)" = 14
file=$(backup_file)
touch "$FAKE/no-dump"
expect 'fails without the database' not lifelink backup
expect 'throws no old one away' test "$(find "$BACKUPS" -name 'lifelink-*' | wc -l)" = 14
expect 'leaves nothing half done' test -z "$(find "$BACKUPS" -name '.work.*')"
rm "$FAKE/no-dump"
echo 1 >"$FAKE/disk"
expect 'needs disk space' not lifelink backup
rm "$FAKE/disk"
echo tuesday >"$FAKE/db" && echo changed >"$FAKE/volume/media/photo"
echo no | lifelink restore "$file"
expect 'restores nothing without a yes' file_is "$FAKE/db" tuesday
echo restore | lifelink restore "$file"
expect 'puts the database back' file_is "$FAKE/db" monday
expect 'puts the files back' file_is "$FAKE/volume/media/photo" photo
expect 'runs' test -e "$FAKE/running"

# ---- Updating ----
ready 'updating'
expect 'has nothing to do' lifelink update
expect 'says so' says 'newest version'
release 's/caddy:.*/caddy:next/'
echo no | lifelink update
expect 'does nothing without a yes' not grep -q caddy:next "$APP/server/versions.env"
echo update | lifelink update
expect 'installs the new version' grep -q caddy:next "$APP/server/versions.env"

ready 'an update that does not work'
release 's/synapse:v.*/synapse:broken/'
echo update | lifelink update
expect 'says so' says 'The old version is running again'
expect 'went back' not grep -q broken "$APP/server/versions.env"
expect 'has the old database' file_is "$FAKE/db" old
expect 'runs' test -e "$FAKE/running"

ready 'an update that cannot be downloaded'
release 's/synapse:v.*/synapse:missing/'
echo update | lifelink update
expect 'says so' says 'could not be downloaded'
expect 'went back' not grep -q missing "$APP/server/versions.env"
expect 'never stopped the server' not called 'docker compose .* stop'

ready 'an update to another main version of Postgres'
release 's/postgres:17/postgres:18/'
echo update | lifelink update
expect 'is refused' says 'another main version of the database'

ready 'an interrupted update'
release 's/caddy:.*/caddy:next/'
old=$(git -C "$APP" rev-parse HEAD)
git -C "$APP" fetch -q origin main
printf 'OLD=%s\nNEW=%s\nBACKUP=%s\n' "$old" "$(git -C "$APP" rev-parse FETCH_HEAD)" "$(backup_file)" >"$STATE/update-in-progress"
expect 'is finished by the next' lifelink update
expect 'with the new version' grep -q caddy:next "$APP/server/versions.env"
expect 'and is over' not test -e "$STATE/update-in-progress"

# ---- cloud-init.yaml ----
TEST=cloud-init.yaml
FAKE=$base
yaml=$source/server/cloud-init.yaml
pinned=$(sed -n 's/^ *COMMIT=//p' "$yaml")
expect 'names a commit that contains install.sh (run make-cloud-init.mjs)' git -C "$source" cat-file -e "$pinned:server/install.sh"
expect 'names a commit that contains lifelink.sh' git -C "$source" cat-file -e "$pinned:server/lifelink.sh"
"$REAL_NODE" "$source/server/make-cloud-init.mjs" --commit "$pinned" --out "$base/again.yaml" >/dev/null
expect 'is what make-cloud-init.mjs writes today' cmp -s "$yaml" "$base/again.yaml"
first=$(git -C "$source" rev-list --max-parents=0 HEAD | tail -n 1)
expect 'refuses a commit without install.sh' not run "$REAL_NODE" "$source/server/make-cloud-init.mjs" --commit "$first" --out "$base/x"

printf '%s passed, %s failed\n' "$passed" "$failed"
[ "$failed" = 0 ]
