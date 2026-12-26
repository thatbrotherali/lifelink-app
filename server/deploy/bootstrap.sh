#!/bin/bash
# Fetches the LifeLink source at exactly the version named in server.conf, then hands over to its install.sh.
# Runs as lifelink-bootstrap.service, which starts it again after a problem, for example when the network is not up yet.
set -euo pipefail
conf=/etc/lifelink/server.conf
app=/opt/lifelink/app
setting() { sed -n "s/^$1=//p" "$conf" | tail -n 1; }
export DEBIAN_FRONTEND=noninteractive
if [ ! -e "$app/server/install.sh" ]; then
  if ! command -v git >/dev/null; then
    apt-get -qq -y -o Dpkg::Use-Pty=0 -o DPkg::Lock::Timeout=900 update
    apt-get -qq -y -o Dpkg::Use-Pty=0 -o DPkg::Lock::Timeout=900 install --no-install-recommends git ca-certificates
  fi
  commit=$(setting COMMIT)
  [[ $commit =~ ^[0-9a-f]{40}$ ]]
  mkdir -p /opt/lifelink
  new=$(mktemp -d /opt/lifelink/new.XXXXXX)
  trap 'rm -rf "${new:?}"' EXIT
  chmod 755 "$new"
  git init -q "$new"
  git -C "$new" remote add origin "$(setting REPO)"
  # Asking for a commit by its full name also proves that what arrives is that commit.
  git -C "$new" fetch -q --depth 1 origin "$commit"
  git -C "$new" checkout -q --detach "$commit"
  mv -T "$new" "$app"
  trap - EXIT
fi
exec "$app/server/install.sh"
