#!/bin/bash
# Turns an empty Ubuntu 24.04 server into a LifeLink messaging server. Can be run again at any time: it does only what
# is missing. cloud-init.yaml starts it on a new server. On an existing empty one:
#
#   sudo git clone https://github.com/thatbrotherali/lifelink-app /opt/lifelink/app
#   sudo bash /opt/lifelink/app/server/install.sh chat.example.org
#
# The first part prepares the machine. The second part (--finish) waits for the DNS record, however long that takes, then
# starts everything. It runs in the background as lifelink-install.service and starts again by itself after a problem.
# --refresh writes configuration again after an update.
set -euo pipefail
# shellcheck source=server/lib.sh
. "$(dirname "$(readlink -f "$0")")/lib.sh"
export DEBIAN_FRONTEND=noninteractive NEEDRESTART_MODE=a

RELAY_PORTS=49160:49260

put() { # put <mode> <path>: writes standard input there, in one go
  local part
  mkdir -p "$(dirname "$2")"
  part=$(mktemp "$(dirname "$2")/.new.XXXXXX")
  cat >"$part"
  chmod "$1" "$part"
  mv -f "$part" "$2"
}

check_machine() {
  local system memory disk
  system=$(. "$R/etc/os-release" && printf '%s %s' "$ID" "$VERSION_ID")
  [ "$system" = 'ubuntu 24.04' ] || die "this needs Ubuntu 24.04, and here is $system. Choose Ubuntu 24.04 when creating the server."
  [ "$APP" = "$(readlink -f "$(dirname "$(readlink -f "$0")")/..")" ] || die "the LifeLink source must be in $APP. See the first lines of this file."
  memory=$(awk '/^MemTotal/ {print int($2 / 1024)}' "$R/proc/meminfo" 2>/dev/null || true)
  [ "${memory:-4000}" -ge 1800 ] || die "this server has only $memory MB of memory. It needs 2 GB, better 4 GB."
  disk=$(df -Pk "$R/" | awk 'NR == 2 {print int($4 / 1048576)}')
  [ "$disk" -ge 8 ] || die "only $disk GB of disk space is free. It needs 8 GB, better 30 GB."
  if ! installed && [ -n "$(ss -Hltn '( sport = :80 or sport = :443 )')" ] && ! running caddy; then
    die "another program on this server already uses port 80 or 443. LifeLink needs a server of its own."
  fi
}

save_name() {
  local name=${1:-}
  name=${name,,}
  [ -n "$name" ] || name=$(setting DOMAIN)
  [[ $name =~ ^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$ ]] ||
    die "say which address the server will have, for example: install.sh chat.example.org"
  if [ -e "$DATA/secrets.json" ] && [ "$name" != "$(version_of "$DATA/.env" DOMAIN)" ]; then
    die "this server is $(version_of "$DATA/.env" DOMAIN). Its name can never change, because every member ID contains it."
  fi
  [ "$name" = "$(setting DOMAIN)" ] || { grep -v '^DOMAIN=' "$CONF" 2>/dev/null || true; say "DOMAIN=$name"; } | put 644 "$CONF.next"
  [ ! -e "$CONF.next" ] || mv -f "$CONF.next" "$CONF"
}

apt_get() { apt-get -qq -y -o Dpkg::Use-Pty=0 -o DPkg::Lock::Timeout=900 -o Dpkg::Options::=--force-confold "$@"; }
install_packages() {
  local list=(age bind9-dnsutils ca-certificates curl git iproute2 nodejs openssl python3 ufw unattended-upgrades)
  # Docker as Ubuntu itself packages and signs it, so that Ubuntu's automatic security updates cover it too.
  docker compose version >/dev/null 2>&1 || list+=(docker.io docker-compose-v2)
  retry 5 30 apt_get update
  retry 5 30 apt_get install --no-install-recommends "${list[@]}"
  systemctl enable --now docker
}

automatic_updates() {
  put 644 "$R/etc/apt/apt.conf.d/20auto-upgrades" <<'END'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
END
  put 644 "$R/etc/apt/apt.conf.d/52lifelink" <<'END'
// Security updates every day. When one needs a restart, the server restarts at half past four at night (its own clock).
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
END
}

