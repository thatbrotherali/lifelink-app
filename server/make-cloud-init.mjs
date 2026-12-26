#!/usr/bin/env node
/**
 * Writes server/cloud-init.yaml, the text that is pasted into the hosting company's "user data" box.
 *
 *   node server/make-cloud-init.mjs [--domain chat.example.org] [--commit <40 characters>] [--out <file>]
 *
 * The file names one exact commit, so a new server installs that and nothing else. That commit must be on GitHub, and it
 * cannot be the one that contains the file itself. So: commit the changes in server/, run this, commit cloud-init.yaml.
 * Without --commit it takes the present one (HEAD).
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const { values: options } = parseArgs({ options: { domain: { type: 'string', default: 'chat.peopleoftheworld.net' }, commit: { type: 'string' }, out: { type: 'string' } } });
const git = (...args) => execFileSync('git', args, { cwd: here, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
const commit = options.commit ?? git('rev-parse', 'HEAD');
if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error('--commit needs the full name of a commit, 40 characters.');
try {
  git('cat-file', '-e', `${commit}:server/install.sh`);
} catch {
  throw new Error(`Commit ${commit} is not in this folder or has no server/install.sh, so a server could not install it.`);
}
if (!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(options.domain)) throw new Error('--domain needs a name such as chat.example.org.');

const inside = (file) => readFileSync(join(here, 'deploy', file), 'utf8').trimEnd().replace(/^(?=.)/gm, '      ');
const text = `#cloud-config
# LifeLink messaging server. Paste this whole text, unchanged, into the box "user data" or "cloud-init" when you create a
# server with Ubuntu 24.04. It contains nothing secret: the server makes its own secrets. The guide is server/DEPLOY.md.
# Made by server/make-cloud-init.mjs. Change that, not this.
write_files:
  - path: /etc/lifelink/server.conf
    permissions: '0644'
    content: |
      DOMAIN=${options.domain}
      REPO=https://github.com/thatbrotherali/lifelink-app
      COMMIT=${commit}
  - path: /usr/local/sbin/lifelink-bootstrap
    permissions: '0755'
    content: |
${inside('bootstrap.sh')}
  - path: /etc/systemd/system/lifelink-bootstrap.service
    permissions: '0644'
    content: |
${inside('lifelink-bootstrap.service')}
  # Until the real command is there.
  - path: /usr/local/bin/lifelink
    permissions: '0755'
    content: |
      #!/bin/sh
      echo 'Setting up: the first part is still at work. It takes about ten minutes. The last lines it wrote:'
      exec sudo journalctl -u lifelink-bootstrap -n 8 --no-pager -o cat
runcmd:
  - [systemctl, daemon-reload]
  - [systemctl, enable, lifelink-bootstrap.service]
  - [systemctl, start, --no-block, lifelink-bootstrap.service]
`;
writeFileSync(options.out ?? join(here, 'cloud-init.yaml'), text);
console.log(`Written for ${options.domain}, commit ${commit}.`);
