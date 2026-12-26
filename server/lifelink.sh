#!/bin/bash
# The `lifelink` command on the server. `lifelink help` lists what it can do.
set -euo pipefail
# shellcheck source=server/lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"

KEEP=14 # Backups to keep. DEPLOY.md promises that nothing deleted lives on in them for more than 30 days.
MARK=$STATE/update-in-progress

help() {
  cat <<'END'
lifelink status                    how the server is doing
lifelink test                      checks everything that can be checked from here
lifelink invite                    makes an invitation: one account, within a week   (--uses 5  --days 2)
lifelink invitations               lists invitations;  lifelink withdraw <invitation>  makes one useless
lifelink members                   lists the accounts
lifelink reset-password <name>     new password, signs the member out everywhere
lifelink close-account <name>      closes an account for good and deletes the files it sent
lifelink update                    makes a backup, installs the newest version, goes back if it does not work
lifelink backup                    makes a backup now;  lifelink backups  lists them
lifelink backup-key                shows the key that opens the backups. Keep it somewhere else
lifelink restore <file>            puts a backup back
lifelink stop, lifelink start      switches the messaging server off and on
lifelink logs                      what the programs reported
lifelink install                   goes through the setup again and adds what is missing
END
}

agree() { # agree <word> <question>: goes on only when the word is typed
  local answer=''
  [ "${YES:-}" != 1 ] || return 0
  printf '%s\nType %s to go on: ' "$2" "$1"
  read -r answer || true
  [ "$answer" = "$1" ] || die 'nothing was changed.'
}
newest_backup() { find "$BACKUPS" -maxdepth 1 -name 'lifelink-*.tar.age' -printf '%f\n' 2>/dev/null | sort | tail -n 1; }
free_mb() { df -Pm "$HOME_DIR" | awk 'NR == 2 {print $4}'; }
days_since() { echo $((($(date +%s) - $(stat -c %Y "$1")) / 86400)); }

# ---- Looking ----

status() {
  local s newest
  say "LifeLink messaging server $(setting DOMAIN), version $(version_of "$APP/server/versions.env" LIFELINK_SERVER)"
  say
  if ! installed; then
    cat "$STATE/progress" 2>/dev/null || say 'The setup has not started.'
    say
    say 'This page does not refresh itself. For the details: journalctl -u lifelink-install'
    return
  fi
  if healthy; then say 'It is running.'; else
    say 'It is NOT working properly:'
    for s in postgres synapse caddy coturn; do running "$s" || say "  $s is not running"; done
    api_answers || say '  the messaging server does not answer'
    say 'Try: lifelink start      Then: lifelink logs'
  fi
  https_answers || say 'The https address does not answer. Try: lifelink test'
  newest=$(newest_backup)
  if [ -n "$newest" ]; then say "Newest backup: $newest, $(days_since "$BACKUPS/$newest") days old"; else say 'There is no backup yet.'; fi
  say "Free disk space: $(($(free_mb) / 1024)) GB"
  [ ! -e "$R/run/reboot-required" ] || say 'A security update needs a restart. That happens by itself at half past four at night.'
  [ ! -e "$MARK" ] || say 'An update was interrupted. Finish it with: lifelink update'
  [ ! -s "$STATE/health" ] || { say && cat "$STATE/health"; }
}

# Shown at login. Must be quick, so it only reads what is already known.
greeting() {
  local newest
  say
  if ! installed; then
    say "LifeLink: $(cat "$STATE/progress" 2>/dev/null)"
  else
    say "LifeLink: $(head -n 1 "$STATE/health" 2>/dev/null || say 'ready')"
    newest=$(newest_backup)
    if [ -z "$newest" ] || [ "$(days_since "$BACKUPS/$newest")" -gt 2 ]; then say 'LifeLink: the newest backup is more than two days old. Try: lifelink backup'; fi
  fi
  say 'All commands: lifelink help'
}

PROBLEMS=0
ok() { say "ok    $*"; }
bad() {
  say "FAIL  $*"
  PROBLEMS=$((PROBLEMS + 1))
}
code() { curl -s -o /dev/null -w '%{http_code}' --noproxy '*' --path-as-is --max-time 10 --resolve "$NAME:443:127.0.0.1" "$@" 2>/dev/null || true; }

