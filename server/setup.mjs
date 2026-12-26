#!/usr/bin/env node
/**
 * Writes the configuration of a LifeLink messaging server, with fresh secrets, into a folder that git ignores.
 * Needs only Node.js. Never overwrites an existing folder, because a server without its secrets is lost.
 *
 *   node server/setup.mjs                                  for Docker Desktop on this computer
 *   node server/setup.mjs --pip                            for a Synapse installed with pip
 *   node server/setup.mjs --deploy chat.example.org        for a real server on the internet
 *
 *   node server/setup.mjs --renew --dir <folder>           writes the configuration of a real server again, with the
 *                                                          secrets it already has (lifelink update does this)
 *
 *   --external-ip <address>[/<own>]  for a real server that reaches the internet through another address (NAT);
 *                                    "none" forgets it
 *   --dir <folder>   where to write (default server/data)
 *   --port <number>  port on this computer (default 8008)
 *   --test           no rate limits, for automatic tests only
 */
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';

const here = dirname(fileURLToPath(import.meta.url));
const { values: options } = parseArgs({
  options: { pip: { type: 'boolean' }, deploy: { type: 'string' }, dir: { type: 'string' }, port: { type: 'string' }, test: { type: 'boolean' }, renew: { type: 'boolean' }, 'external-ip': { type: 'string' } },
});
const stop = (text) => {
  console.error(text);
  process.exit(1);
};
const dir = resolve(options.dir ?? join(here, 'data'));
const port = Number(options.port ?? 8008);
// What makes this server itself. Everything else in the folder follows from it and may be written again.
const identity = join(dir, 'secrets.json');
let saved = {};
if (options.renew) {
  try {
    saved = JSON.parse(readFileSync(identity, 'utf8'));
  } catch {
    stop(`Cannot read ${identity}, which holds the secrets of this server.`);
  }
}
const domain = options.renew ? saved.domain : options.deploy?.toLowerCase();
const externalIp = options['external-ip'] === 'none' ? undefined : options['external-ip'] ?? saved.externalIp;
if (!Number.isInteger(port) || port < 1 || port > 65535) stop('--port must be a number between 1 and 65535.');
if (domain !== undefined && !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(domain)) stop('--deploy needs the name of the server, for example chat.example.org.');
if (domain && (options.test || options.pip)) stop('--deploy cannot be combined with --test or --pip.');
if (options.renew && (options.deploy || !domain)) stop('--renew is for a real server, and takes its name from the folder.');
if (externalIp && !/^\d+(\.\d+){3}(\/\d+(\.\d+){3})?$/.test(externalIp)) stop('--external-ip needs an IPv4 address.');
if (externalIp && !domain) stop('--external-ip is only for --deploy or --renew.');
if (!options.renew && existsSync(dir)) stop(`${dir} exists already. To start again, stop the server and delete that folder and everything in it yourself.`);

const secret = () => randomBytes(32).toString('hex');
const name = domain ?? 'lifelink.localhost';
const inDocker = !options.pip;
const path = (file) => JSON.stringify(inDocker ? `/data/${file}` : join(dir, file));
const secrets = saved.secrets ?? { shared: secret(), macaroon: secret(), form: secret(), pepper: secret(), turn: secret(), database: secret() };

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

const homeserver = `# LifeLink messaging server (Synapse). Made by setup.mjs.
# Contains secrets: never share it or put it in git.${domain ? '\n# Do not edit: every update writes this file again. Changes belong in server/setup.mjs.' : ''}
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
enable_3pid_changes: false # No email addresses or phone numbers, and no identity server that would look them up.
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
push: {include_content: false}
redaction_retention_period: 1d
user_ips_max_age: 7d
forgotten_room_retention_period: 1d

# Limits
max_upload_size: 25M
${options.test ? '' : `# So that one account cannot fill the disk.
media_upload_limits:
  - {time_period: 1d, max_size: 500M}
  - {time_period: 30d, max_size: 3G}
`}${limits}

# Calls. Without a relay they work only between devices on the same network.
${domain ? `turn_uris: ['turn:${domain}:3478?transport=udp', 'turn:${domain}:3478?transport=tcp']
turn_shared_secret: ${secrets.turn}
turn_user_lifetime: 1h # The app asks for new ones in time. Shorter means less to gain from a stolen one.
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

