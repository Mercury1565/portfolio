#!/usr/bin/env node
// Builds the site for https://public.websites.umich.edu/~hermong/ and uploads it to your UMich web space.
//
// One-time setup (see README): run `make webspace` as described in the ITS guide so that
// ~/Public/html exists in your AFS home.
//
// Login: the `hermong@sftp.itd.umich.edu` you'll see is ssh's user@host format (uniqname at the
// server), not an email address. The password is your UMich (Kerberos) password. Nothing shows
// while you type it. If UMich asks for a second step, approve it in Okta Verify.
//
//   npm run deploy:umich            build + upload
//   npm run deploy:umich -- --dry   build only, print what would be uploaded
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const UNIQNAME = process.env.UMICH_UNIQNAME ?? 'hermong';
const HOST = process.env.UMICH_HOST ?? 'sftp.itd.umich.edu';
const REMOTE_DIR = process.env.UMICH_DIR ?? 'Public/html';
const OUT = 'dist-umich';
const PUBLIC_URL = process.env.UMICH_PUBLIC_URL ?? 'https://public.websites.umich.edu';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dry = process.argv.includes('--dry');

function run(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

console.log(`\n→ Building for ${PUBLIC_URL}/~${UNIQNAME}/\n`);
fs.rmSync(path.join(root, OUT), { recursive: true, force: true });
run(path.join(root, 'node_modules', '.bin', 'astro'), ['build'], {
  SITE_URL: PUBLIC_URL,
  SITE_BASE: `/~${UNIQNAME}`,
  SITE_OUT_DIR: `./${OUT}`,
});

const entries = fs.readdirSync(path.join(root, OUT)).map((e) => path.join(OUT, e));
if (dry) {
  console.log(`\nDry run: would upload to ${UNIQNAME}@${HOST}:${REMOTE_DIR}/\n  ${entries.join('\n  ')}`);
  process.exit(0);
}

console.log(`\n→ Uploading to ${UNIQNAME}@${HOST}:${REMOTE_DIR}/ (log in as ${UNIQNAME} with your UMich password; typing is hidden)\n`);
run('scp', ['-r', ...entries, `${UNIQNAME}@${HOST}:${REMOTE_DIR}/`]);
console.log(`\n✓ Done: ${PUBLIC_URL}/~${UNIQNAME}/\n`);