run_tests() {
  local s path answer until days address extra open=''
  NAME=$(setting DOMAIN)
  check_dns
  if [ "$DNS_STATE" = here ] || [ "$DNS_STATE" = nat ]; then ok "$(explain_dns)"; else bad "$(explain_dns)"; fi

  for s in postgres synapse caddy coturn; do running "$s" || bad "$s is not running. See: lifelink logs $s"; done
  if api_answers; then ok 'The messaging server answers.'; else bad 'The messaging server does not answer. See: lifelink logs synapse'; fi
  if https_answers; then
    ok "https://$NAME answers, with a valid certificate."
    until=$(openssl s_client -connect 127.0.0.1:443 -servername "$NAME" </dev/null 2>/dev/null | openssl x509 -noout -enddate 2>/dev/null | cut -d= -f2) || true
    days=$((($(date -d "$until" +%s) - $(date +%s)) / 86400))
    if [ "$days" -ge 5 ]; then ok "The certificate is good for $days more days and renews itself."; else bad "The certificate ends in $days days and was not renewed. See: lifelink logs caddy"; fi
    for path in /_synapse/admin/v1/register /_synapse/admin/v2/users /_synapse/client/x /_matrix/federation/v1/version /_matrix/key/v2/server \
      /metrics /_matrix/client/../../_synapse/admin/v1/register /_matrix/client/%2e%2e/%2e%2e/_synapse/admin/v1/register //_synapse/admin/v1/register; do
      answer=$(code "https://$NAME$path")
      [ "$answer" = 404 ] || open="$open $path ($answer)"
    done
    if [ -z "$open" ]; then ok 'The administration pages cannot be reached from outside.'; else
      bad "These addresses should not exist from outside:$open. Switch the server off (lifelink stop) and ask for help."
    fi
  else
    bad "https://$NAME does not answer properly. Most often ports 80 and 443 are closed in the hosting company's own firewall."
  fi

  # Asks which steps creating an account would take. This creates nothing.
  answer=$(curl -s --noproxy '*' --max-time 10 -H 'content-type: application/json' -d '{}' "$API/_matrix/client/v3/register" 2>/dev/null) || true
  if python3 -c '
import json, sys
flows = json.load(sys.stdin)["flows"]
sys.exit(not (flows and all("m.login.registration_token" in f["stages"] for f in flows)))' <<<"$answer" 2>/dev/null; then
    ok 'Nobody can create an account without an invitation.'
  elif [[ $answer == *M_LIMIT_EXCEEDED* ]]; then say '--    Whether invitations are required was not checked this time: too many tries. Wait a minute.'
  else bad 'The server did not confirm that an invitation is required. If the lines above are ok, switch it off (lifelink stop) and ask for help.'; fi

  # Only these ports may listen to the world.
  extra=$(ss -Hltnu | awk '{print $5}' | grep -vE '^(127\.|\[::1\]|\[::ffff:127\.|169\.254\.|\[?fe80:)|%(lo|docker|br-)' | sed 's/.*://' | sort -un |
    grep -vxE "80|443|3478|68|546|$(sshd_rules | awk '$1 == "port" {print $2}' | paste -sd'|')" | awk '$1 < 49160 || $1 > 49260' | paste -sd' ') || true
  if [ -z "$extra" ]; then ok 'No other program on this server listens to the internet.'; else
    say "--    Other programs listen on port $extra. The firewall blocks them, unless Docker runs them. Did you install something?"
  fi
  if [[ $(ufw status 2>/dev/null) == 'Status: active'* ]]; then ok 'The firewall is on.'; else bad 'The firewall is off. Run: lifelink install'; fi

  address=$DNS_ADDRESS
  # Behind address translation the public address may not be reachable from inside, so the relay is asked directly.
  [ "$DNS_STATE" != nat ] || address=$(own_route)
  if [ "$DNS_STATE" = here ] || [ "$DNS_STATE" = nat ]; then
    as_service node "$APP/server/relay-check.mjs" --dir "$DATA" --host "$address" || PROBLEMS=$((PROBLEMS + 1))
  fi
}

