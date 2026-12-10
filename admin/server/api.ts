// Local API for the content manager. Runs inside the admin's Vite dev server
// (localhost only) and reads/writes the same files the public site is built from.
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import matter from 'gray-matter';
import { dump as yamlDump } from 'js-yaml';
import { profileSchema, collectionSchemas, type CollectionName } from '../../src/schemas';

const run = promisify(execFile);
export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const CONTENT = path.join(ROOT, 'content');
const PUBLIC = path.join(ROOT, 'public');
const UPLOADS = path.join(PUBLIC, 'uploads');
const PROFILE = path.join(CONTENT, 'profile.json');

const COLLECTIONS = Object.keys(collectionSchemas) as CollectionName[];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const UPLOAD_DIRS = new Set(['', 'projects', 'research', 'papers', 'notes', 'images']);
const MAX_UPLOAD = 25 * 1024 * 1024;

class HttpError extends Error {
  constructor(public status: number, message: string, public issues?: { path: string; message: string }[]) {
    super(message);
  }
}

// ---------- helpers ----------

/** Drop empty strings, empty objects and undefined so files stay tidy. Arrays are kept (even empty). */
function clean(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(clean).filter((v) => v !== undefined);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      const c = clean(v);
      if (c === undefined) continue;
      if (c && typeof c === 'object' && !Array.isArray(c) && Object.keys(c).length === 0) continue;
      out[k] = c;
    }
    return out;
  }
  if (typeof value === 'string') return value.trim() === '' ? undefined : value;
  return value;
}

/** YAML dates come back as Date objects; the forms want YYYY-MM-DD strings. */
function plainDates(data: Record<string, unknown>) {
  for (const [k, v] of Object.entries(data)) if (v instanceof Date) data[k] = v.toISOString().slice(0, 10);
  return data;
}

/** Turn validator messages into plain language for the forms. */
function friendly(message: string) {
  if (/received undefined/.test(message)) return 'This field is required';
  if (/expected date/i.test(message)) return 'Enter a valid date';
  if (/expected number/i.test(message)) return 'Enter a number';
  if (/email/i.test(message)) return 'Enter a valid email address';
  if (/>=1 characters|too small/i.test(message)) return 'This field is required';
  return message;
}

function issuesOf(error: { issues: { path: PropertyKey[]; message: string }[] }) {
  return error.issues.map((i) => ({ path: i.path.map(String).join('.'), message: friendly(i.message) }));
}

async function readBody(req: IncomingMessage, limit = 2 * 1024 * 1024): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > limit) throw new HttpError(413, `File is too large (limit ${Math.round(limit / 1024 / 1024)} MB)`);
    chunks.push(chunk as Buffer);
  }
  return Buffer.concat(chunks);
}

async function readJson<T = any>(req: IncomingMessage): Promise<T> {
  const raw = (await readBody(req)).toString('utf8');
  try {
    return JSON.parse(raw || '{}');
  } catch {
    throw new HttpError(400, 'Request body is not valid JSON');
  }
}

