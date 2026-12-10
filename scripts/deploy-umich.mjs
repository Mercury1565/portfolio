#!/usr/bin/env node
// Builds the site for https://people.umich.edu/~hermong/ and uploads it to your UMich web space.
//
// One-time setup (see README): run `make webspace` as described in the ITS guide so that
// ~/Public/html exists in your AFS home. You'll be asked for your UMich password and Duo.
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

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dry = process.argv.includes('--dry');

function run(cmd, args, env = {}) {
  const r = spawnSync(cmd, args, { cwd: root, stdio: 'inherit', env: { ...process.env, ...env } });
  if (r.status !== 0) process.exit(r.status ?? 1);
}

console.log(`\n→ Building for https://people.umich.edu/~${UNIQNAME}/\n`);
fs.rmSync(path.join(root, OUT), { recursive: true, force: true });
run(path.join(root, 'node_modules', '.bin', 'astro'), ['build'], {
  SITE_URL: 'https://people.umich.edu',
  SITE_BASE: `/~${UNIQNAME}`,
  SITE_OUT_DIR: `./${OUT}`,
});

const entries = fs.readdirSync(path.join(root, OUT)).map((e) => path.join(OUT, e));
if (dry) {
  console.log(`\nDry run: would upload to ${UNIQNAME}@${HOST}:${REMOTE_DIR}/\n  ${entries.join('\n  ')}`);
  process.exit(0);
}

console.log(`\n→ Uploading to ${UNIQNAME}@${HOST}:${REMOTE_DIR}/ (you'll be asked for your password and Duo)\n`);
run('scp', ['-r', ...entries, `${UNIQNAME}@${HOST}:${REMOTE_DIR}/`]);
console.log(`\n✓ Done: https://people.umich.edu/~${UNIQNAME}/\n`);