test_all() {
  need_installed
  run_tests
  say
  if [ "$PROBLEMS" = 0 ]; then
    say 'Everything that can be checked from here works. What only you can check: two accounts call each other, one phone on'
    say 'mobile data and one on Wi-Fi, with "Hide my network address in calls" switched on. That proves that calls get'
    say "through the hosting company's firewall."
  else
    say 'Something needs repair. Start with the first line that says FAIL.'
    return 1
  fi
}

# Every week, by itself. The result greets whoever logs in.
health() {
  local result newest details=''
  need_installed
  result=$(run_tests | grep '^FAIL' || true)
  newest=$(newest_backup)
  if [ -z "$newest" ] || [ "$(days_since "$BACKUPS/$newest")" -gt 2 ]; then result+=$'\nFAIL  The nightly backup is not being made. Try: lifelink backup'; fi
  [ "$(free_mb)" -gt 4096 ] || result+=$'\nFAIL  Less than 4 GB of disk space is left.'
  if git_fetch && newer_version; then details='There is a new version. Install it with: lifelink update'; fi
  result=$(sed '/^$/d' <<<"$result")
  {
    if [ -z "$result" ]; then say "Weekly check on $(date +%F): all well."; else
      say "Weekly check on $(date +%F): PROBLEMS. Now run: lifelink test"
      say "$result"
    fi
    [ -z "$details" ] || say "$details"
  } >"$STATE/health.new"
  mv "$STATE/health.new" "$STATE/health"
  cat "$STATE/health"
  [ -z "$result" ]
}

logs() {
  if [ -n "${1:-}" ]; then dc logs --no-log-prefix --tail 60 "$1"; else dc logs --tail 25; fi
}

# ---- Backup and restore ----

volume() { docker volume inspect -f '{{.Mountpoint}}' "lifelink-chat_$1"; }
WORK=''
cleanup() { [ -z "$WORK" ] || rm -rf "${WORK:?}"; }
trap cleanup EXIT
workspace() {
  cleanup
  find "$BACKUPS" -mindepth 1 -maxdepth 1 -name '.work.*' -exec rm -rf {} + # Left behind by a run that was cut off.
  WORK=$(mktemp -d "$BACKUPS/.work.XXXXXX")
}

