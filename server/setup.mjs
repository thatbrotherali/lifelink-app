#!/usr/bin/env node
/**
 * Writes the configuration of a LifeLink messaging server, with fresh secrets, into a folder that git ignores.
 * Needs only Node.js. Never overwrites an existing folder, because a server without its secrets is lost.
 *
 *   node server/setup.mjs                                  for Docker Desktop on this computer
 *   node server/setup.mjs --pip                            for a Synapse installed with pip
 *   node server/setup.mjs --deploy chat.example.org        for a real server on the internet
 *
 *   --dir <folder>   where to write (default server/data)
 *   --port <number>  port on this computer (default 8008)
 *   --test           no rate limits, for automatic tests only
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const { values: options } = parseArgs({
  options: { pip: { type: 'boolean' }, deploy: { type: 'string' }, dir: { type: 'string' }, port: { type: 'string' }, test: { type: 'boolean' } },
});
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
const dir = resolve(options.dir ?? join(here, 'data'));
const port = Number(options.port ?? 8008);
const domain = options.deploy?.toLowerCase();
if (!Number.isInteger(port) || port < 1 || port > 65535) stop('--port must be a number between 1 and 65535.');
if (domain !== undefined && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) stop('--deploy needs the name of the server, for example chat.example.org.');
if (domain && (options.test || options.pip)) stop('--deploy cannot be combined with --test or --pip.');
if (existsSync(dir)) stop(`${dir} exists already. To start again, stop the server and delete that folder and everything in it yourself.`);

const secret = () => randomBytes(32).toString('hex');
const name = domain ?? 'lifelink.localhost';
const inDocker = !options.pip;
const path = (file) => JSON.stringify(inDocker ? `/data/${file}` : join(dir, file));
const secrets = { shared: secret(), macaroon: secret(), form: secret(), pepper: secret(), turn: secret(), database: secret() };

const limits = options.test
  ? ['rc_message', 'rc_registration', 'rc_admin_redaction', 'rc_joins_per_room']
      .map((k) => `${k}: {per_second: 1000, burst_count: 1000}`)
      .concat(['rc_registration_token_validity: {per_second: 1000, burst_count: 1000}'],
        ...['rc_login:\n  address', '  account', '  failed_attempts'].map((k) => `${k}: {per_second: 1000, burst_count: 1000}`),
        ...['rc_joins:\n  local', '  remote'].map((k) => `${k}: {per_second: 1000, burst_count: 1000}`),
        ...['rc_invites:\n  per_room', '  per_user', '  per_issuer'].map((k) => `${k}: {per_second: 1000, burst_count: 1000}`))
      .join('\n')
  : `rc_message: {per_second: 2, burst_count: 30}
rc_registration: {per_second: 0.05, burst_count: 5}
rc_registration_token_validity: {per_second: 0.1, burst_count: 5}
rc_login:
  address: {per_second: 0.05, burst_count: 10}
  account: {per_second: 0.05, burst_count: 10}
  failed_attempts: {per_second: 0.02, burst_count: 5}
rc_invites:
  per_room: {per_second: 0.3, burst_count: 20}
  per_user: {per_second: 0.01, burst_count: 10}
  per_issuer: {per_second: 0.1, burst_count: 20}`;

const homeserver = `# LifeLink messaging server (Synapse). Made by setup.mjs on ${new Date().toISOString().slice(0, 10)}.
# Contains secrets: never share it or put it in git.
server_name: ${name}
public_baseurl: ${domain ? `https://${domain}/` : `http://localhost:${port}/`}
report_stats: false

listeners:
  - type: http
    port: ${inDocker ? 8008 : port}
    bind_addresses: [${inDocker ? "'0.0.0.0'" : "'127.0.0.1'"}]
    tls: false
    x_forwarded: ${domain ? 'true' : 'false'}
    resources:
      - names: [client] # Not "federation": this server talks to no other server.

# No connection to other Matrix servers, and no third party that vouches for keys.
federation_domain_whitelist: []
trusted_key_servers: []
allow_profile_lookup_over_federation: false

# Nobody can join without an invitation made with admin.mjs.
enable_registration: true
registration_requires_token: true
registration_shared_secret: ${secrets.shared}
allow_guest_access: false
password_config:
  pepper: ${secrets.pepper}
  policy: {enabled: true, minimum_length: 10}

# Privacy
${options.test ? '# --test: off, so that the tests prove that the app itself asks for encryption.\nencryption_enabled_by_default_for_room_type: off' : 'encryption_enabled_by_default_for_room_type: all'}
presence: {enabled: false}
require_auth_for_profile_requests: true
user_directory: {enabled: false}
allow_public_rooms_without_auth: false
enable_room_list_search: false
url_preview_enabled: false
redaction_retention_period: 1d
user_ips_max_age: 7d
forgotten_room_retention_period: 1d

# Limits
max_upload_size: 25M
${limits}

# Calls. Without a relay they work only between devices on the same network.
${domain ? `turn_uris: ['turn:${domain}:3478?transport=udp', 'turn:${domain}:3478?transport=tcp']
turn_shared_secret: ${secrets.turn}
turn_user_lifetime: 6h
turn_allow_guests: false` : 'turn_uris: []'}

database:
${domain ? `  name: psycopg2
  args: {user: synapse, password: ${secrets.database}, dbname: synapse, host: postgres, cp_min: 2, cp_max: 10}` : `  name: sqlite3
  args: {database: ${path('homeserver.db')}}`}
media_store_path: ${path('media')}
signing_key_path: ${path('signing.key')}
macaroon_secret_key: ${secrets.macaroon}
form_secret: ${secrets.form}
pid_file: ${path('homeserver.pid')}
log_config: ${path('log.yaml')}
`;

// WARNING leaves out the line per request that would otherwise record who did what, when and from where.
const log = `version: 1
formatters: {plain: {format: '%(asctime)s %(levelname)s %(name)s: %(message)s'}}
handlers: {console: {class: logging.StreamHandler, formatter: plain}}
root: {level: WARNING, handlers: [console]}
disable_existing_loggers: false
`;

mkdirSync(dir, { recursive: true, mode: 0o700 });
const write = (file, text, mode = 0o600) => writeFileSync(join(dir, file), text, { mode, flag: 'wx' });
write('homeserver.yaml', homeserver);
write('log.yaml', log);
write('signing.key', `ed25519 a_${randomBytes(2).toString('hex')} ${randomBytes(32).toString('base64').replace(/=+$/, '')}\n`);
write('admin.json', JSON.stringify({ server: `http://127.0.0.1:${port}`, name, sharedSecret: secrets.shared }, null, 2) + '\n');

if (domain) {
  write('.env', `DOMAIN=${domain}\nPOSTGRES_PASSWORD=${secrets.database}\n`);
  // Readable inside the container, which runs as another user. The folder around it stays closed.
  write('turnserver.conf', `# Call relay (coturn). It passes on sound and picture that only the two callers can decrypt.
listening-port=3478
min-port=49160
max-port=49260
realm=${domain}
use-auth-secret
static-auth-secret=${secrets.turn}
fingerprint
no-tls
no-dtls
no-cli
no-tcp-relay
no-multicast-peers
no-software-attribute
stale-nonce=600
user-quota=12
total-quota=120
max-bps=400000
# The relay must never be a way into private networks, including this server's own.
denied-peer-ip=0.0.0.0-0.255.255.255
denied-peer-ip=10.0.0.0-10.255.255.255
denied-peer-ip=100.64.0.0-100.127.255.255
denied-peer-ip=127.0.0.0-127.255.255.255
denied-peer-ip=169.254.0.0-169.254.255.255
denied-peer-ip=172.16.0.0-172.31.255.255
denied-peer-ip=192.0.0.0-192.0.0.255
denied-peer-ip=192.168.0.0-192.168.255.255
denied-peer-ip=198.18.0.0-198.19.255.255
denied-peer-ip=224.0.0.0-255.255.255.255
denied-peer-ip=::1
denied-peer-ip=64:ff9b::-64:ff9b::ffff:ffff
denied-peer-ip=fc00::-fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff
denied-peer-ip=fe80::-febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff
log-file=stdout
simple-log
`, 0o644);
}
console.log(`Written to ${dir}
Server name: ${name}
Keep that folder safe and out of git. Next step: see server/README.md${domain ? ' and server/DEPLOY.md' : ''}.`);
