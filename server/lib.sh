# shellcheck shell=bash disable=SC2034
# What install.sh and lifelink.sh share. Not run on its own.
# LIFELINK_ROOT puts every path under another folder, for the tests in tests/server/scripts.
umask 022
export LC_ALL=C.UTF-8 PATH=${LIFELINK_TEST_PATH:+$LIFELINK_TEST_PATH:}/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

R=${LIFELINK_ROOT:-}
APP=$R/opt/lifelink/app
CONF=$R/etc/lifelink/server.conf
BACKUP_KEY=$R/etc/lifelink/backup.key
HOME_DIR=$R/var/lib/lifelink
DATA=$HOME_DIR/chat/data
BACKUPS=$HOME_DIR/backups
STATE=$HOME_DIR/state
SERVICE_USER=lifelink
API=http://127.0.0.1:8008
VERSIONS_PATH=/_matrix/client/versions
PAUSE=${LIFELINK_TEST_PAUSE:-} # Tests set this to 0 so that waiting takes no time.

say() { printf '%s\n' "$*"; }
warn() { printf 'Note: %s\n' "$*" >&2; }
die() {
  printf '\nThis did not work: %s\n' "$*" >&2
  exit 1
}
pause() { sleep "${PAUSE:-$1}"; }
# What the server is doing now, in one sentence, for `lifelink status` and for the greeting at login.
progress() {
  say "$*"
  mkdir -p "$STATE"
  printf '%s\n' "$*" >"$STATE/progress"
}
setting() { sed -n "s/^$1=//p" "$CONF" 2>/dev/null | tail -n 1; }
version_of() { sed -n "s/^$2=//p" "$1" 2>/dev/null | tail -n 1 || true; }
# retry <times> <seconds between> command...
retry() {
  local times=$1 wait=$2 i
  shift 2
  for ((i = 1; ; i++)); do
    "$@" && return 0
    [ "$i" -lt "$times" ] || return 1
    pause "$wait"
  done
}
one_at_a_time() {
  mkdir -p "$STATE"
  exec 9>"$STATE/lock"
  flock -n 9 || die "another LifeLink command is still at work (perhaps the nightly backup). Try again in a few minutes."
}
sum_text() { sha256sum | cut -c1-16; }

dc() {
  LIFELINK_DATA=$DATA \
    SYNAPSE_CONFIG_SUM=$(cat "$DATA/homeserver.yaml" "$DATA/log.yaml" "$DATA/signing.key" | sum_text) \
    CADDY_CONFIG_SUM=$(sum_text <"$APP/server/deploy/Caddyfile") \
    COTURN_CONFIG_SUM=$(sum_text <"$DATA/turnserver.conf") \
    docker compose -f "$APP/server/deploy/compose.yaml" --env-file "$DATA/.env" --env-file "$APP/server/versions.env" "$@"
}
# setup.mjs and admin.mjs run as a user who can do nothing else.
as_service() { (cd / && runuser -u "$SERVICE_USER" -- "$@"); }
admin() { as_service node "$APP/server/admin.mjs" "$@" --dir "$DATA"; }

is_private() { [[ $1 =~ ^(10\.|127\.|192\.168\.|169\.254\.|172\.(1[6-9]|2[0-9]|3[01])\.|100\.(6[4-9]|[7-9][0-9]|1[01][0-9]|12[0-7])\.) ]]; }
own_addresses() { ip -"$1" -o addr show scope global 2>/dev/null | awk '$2 !~ /^(docker|br-|veth)/ {sub("/.*", "", $4); print $4}'; }
own_route() { ip -4 route get 1.1.1.1 2>/dev/null | sed -n 's/.* src \([0-9.]*\).*/\1/p' | head -n 1 || true; }
# Asks the real name server, because /etc/hosts and remembered answers often say something else on the server itself.
lookup() {
  local upstream
  upstream=$(awk '/^nameserver/ {print $2; exit}' "$R/run/systemd/resolve/resolv.conf" 2>/dev/null) || true
  dig ${upstream:+@"$upstream"} +short +time=3 +tries=2 "$1" "$(setting DOMAIN)" 2>/dev/null || true
}
dns_ipv4() { lookup A | { grep -E '^[0-9]+(\.[0-9]+){3}$' || true; } | sort -u; }
dns_ipv6() { lookup AAAA | { grep -E '^[0-9a-fA-F:]*:[0-9a-fA-F:]*$' || true; } | sort -u; }