# Sets BACKUP to the finished file.
make_backup() {
  local files last needed list
  BACKUP=$BACKUPS/lifelink-$(date -u +%Y-%m-%d-%H%M%S).tar.age
  files=$(volume synapse)
  last=$(newest_backup)
  needed=1024
  [ -z "$last" ] || needed=$((needed + 3 * $(stat -c %s "$BACKUPS/$last") / 1048576))
  [ "$(free_mb)" -ge "$needed" ] || die "too little disk space for a backup: $needed MB needed, $(free_mb) MB free."
  workspace
  dc exec -T postgres pg_dump -U synapse -Fc synapse >"$WORK/database.dump" || die 'the database could not be copied. Is the server running? See: lifelink status'
  dc exec -T postgres pg_restore --list <"$WORK/database.dump" >/dev/null || die 'the copy of the database is damaged, so it was thrown away.'
  {
    say "DOMAIN=$(setting DOMAIN)"
    say "LIFELINK_SERVER=$(version_of "$APP/server/versions.env" LIFELINK_SERVER)"
    say "COMMIT=$(git -C "$APP" rev-parse HEAD)"
    say "MADE=$(date -u +%FT%TZ)"
  } >"$WORK/about"
  list=(-C "$WORK" about database.dump -C "$(dirname "$DATA")" data)
  # Uploaded files, which the members' devices encrypted. Files that arrive during the copy make tar complain (status 1).
  [ ! -d "$files/media" ] || list+=(-C "$files" media)
  { tar -cf - "${list[@]}" || [ $? = 1 ]; } | age -r "$(age-keygen -y "$BACKUP_KEY")" -o "$WORK/part" || die 'the backup could not be written.'
  # A backup that cannot be opened is none.
  age -d -i "$BACKUP_KEY" "$WORK/part" | tar -tf - >"$WORK/list" || die 'the backup could not be read back, so it was thrown away.'
  if ! grep -qx data/signing.key "$WORK/list" || ! grep -qx database.dump "$WORK/list"; then die 'the backup is incomplete, so it was thrown away.'; fi
  chgrp sudo "$WORK/part"
  chmod 640 "$WORK/part"
  mv "$WORK/part" "$BACKUP"
  cleanup
  WORK=''
}
rotate() {
  local old
  # Only after a new one succeeded, so a server that fails to make backups never throws away its last good ones.
  find "$BACKUPS" -maxdepth 1 -name 'lifelink-*.tar.age' -printf '%f\n' | sort | head -n -$KEEP | while read -r old; do rm -f "${BACKUPS:?}/$old"; done
  find "$BACKUPS" -maxdepth 1 -name 'lifelink-*.tar.age' -mtime +29 ! -path "$BACKUP" -delete
}
backup() {
  need_installed
  one_at_a_time
  make_backup
  rotate
  say "Backup made: $BACKUP ($(du -h "$BACKUP" | cut -f1))"
  if [ -t 1 ]; then
    say
    say 'It is on this same server. If the server is lost, so is the backup. Once a week, copy the newest one to your own'
    say "computer, by typing there: scp '<your login>@$(setting DOMAIN):$BACKUP' ."
    say 'It can only be opened with the key that "lifelink backup-key" shows. Keep that key somewhere else as well.'
  fi
}
backups() {
  find "$BACKUPS" -maxdepth 1 -name 'lifelink-*.tar.age' -printf '%f  %k kB\n' | sort
  say "Folder: $BACKUPS"
}
backup_key() {
  say 'Whoever has this key and a backup can read everything the operator can see, and pretend to be this server.'
  say 'Put it in your password manager. Do not send it to anyone.'
  say
  grep '^AGE-SECRET-KEY-' "$BACKUP_KEY"
}

# Puts the database of the opened backup in $WORK in place of the present one. Everything but Postgres must be stopped.
put_back_database() {
  dc up -d --quiet-pull postgres || return 1
  retry 30 2 dc exec -T postgres pg_isready -q -U synapse || return 1
  dc exec -T postgres psql -q -v ON_ERROR_STOP=1 -U synapse postgres <<<"DROP DATABASE IF EXISTS synapse WITH (FORCE);
CREATE DATABASE synapse ENCODING 'UTF8' LC_COLLATE 'C' LC_CTYPE 'C' TEMPLATE template0;
ALTER ROLE synapse PASSWORD '$(version_of "$DATA/.env" POSTGRES_PASSWORD)';" || return 1
  dc exec -T postgres pg_restore -U synapse -d synapse --exit-on-error --no-owner <"$WORK/database.dump"
}
open_backup() { # open_backup <file> [names]: into $WORK
  local file=$1 key=$BACKUP_KEY typed=''
  shift
  workspace
  if [ "$(age -d -i "$key" "$file" 2>/dev/null | head -c 5)" != about ]; then
    say 'This backup was made with another key. Paste the key that belongs to it (it is not shown):'
    read -rs typed || true
    key=$WORK/key
    (umask 077 && printf '%s\n' "$typed" >"$key")
  fi
  age -d -i "$key" "$file" | tar -xpf - -C "$WORK" "$@" || die 'the backup could not be opened. Nothing was changed.'
}
restore() {
  local file=${1:-} name opened=$BACKUPS/.opened media address
  need_installed
  [ -n "$file" ] || { backups && die 'say which backup, for example: lifelink restore <file>'; }
  [ -e "$file" ] || file=$BACKUPS/$(basename "$file")
  [ -e "$file" ] || die 'there is no such backup. See: lifelink backups'
  file=$(readlink -f "$file")
  one_at_a_time
  open_backup "$file"
  name=$(version_of "$WORK/about" DOMAIN)
  [ "$name" = "$(setting DOMAIN)" ] || die "that backup is of $name, and this server is $(setting DOMAIN)."
  if [ "$(version_of "$WORK/about" LIFELINK_SERVER)" -gt "$(version_of "$APP/server/versions.env" LIFELINK_SERVER)" ]; then
    die 'that backup comes from a newer version. Run "lifelink update" first, then try again.'
  fi
  agree restore "Everything on the server goes back to $(version_of "$WORK/about" MADE). Messages and accounts since then are lost.
A backup of the present state is made first, if the server still works."
  rm -rf "${opened:?}"
  mv "$WORK" "$opened"
  WORK=''
  if healthy; then make_backup && say "The present state is in $BACKUP"; else say 'The server does not work, so its present state was not backed up.'; fi
  WORK=$opened

  dc stop
  # The network belongs to this machine, not to the one the backup comes from.
  address=$(version_of "$DATA/turnserver.conf" external-ip)
  rm -rf "${DATA:?}.old"
  mv "$DATA" "$DATA.old"
  cp -a "$WORK/data" "$DATA"
  chown -R "$SERVICE_USER:$SERVICE_USER" "$DATA"
  "$APP/server/install.sh" --refresh --external-ip "${address:-none}"
  if ! put_back_database; then
    dc stop
    say 'The database could not be put back. The server stays off. Your backups are untouched, among them the one just made.'
    die 'ask for help, or try another backup.'
  fi
  media=$(volume synapse)
  if [ -d "$WORK/media" ]; then
    rm -rf "${media:?}/media"
    cp -a "$WORK/media" "$media/media"
  fi
  start_all || die 'the server does not start with this backup. See: lifelink logs. You can restore another one.'
  rm -rf "${DATA:?}.old"
  say 'Restored, and the server is running. Now run: lifelink test'
}