log_rotation() {
  # One place for all logs, a new file every day, nothing older than 7 days, as DEPLOY.md promises members.
  put 644 "$R/etc/systemd/journald.conf.d/lifelink.conf" <<'END'
[Journal]
Storage=persistent
SystemMaxUse=500M
MaxFileSec=1day
MaxRetentionSec=7day
ForwardToSyslog=no
END
  systemctl restart systemd-journald
}

# True when somebody can get in with a key and become administrator. Keys with a command or another restriction in front
# do not count: cloud images put such a line in root's file only to say "log in as ubuntu".
key_works_for() {
  local user=$1 home=$2 rules file
  file=$home/.ssh/authorized_keys
  [ -s "$file" ] || return 1
  [ -z "$(find "$home" "$home/.ssh" "$file" -maxdepth 0 -perm /022 2>/dev/null)" ] || return 1
  grep -E '^(ssh-ed25519|ssh-rsa|ecdsa-sha2-nistp(256|384|521)|sk-(ssh-ed25519|ecdsa-sha2-nistp256)@openssh\.com) ' "$file" |
    ssh-keygen -l -f - >/dev/null 2>&1 || return 1
  rules=$(sshd_rules -C "user=$user,host=localhost,addr=127.0.0.1") || return 1
  grep -qx 'pubkeyauthentication yes' <<<"$rules" || return 1
  grep -q '^authorizedkeysfile .*\.ssh/authorized_keys' <<<"$rules" || return 1
  [ "$user" != root ] || ! grep -qx 'permitrootlogin no' <<<"$rules"
}
someone_has_a_key() {
  local user home
  ! key_works_for root "$R/root" || return 0
  for user in $(getent group sudo | cut -d: -f4 | tr , ' '); do
    home=$(getent passwd "$user" | cut -d: -f6)
    [ -z "$home" ] || ! key_works_for "$user" "$R$home" || return 0
  done
  return 1
}
secure_ssh() {
  local file=$R/etc/ssh/sshd_config.d/00-lifelink.conf
  if [ -e "$file" ]; then return; fi
  if ! someone_has_a_key; then
    warn "no SSH key was found, so login with a password stays possible. Safer: add a key, then run: sudo lifelink install"
    return
  fi
  put 644 "$file" <<'END'
# LifeLink found a working SSH key, so passwords are off. Delete this file and restart the server to allow them again.
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin prohibit-password
END
  if sshd -t; then
    systemctl try-reload-or-restart ssh || true
    say 'Login with a password is off now. Your SSH key works as before.'
  else
    rm -f "$file"
    warn 'the SSH settings could not be changed, so they stay as they were.'
  fi
}

firewall() {
  local port rule=allow
  [ -e "$R/etc/ssh/sshd_config.d/00-lifelink.conf" ] || rule=limit # Passwords possible: slow down guessing.
  # Whatever port SSH really uses, and the one of this very connection, must stay open.
  for port in 22 $(sshd_rules | awk '$1 == "port" {print $2}') $(awk '{print $4}' <<<"${SSH_CONNECTION:-}"); do
    ufw $rule "$port/tcp" >/dev/null
  done
  for port in 80/tcp 443/tcp 443/udp 3478/tcp 3478/udp $RELAY_PORTS/udp; do ufw allow "$port" >/dev/null; done
  ufw default deny incoming >/dev/null
  ufw default allow outgoing >/dev/null
  ufw --force enable >/dev/null
}

write_configuration() {
  getent passwd "$SERVICE_USER" >/dev/null || useradd --system --user-group --home-dir "$HOME_DIR/chat" --no-create-home --shell /usr/sbin/nologin "$SERVICE_USER"
  install -d -m 755 "$HOME_DIR" "$STATE"
  install -d -m 700 -o "$SERVICE_USER" -g "$SERVICE_USER" "$HOME_DIR/chat"
  install -d -m 750 -g sudo "$BACKUPS" # The files in it are encrypted. Administrators may copy them without being root.
  if [ -e "$DATA/secrets.json" ]; then
    as_service node "$APP/server/setup.mjs" --renew --dir "$DATA" "$@"
  else
    as_service node "$APP/server/setup.mjs" --deploy "$(setting DOMAIN)" --dir "$DATA" "$@" >/dev/null
  fi
  if [ ! -e "$BACKUP_KEY" ]; then
    rm -f "$BACKUP_KEY.new"
    (umask 077 && age-keygen -o "$BACKUP_KEY.new" 2>/dev/null)
    mv "$BACKUP_KEY.new" "$BACKUP_KEY"
  fi
}