# Finds out whether the name leads here, by itself and without asking any other company. Sets DNS_STATE:
#   here | nat | none | elsewhere | ipv6 | unproven      and DNS_ADDRESS
check_dns() {
  local found a own
  DNS_ADDRESS='' DNS_STATE=none
  found=$(dns_ipv4)
  [ -n "$found" ] || return 0
  DNS_ADDRESS=$(head -n 1 <<<"$found")
  own=$(own_addresses 4)
  DNS_STATE=here
  while read -r a; do grep -qxF "$a" <<<"$own" || DNS_STATE=elsewhere; done <<<"$found"
  if [ "$DNS_STATE" = elsewhere ] && is_private "$(own_route)" && [ "$(wc -l <<<"$found")" = 1 ]; then
    # Behind address translation the server cannot see its public address. It asks itself a question through it instead.
    if [ "$(setting TRUST_DNS)" = yes ] || [ "$(version_of "$STATE/dns" ADDRESS)" = "$DNS_ADDRESS" ] || answers_there "$DNS_ADDRESS"; then
      DNS_STATE=nat
    else
      DNS_STATE=unproven
    fi
  fi
  if [ "$DNS_STATE" = here ] || [ "$DNS_STATE" = nat ]; then
    own=$(own_addresses 6 | tr 'A-F' 'a-f')
    while read -r a; do
      [ -z "$a" ] || grep -qxF "$(tr 'A-F' 'a-f' <<<"$a")" <<<"$own" || DNS_STATE=ipv6 DNS_ADDRESS=$a
    done <<<"$(dns_ipv6)"
  fi
}
answers_there() {
  local folder word server result=1
  folder=$(mktemp -d) && chmod 755 "$folder"
  word=$(od -An -N16 -tx1 /dev/urandom | tr -d ' \n')
  printf '%s' "$word" >"$folder/$word" && chmod 644 "$folder/$word"
  python3 -m http.server 80 --directory "$folder" >/dev/null 2>&1 9>&- &
  server=$!
  pause 1
  [ "$(curl -s --noproxy '*' --max-time 8 "http://$1/$word" 2>/dev/null)" = "$word" ] && result=0
  kill "$server" 2>/dev/null
  wait "$server" 2>/dev/null
  rm -rf "${folder:?}"
  return $result
}
explain_dns() {
  local name own
  name=$(setting DOMAIN) own=$(own_route)
  case $DNS_STATE in
    here | nat) say "$name leads to this server." ;;
    none) say "$name has no address yet. In the DNS settings, add an A record for it$(is_private "$own" || printf ' with the value %s' "$own")." ;;
    elsewhere) say "$name leads to $DNS_ADDRESS, which is not this server. Change its A record to $own. If you just did, wait: old answers can be remembered for an hour or more." ;;
    ipv6) say "$name also has an AAAA record ($DNS_ADDRESS) that does not lead to this server. Delete that record." ;;
    unproven) say "$name leads to $DNS_ADDRESS, but this server could not prove that this is its own address. Check it in the hosting company's control panel, and that port 80 is open there. If both are right, run: sudo lifelink trust-dns" ;;
  esac
}

api_answers() { [[ $(curl -sf --noproxy '*' --max-time 5 "$API$VERSIONS_PATH" 2>/dev/null) == *'"versions"'* ]]; }
# The https address as a visitor gets it, but without leaving the server, so that no firewall outside plays a part.
https_answers() {
  local name
  name=$(setting DOMAIN)
  [[ $(curl -sf --noproxy '*' --max-time 10 --resolve "$name:443:127.0.0.1" "https://$name$VERSIONS_PATH" 2>/dev/null) == *'"versions"'* ]]
}
running() { [ "$(docker inspect -f '{{.State.Running}} {{.State.Restarting}}' "lifelink-chat-$1-1" 2>/dev/null)" = 'true false' ]; }
all_running() {
  local s
  for s in postgres synapse caddy coturn; do running "$s" || return 1; done
}
healthy() { all_running && api_answers; }
# The SSH settings that really apply. The folder is missing until the first login since the last start, and sshd wants it.
sshd_rules() { mkdir -p "$R/run/sshd" && sshd -T "$@" 2>/dev/null; }
installed() { [ -e "$STATE/installed" ]; }
need_installed() { installed || die "the server is not finished yet. See how far it is: lifelink status"; }