// The relay must never be a way into private networks. This server's own public address has to stay allowed: when both
// callers hide their address, sound travels from relay to relay on this machine. Ranges: IANA special-purpose registries.
const denied = `0.0.0.0-0.255.255.255 10.0.0.0-10.255.255.255 100.64.0.0-100.127.255.255 127.0.0.0-127.255.255.255
169.254.0.0-169.254.255.255 172.16.0.0-172.31.255.255 192.0.0.0-192.0.0.255 192.0.2.0-192.0.2.255 192.88.99.0-192.88.99.255
192.168.0.0-192.168.255.255 198.18.0.0-198.19.255.255 198.51.100.0-198.51.100.255 203.0.113.0-203.0.113.255
224.0.0.0-255.255.255.255 ::1 ::ffff:0.0.0.0-::ffff:255.255.255.255 64:ff9b::-64:ff9b::ffff:ffff
64:ff9b:1::-64:ff9b:1:ffff:ffff:ffff:ffff:ffff 100::-100::ffff:ffff:ffff:ffff 2001::-2001:1ff:ffff:ffff:ffff:ffff:ffff:ffff
2001:db8::-2001:db8:ffff:ffff:ffff:ffff:ffff:ffff 2002::-2002:ffff:ffff:ffff:ffff:ffff:ffff:ffff
fc00::-fdff:ffff:ffff:ffff:ffff:ffff:ffff:ffff fe80::-febf:ffff:ffff:ffff:ffff:ffff:ffff:ffff`.split(/\s+/);

const relay = `# Call relay (coturn 4.19). It passes on sound and picture that only the two callers can decrypt.
# Do not edit: every update writes this file again.
listening-port=3478
min-port=49160
max-port=49260
realm=${domain}
${externalIp ? `external-ip=${externalIp}\n` : ''}use-auth-secret
static-auth-secret=${secrets.turn}
fingerprint
no-tls
no-tcp-relay
no-multicast-peers
stale-nonce=600
max-allocate-lifetime=3600
unauthorized-ratelimit
user-quota=12
total-quota=100
# Bytes per second: 400 kB for one stream, 12.5 MB for all together.
max-bps=400000
bps-capacity=12500000
${denied.map((range) => `denied-peer-ip=${range}`).join('\n')}
# Below "warning" it would record who called from which address, and when.
log-min-level=warning
log-file=stdout
simple-log
`;

// A new folder appears under its own name only when it is complete, so that an interrupted run leaves nothing half done.
const work = options.renew ? dir : `${dir}.new`;
if (!options.renew) {
  rmSync(work, { recursive: true, force: true });
  mkdirSync(work, { recursive: true, mode: 0o700 });
}
function write(file, text, mode = 0o600) {
  writeFileSync(join(work, `${file}.tmp`), text, { mode });
  renameSync(join(work, `${file}.tmp`), join(work, file));
}
if (!options.renew) {
  write('signing.key', `ed25519 a_${randomBytes(2).toString('hex')} ${randomBytes(32).toString('base64').replace(/=+$/, '')}\n`);
  write('admin.json', JSON.stringify({ server: `http://127.0.0.1:${port}`, name, sharedSecret: secrets.shared }, null, 2) + '\n');
}
write('homeserver.yaml', homeserver);
write('log.yaml', log);
if (domain) {
  write('secrets.json', JSON.stringify({ domain, externalIp, secrets }, null, 2) + '\n');
  write('.env', `DOMAIN=${domain}\nPOSTGRES_PASSWORD=${secrets.database}\n`);
  // Readable inside the container, which runs as another user. The folder around it stays closed.
  write('turnserver.conf', relay, 0o644);
}
if (options.renew) {
  console.log(`Configuration of ${name} written again.`);
} else {
  renameSync(work, dir);
  console.log(`Written to ${dir}
Server name: ${name}
Keep that folder safe and out of git. Next step: see server/README.md${domain ? ' and server/REFERENCE.md' : ''}.`);
}