function send(res: ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function assertCollection(name: string): CollectionName {
  if (!COLLECTIONS.includes(name as CollectionName)) throw new HttpError(404, `Unknown collection "${name}"`);
  return name as CollectionName;
}
function assertSlug(slug: string) {
  if (!SLUG.test(slug)) throw new HttpError(400, 'The URL name may only use lowercase letters, numbers and dashes', [
    { path: 'slug', message: 'Use lowercase letters, numbers and dashes (e.g. my-new-project)' },
  ]);
  return slug;
}

// ---------- content ----------

async function readCollection(name: CollectionName) {
  const dir = path.join(CONTENT, name);
  await fs.mkdir(dir, { recursive: true });
  const files = (await fs.readdir(dir)).filter((f) => f.endsWith('.md') && !f.startsWith('_') && !f.startsWith('.'));
  const entries = await Promise.all(
    files.map(async (file) => {
      const raw = await fs.readFile(path.join(dir, file), 'utf8');
      const parsed = matter(raw);
      const stat = await fs.stat(path.join(dir, file));
      return {
        slug: file.replace(/\.md$/, ''),
        data: plainDates({ ...parsed.data }),
        body: parsed.content.replace(/^\n+/, ''),
        updated: stat.mtimeMs,
      };
    }),
  );
  return entries;
}

function toMarkdown(data: Record<string, unknown>, body: string) {
  const front = yamlDump(data, { lineWidth: 100, noRefs: true });
  const text = body.trim();
  return `---\n${front}---\n${text ? `\n${text}\n` : ''}`;
}

async function saveEntry(name: CollectionName, slug: string, input: { data: unknown; body?: string; previousSlug?: string }) {
  assertSlug(slug);
  const data = (clean(input.data) ?? {}) as Record<string, unknown>;
  const result = collectionSchemas[name].safeParse(data);
  if (!result.success) throw new HttpError(400, 'Some fields need attention', issuesOf(result.error));

  const dir = path.join(CONTENT, name);
  await fs.mkdir(dir, { recursive: true });
  const file = path.join(dir, `${slug}.md`);
  const prev = input.previousSlug && input.previousSlug !== slug ? assertSlug(input.previousSlug) : null;
  if (prev || !input.previousSlug) {
    // New entry or rename: never overwrite a different existing entry.
    const exists = await fs.stat(file).then(() => true, () => false);
    if (exists) throw new HttpError(409, `An entry named "${slug}" already exists`, [{ path: 'slug', message: 'Already taken' }]);
  }
  await fs.writeFile(file, toMarkdown(data, input.body ?? ''), 'utf8');
  if (prev) await fs.rm(path.join(dir, `${prev}.md`), { force: true });
  return { slug };
}

// ---------- uploads ----------

function safeName(name: string) {
  const ext = path.extname(name).toLowerCase().replace(/[^a-z0-9.]/g, '');
  const base = path
    .basename(name, path.extname(name))
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  if (!base) throw new HttpError(400, 'Invalid file name');
  return `${base}${ext}`;
}

function uploadPath(publicPath: string) {
  if (!publicPath.startsWith('/uploads/')) throw new HttpError(400, 'Only files under /uploads can be changed');
  const abs = path.resolve(PUBLIC, `.${publicPath}`);
  if (!abs.startsWith(UPLOADS + path.sep)) throw new HttpError(400, 'Invalid path');
  return abs;
}

async function listUploads() {
  const out: { path: string; size: number; updated: number }[] = [];
  async function walk(dir: string) {
    for (const ent of await fs.readdir(dir, { withFileTypes: true }).catch(() => [])) {
      if (ent.name.startsWith('.')) continue;
      const abs = path.join(dir, ent.name);
      if (ent.isDirectory()) await walk(abs);
      else {
        const st = await fs.stat(abs);
        out.push({ path: '/' + path.relative(PUBLIC, abs).split(path.sep).join('/'), size: st.size, updated: st.mtimeMs });
      }
    }
  }
  await walk(UPLOADS);
  return out.sort((a, b) => b.updated - a.updated);
}

// ---------- git ----------

async function git(...args: string[]) {
  try {
    const { stdout, stderr } = await run('git', args, { cwd: ROOT, maxBuffer: 10 * 1024 * 1024 });
    return { ok: true, out: (stdout + stderr).trim() };
  } catch (e: any) {
    return { ok: false, out: `${e.stdout ?? ''}${e.stderr ?? ''}`.trim() || String(e.message) };
  }
}

const TRACKED = ['content', 'public/uploads'];

async function gitStatus() {
  const branch = (await git('rev-parse', '--abbrev-ref', 'HEAD')).out;
  const status = await git('status', '--porcelain', '--untracked-files=all', '--', ...TRACKED);
  const changes = status.ok
    ? status.out
        .split('\n')
        .filter(Boolean)
        .map((line) => ({ code: line.slice(0, 2).trim(), file: line.slice(3) }))
    : [];
  const ahead = await git('rev-list', '--count', '@{u}..HEAD');
  return { branch, changes, unpushed: ahead.ok ? Number(ahead.out) || 0 : null };
}

async function publish(message: string) {
  const log: string[] = [];
  const step = async (...args: string[]) => {
    const r = await git(...args);
    log.push(`$ git ${args.join(' ')}`, r.out);
    return r;
  };
  await step('add', '--all', '--', ...TRACKED);
  const staged = await git('diff', '--cached', '--name-only', '--', ...TRACKED);
  if (staged.out) {
    // Commit exactly the content files that were staged, nothing else you may have staged by hand.
    const files = staged.out.split('\n').filter(Boolean);
    const commit = await step('commit', '-m', message || 'Update site content', '--', ...files);
    if (!commit.ok) return { ok: false, log: log.join('\n') };
  } else {
    log.push('No new content changes to commit.');
  }
  const branch = (await git('rev-parse', '--abbrev-ref', 'HEAD')).out;
  const push = await step('push', 'origin', branch);
  return { ok: push.ok, log: log.join('\n') };
}

// ---------- GitHub import ----------

async function githubImport(url: string) {
  const m = /github\.com\/([\w.-]+)\/([\w.-]+?)(?:\.git)?(?:[/?#]|$)/i.exec(url);
  if (!m) throw new HttpError(400, 'That does not look like a GitHub repository URL');
  const [, owner, repo] = m;
  const headers = { Accept: 'application/vnd.github+json', 'User-Agent': 'portfolio-admin' };
  const r = await fetch(`https://api.github.com/repos/${owner}/${repo}`, { headers });
  if (!r.ok) throw new HttpError(r.status === 404 ? 404 : 502, r.status === 404 ? 'Repository not found (is it public?)' : `GitHub said ${r.status}`);
  const info: any = await r.json();
  const langs: Record<string, number> = await fetch(info.languages_url, { headers }).then((x) => (x.ok ? x.json() : {}), () => ({}));
  const topLangs = Object.entries(langs).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k]) => k);
  return {
    title: info.name,
    summary: info.description ?? '',
    tech: [...new Set([...topLangs, ...(info.topics ?? []).slice(0, 4)])],
    repo: info.html_url,
    demo: info.homepage || '',
    year: String(new Date(info.pushed_at ?? info.created_at).getFullYear()),
    stars: info.stargazers_count,
  };
}

