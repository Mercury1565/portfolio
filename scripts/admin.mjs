#!/usr/bin/env node
// Starts the content manager: the site preview (Astro, :4321) and the admin (Vite, :4322).
import { spawn, spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const bin = (name) => path.join(root, 'node_modules', '.bin', name);
const ADMIN_URL = 'http://localhost:4322/';

const children = [];
function start(label, color, cmd, args) {
  const child = spawn(cmd, args, { cwd: root, env: { ...process.env, FORCE_COLOR: '1' } });
  const tag = `\x1b[${color}m[${label}]\x1b[0m `;
  const pipe = (stream, out) =>
    stream.on('data', (buf) => out.write(buf.toString().split('\n').filter(Boolean).map((l) => tag + l).join('\n') + '\n'));
  pipe(child.stdout, process.stdout);
  pipe(child.stderr, process.stderr);
  child.on('exit', (code) => {
    if (code && !shuttingDown) {
      console.error(`${tag}exited with code ${code}`);
      shutdown(code);
    }
  });
  children.push(child);
  return child;
}

let shuttingDown = false;
function shutdown(code = 0) {
  shuttingDown = true;
  for (const c of children) c.kill('SIGTERM');
  // Some environments make `astro dev` detach into the background; stop it explicitly.
  spawnSync(bin('astro'), ['dev', 'stop'], { cwd: root, stdio: 'ignore' });
  process.exit(code);
}
process.on('SIGINT', () => shutdown(0));
process.on('SIGTERM', () => shutdown(0));

start('site', '36', bin('astro'), ['dev', '--port', '4321']);
const admin = start('admin', '35', bin('vite'), ['--config', 'admin/vite.config.ts']);

let opened = false;
admin.stdout.on('data', (buf) => {
  if (opened || !buf.toString().includes('4322')) return;
  opened = true;
  console.log(`\n  Site manager:  ${ADMIN_URL}\n  Site preview:  http://localhost:4321/portfolio/\n  Press Ctrl+C to stop.\n`);
  if (!process.argv.includes('--no-open') && process.platform === 'darwin') spawn('open', [ADMIN_URL]);
});