# ---- On and off ----

start_all() { dc up -d --quiet-pull && retry 60 3 healthy; }
start() {
  need_installed
  start_all || die 'the server does not start. See: lifelink logs'
  say 'The messaging server is on.'
}
stop() {
  dc stop
  say 'The messaging server is off, also after a restart of this machine. Nothing was deleted. On again: lifelink start'
}

# ---- Update ----

git_fetch() { git -C "$APP" fetch -q --depth 1 origin main 2>/dev/null; }
newer_version() {
  local new
  new=$(git -C "$APP" show FETCH_HEAD:server/versions.env 2>/dev/null | sed -n 's/^LIFELINK_SERVER=//p')
  [[ $new =~ ^[0-9]+$ ]] && [ "$new" -gt "$(version_of "$APP/server/versions.env" LIFELINK_SERVER)" ]
}
postgres_main() { sed -n 's/^POSTGRES_IMAGE=postgres:\([0-9]*\).*/\1/p'; }
programs() { grep '^[A-Z_]*=' | sort; }
use_version() { # use_version <commit>: everything after this runs that version's own files
  git -C "$APP" checkout -q --detach "$1" && "$APP/server/install.sh" --refresh
}
# Both run the lifelink.sh of the version that is in place at that moment.
fetch_programs() { "$APP/server/lifelink.sh" programs-of-this-version; }
start_version() { "$APP/server/lifelink.sh" start-this-version; }