// ---------- router ----------

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  const method = req.method ?? 'GET';

  // Guard against other websites calling this local API: browsers cannot send
  // this custom header cross-origin without a CORS preflight, which we never approve.
  if (req.headers['x-portfolio-admin'] !== '1') throw new HttpError(403, 'Forbidden');
  const origin = req.headers.origin;
  if (origin && !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) throw new HttpError(403, 'Forbidden origin');

  const [head, a, b] = parts;

  if (head === 'state' && method === 'GET') {
    const profile = JSON.parse(await fs.readFile(PROFILE, 'utf8'));
    const collections = Object.fromEntries(await Promise.all(COLLECTIONS.map(async (c) => [c, await readCollection(c)])));
    return send(res, 200, { profile, collections, uploads: await listUploads(), git: await gitStatus() });
  }

  if (head === 'profile' && method === 'PUT') {
    const input = clean(await readJson(req)) as Record<string, unknown>;
    const result = profileSchema.safeParse(input);
    if (!result.success) throw new HttpError(400, 'Some fields need attention', issuesOf(result.error));
    await fs.writeFile(PROFILE, JSON.stringify(input, null, 2) + '\n', 'utf8');
    return send(res, 200, { ok: true });
  }

  if (head === 'entries' && a && b) {
    const name = assertCollection(a);
    if (method === 'PUT') return send(res, 200, await saveEntry(name, b, await readJson(req)));
    if (method === 'DELETE') {
      await fs.rm(path.join(CONTENT, name, `${assertSlug(b)}.md`), { force: true });
      return send(res, 200, { ok: true });
    }
  }

  if (head === 'upload') {
    if (method === 'POST') {
      const dir = url.searchParams.get('dir') ?? '';
      if (!UPLOAD_DIRS.has(dir)) throw new HttpError(400, 'Unknown upload folder');
      const name = safeName(url.searchParams.get('name') ?? '');
      const data = await readBody(req, MAX_UPLOAD);
      if (!data.length) throw new HttpError(400, 'Empty file');
      const target = path.join(UPLOADS, dir, name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, data);
      return send(res, 200, { path: '/' + path.relative(PUBLIC, target).split(path.sep).join('/') });
    }
    if (method === 'DELETE') {
      await fs.rm(uploadPath(url.searchParams.get('path') ?? ''), { force: true });
      return send(res, 200, { ok: true });
    }
  }

  if (head === 'github' && method === 'POST') {
    const { url: repoUrl } = await readJson<{ url: string }>(req);
    return send(res, 200, await githubImport(repoUrl ?? ''));
  }

  if (head === 'git' && method === 'GET') return send(res, 200, await gitStatus());
  if (head === 'publish' && method === 'POST') {
    const { message } = await readJson<{ message?: string }>(req);
    return send(res, 200, await publish((message ?? '').slice(0, 200)));
  }

  throw new HttpError(404, 'Not found');
}

export function contentApi(): Plugin {
  return {
    name: 'portfolio-content-api',
    configureServer(server) {
      server.middlewares.use('/api', (req, res) => {
        handle(req, res).catch((e: unknown) => {
          if (e instanceof HttpError) return send(res, e.status, { error: e.message, issues: e.issues ?? [] });
          console.error(e);
          send(res, 500, { error: e instanceof Error ? e.message : 'Unexpected error' });
        });
      });
    },
  };
}
