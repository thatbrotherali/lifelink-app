#!/bin/bash
# Stands in for every program that would touch the real machine. run.sh links it under their names.
# What it answers depends on small files in $FAKE; what it was asked is written to $FAKE/calls.
name=$(basename "$0")
printf '%s %s\n' "$name" "$*" >>"$FAKE/calls"
app=$LIFELINK_ROOT/opt/lifelink/app
last=${*: -1}
is() { [ -e "$FAKE/$1" ]; }
case $name in
  id) echo 0 ;;
  sleep) # Time passes: after three waits the next DNS answer arrives.
    echo . >>"$FAKE/naps"
    if is A.next && [ "$(wc -l <"$FAKE/naps")" -ge 3 ]; then mv "$FAKE/A.next" "$FAKE/A" && rm -f "$FAKE/AAAA"; fi
    ;;
  dig) cat "$FAKE/${*: -2:1}" 2>/dev/null ;;
  ip) case $* in
    *'route get'*) echo "1.1.1.1 via 1.2.3.1 dev eth0 src $(cat "$FAKE/own") uid 0" ;;
    -4*) printf '2: eth0    inet %s/24 brd x\n5: docker0    inet 172.17.0.1/16 brd x\n' "$(cat "$FAKE/own")" ;;
  esac ;;
  df) printf 'x\nx x x %s x x\n' "$(cat "$FAKE/disk" 2>/dev/null || echo 90000000)" ;;
  ss) cat "$FAKE/ss" 2>/dev/null ;;
  sshd) if [ "$1" = -t ]; then ! is sshd-bad; else cat "$FAKE/sshd"; fi ;;
  getent) case $* in 'group sudo') echo sudo:x:27: ;; *) exit 2 ;; esac ;;
  ufw) if [ "$1" = status ]; then echo 'Status: active'; fi ;;
  install) mkdir -p "$last" ;;
  runuser) while [ "$1" != -- ]; do shift; done && shift && exec "$@" ;;
  node) case $* in
    *relay-check*) echo 'ok    relay' ;;
    *admin.mjs*) echo "admin $*" ;;
    *) exec "$REAL_NODE" "$@" ;;
  esac ;;
  python3) if [ "$1" != -m ]; then exec /usr/bin/python3 "$@"; fi ;;
  openssl) if [ "$1" = x509 ]; then echo "notAfter=$(cat "$FAKE/until" 2>/dev/null || date -d '+60 days')"; fi ;;
  age-keygen) if [ "$1" = -y ]; then echo age1pretend; else echo AGE-SECRET-KEY-PRETEND >"$2"; fi ;;
  age) # "Encrypts" by putting the name of the key in the first line.
    if [ "$1" = -d ]; then
      [ "$(head -n 1 "$4")" = "$(cat "$3")" ] && tail -n +2 "$4"
    else
      { echo AGE-SECRET-KEY-PRETEND && cat; } >"$4"
    fi ;;
  curl)
    case $* in
      *http_code*) if is leak && [[ $last == */admin/v2/users ]]; then printf 200; else printf 404; fi ;;
      */register) if is open; then echo '{"flows":[{"stages":["m.login.dummy"]}]}'; else echo '{"flows":[{"stages":["m.login.registration_token","m.login.dummy"]}]}'; fi ;;
      *127.0.0.1:8008*) is running && echo '{"versions":[]}' ;;
      *https://*) is running && ! is no-certificate && echo '{"versions":[]}' ;;
      *http://*) is nat-works && basename "$last" | tr -d '\n' ;;
    esac ;;
  docker)
    case "$1 $2" in
      'compose version') exit ;;
      'inspect -f') if is running; then echo 'true false'; else exit 1; fi; exit ;;
      'volume inspect') echo "$FAKE/volume"; exit ;;
      'compose -f') shift 7 ;;
      *) exit ;;
    esac
    case $* in
      pull*) ! grep -q missing "$app/server/versions.env" && ! is no-download ;;
      up*postgres) ;;
      up*) if grep -q broken "$app/server/versions.env"; then echo new >"$FAKE/db" && rm -f "$FAKE/running"; else touch "$FAKE/running"; fi ;;
      stop*) rm -f "$FAKE/running" ;;
      *pg_dump*) ! is no-dump && cat "$FAKE/db" ;;
      *--list*) cat >/dev/null ;;
      *psql*) cat >>"$FAKE/sql" ;;
      *pg_restore*) cat >"$FAKE/db" ;;
    esac ;;
esac