install_command() {
  local unit
  mkdir -p "$R/usr/local/bin"
  ln -sfn "$APP/server/lifelink.sh" "$R/usr/local/bin/lifelink"
  for unit in "$APP"/server/deploy/systemd/*; do put 644 "$R/etc/systemd/system/$(basename "$unit")" <"$unit"; done
  put 755 "$R/etc/update-motd.d/99-lifelink" <<'END'
#!/bin/sh
exec /usr/local/bin/lifelink greeting
END
  systemctl daemon-reload
  systemctl enable --now lifelink-backup.timer lifelink-health.timer
}

prepare() {
  progress 'Setting up 1 of 4: preparing this server.'
  check_machine
  save_name "${1:-}"
  install_packages
  automatic_updates
  log_rotation
  secure_ssh
  firewall
  write_configuration
  install_command
  touch "$STATE/prepared"
  if installed; then
    say 'This server was set up already. Everything was checked again.'
    return
  fi
  systemctl enable lifelink-install.service
  systemctl start --no-block lifelink-install.service
  say
  say 'This server is prepared. The rest goes on in the background, and you can close this window.'
  say 'To see how far it is: lifelink status'
}

wait_for_dns() {
  local seen=0 round=0 last='' text
  while :; do
    check_dns
    if [ "$DNS_STATE" = here ] || [ "$DNS_STATE" = nat ]; then
      # Twice in a row, so that no certificate is requested while the record is still changing.
      seen=$((seen + 1))
      [ "$seen" -lt 2 ] || break
      pause 20
      continue
    fi
    seen=0
    text="Setting up 3 of 4: waiting for the DNS record. $(explain_dns)"
    [ "$text" = "$last" ] || progress "$text"
    last=$text
    round=$((round + 1))
    if [ "$round" -lt 240 ]; then pause 30; else pause 300; fi
  done
  printf 'ADDRESS=%s\n' "$DNS_ADDRESS" >"$STATE/dns"
  if [ "$DNS_STATE" = nat ]; then write_configuration --external-ip "$DNS_ADDRESS/$(own_route)"; fi
}

finish() {
  [ -e "$STATE/prepared" ] || die 'run install.sh without --finish first.'
  one_at_a_time
  progress 'Setting up 2 of 4: downloading the server programs.'
  retry 5 60 dc pull -q --policy missing || { progress 'Setting up 2 of 4: the download failed. Trying again in a few minutes.'; exit 1; }
  # Nothing contacts Let's Encrypt before Caddy runs, and Caddy does not run before the name leads here. After that Caddy
  # itself keeps to the limits: it tries again more and more slowly. So it must not be restarted to "help" it.
  wait_for_dns
  progress 'Setting up 4 of 4: starting, and getting the https certificate.'
  dc up -d --quiet-pull || { progress 'Setting up 4 of 4: starting failed. Trying again in a few minutes.'; exit 1; }
  retry 60 5 healthy || { progress 'Setting up 4 of 4: the messaging server does not start. To see why: lifelink logs'; exit 1; }
  if ! retry 60 10 https_answers; then
    progress "Setting up 4 of 4: no https certificate yet. Most often the hosting company's own firewall is closed: open ports 80 and 443 there. The server keeps trying by itself, at most for a few weeks and more and more slowly."
    exit 1
  fi
  touch "$STATE/installed"
  progress 'Ready. Check it with: lifelink test'
  exec 9>&-
  "$APP/server/lifelink.sh" backup || warn 'the first backup failed. Try: lifelink backup'
  systemctl start --no-block apt-daily-upgrade.service || true # Today's security updates now, not tomorrow.
}

[ "$(id -u)" = 0 ] || die 'start this with sudo.'
case ${1:-} in
  --finish) finish ;;
  --refresh) # With --external-ip <address> or --external-ip none, it also changes that.
    shift
    write_configuration "$@"
    install_command
    ;;
  -*) die "unknown option $1" ;;
  *) prepare "${1:-}" ;;
esac
exit