update() {
  local old new saved here=$APP/server/versions.env
  need_installed
  one_at_a_time
  [ -z "$(git -C "$APP" status --porcelain --untracked-files=no)" ] || die "files in $APP were changed by hand. Undo that first: git -C $APP checkout ."
  if [ -e "$MARK" ]; then
    say 'An earlier update was interrupted. Finishing it.'
    old=$(version_of "$MARK" OLD) new=$(version_of "$MARK" NEW) saved=$(version_of "$MARK" BACKUP)
  else
    retry 3 5 git_fetch || die 'the LifeLink source could not be reached. Try again later.'
    if ! newer_version; then
      say "You have the newest version ($(version_of "$here" LIFELINK_SERVER)). Ubuntu updates itself."
      return
    fi
    old=$(git -C "$APP" rev-parse HEAD) new=$(git -C "$APP" rev-parse FETCH_HEAD)
    if [ "$(git -C "$APP" show "$new:server/versions.env" | postgres_main)" != "$(postgres_main <"$here")" ]; then
      die 'the new version has another main version of the database, which cannot be installed this way. Ask for help. Nothing was changed.'
    fi
    if ! healthy || ! https_answers; then die 'the server does not work properly now. Repair that first (lifelink test). Nothing was changed.'; fi
    say 'This will change:'
    diff <(programs <"$here") <(git -C "$APP" show "$new:server/versions.env" | programs) | sed -n 's/^</  from/p; s/^>/  to  /p' || true
    agree update 'A backup is made first. Members cannot send or receive for a few minutes.'
    make_backup
    saved=$BACKUP
    git -C "$APP" update-ref refs/lifelink/previous "$old" # Keeps the old version from being tidied away.
    printf 'OLD=%s\nNEW=%s\nBACKUP=%s\n' "$old" "$new" "$saved" >"$MARK"
  fi

  if ! use_version "$new" || ! fetch_programs; then
    # Nothing was stopped so far.
    use_version "$old" || die "the old version could not be put back. Ask for help. The backup is $saved"
    rm -f "$MARK"
    die 'the new version could not be downloaded. Try again tomorrow. The old version is still running and nothing was lost.'
  fi
  if start_version; then
    rm -f "$MARK"
    say "Updated to version $(version_of "$here" LIFELINK_SERVER), and it works."
    docker image prune -af --filter 'until=720h' >/dev/null 2>&1 || true
    return
  fi
  say 'The new version does not work here. Going back to the old one.'
  (umask 077 && dc logs --tail 200 >"$STATE/failed-update.log" 2>&1) || true
  dc stop || true
  use_version "$old" || die "the old version could not be put back. Ask for help. The backup is $saved"
  # The new version may already have changed the database, so the old one gets its own database back.
  open_backup "$saved" database.dump
  if put_back_database && start_version; then
    rm -f "$MARK"
    die "the update. The old version is running again and nothing is lost, except what was sent in the last minutes. The reason is in $STATE/failed-update.log"
  fi
  die "the update, and the old version does not start either. Ask for help. The backup is $saved"
}

# ---- People ----

invite() {
  need_installed
  admin invite "$@"
  say "Server address: $(setting DOMAIN)"
  say 'Send both privately to the person you invite. In LifeLink they open Messages, choose "Connect to a server" and enter them.'
}
name_needed() { [ -n "${1:-}" ] || die "say which member, for example: lifelink $COMMAND ben"; }
reset_password() {
  need_installed
  name_needed "${1:-}"
  agree yes "$1 is signed out everywhere and gets a new password. Are you sure that it is really $1 who asks?"
  admin reset-password "$1"
}
close_account() {
  need_installed
  name_needed "${1:-}"
  agree "$1" "The account $1 is closed for good, and every photo and file it sent is deleted. This cannot be undone.
Its messages stay on the devices of the people who received them, and in backups for up to 30 days."
  admin close-account "$1"
}

COMMAND=${1:-help}
shift || true
if [ "$COMMAND" = help ] || [ "$COMMAND" = --help ] || [ "$COMMAND" = -h ]; then
  help
  exit
fi
if [ "$(id -u)" != 0 ]; then exec sudo "$(readlink -f "$0")" "$COMMAND" "$@"; fi
case $COMMAND in
  status | greeting | health | logs | backup | backups | restore | start | stop | update | invite) "$COMMAND" "$@" ;;
  test) test_all ;;
  backup-key) backup_key ;;
  reset-password) reset_password "$@" ;;
  close-account) close_account "$@" ;;
  invitations | withdraw | members | test-accounts) need_installed && admin "$COMMAND" "$@" ;;
  install) exec "$APP/server/install.sh" "$@" ;;
  trust-dns)
    { grep -v '^TRUST_DNS=' "$CONF" && say 'TRUST_DNS=yes'; } >"$CONF.next" && mv "$CONF.next" "$CONF"
    say 'Noted. The setup goes on within a minute or two.'
    ;;
  programs-of-this-version) dc pull -q --policy missing ;;
  start-this-version) start_all && retry 12 5 https_answers ;;
  *) help && die "there is no command \"$COMMAND\"." ;;
esac
exit
