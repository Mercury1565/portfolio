export type Issue = { path: string; message: string };
export class ApiError extends Error {
  constructor(message: string, public issues: Issue[] = []) {
    super(message);
  }
}

async function call<T>(method: string, url: string, body?: unknown, raw = false): Promise<T> {
  const res = await fetch(`/api/${url}`, {
    method,
    headers: {
      'X-Portfolio-Admin': '1',
      ...(body !== undefined && !raw ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body === undefined ? undefined : raw ? (body as BodyInit) : JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, data.issues ?? []);
  return data as T;
}

export type Entry = { slug: string; data: Record<string, any>; body: string; updated: number };
export type Upload = { path: string; size: number; updated: number };
export type GitStatus = { branch: string; changes: { code: string; file: string }[]; unpushed: number | null };
export type State = {
  profile: Record<string, any>;
  collections: Record<string, Entry[]>;
  uploads: Upload[];
  git: GitStatus;
};

export const api = {
  state: () => call<State>('GET', 'state'),
  saveProfile: (profile: unknown) => call('PUT', 'profile', profile),
  saveEntry: (collection: string, slug: string, payload: { data: unknown; body: string; previousSlug?: string }) =>
    call<{ slug: string }>('PUT', `entries/${collection}/${encodeURIComponent(slug)}`, payload),
  deleteEntry: (collection: string, slug: string) => call('DELETE', `entries/${collection}/${encodeURIComponent(slug)}`),
  upload: (file: File, dir = '', name = file.name) =>
    call<{ path: string }>('POST', `upload?dir=${encodeURIComponent(dir)}&name=${encodeURIComponent(name)}`, file, true),
  deleteUpload: (path: string) => call('DELETE', `upload?path=${encodeURIComponent(path)}`),
  github: (url: string) =>
    call<{ title: string; summary: string; tech: string[]; repo: string; demo: string; year: string }>('POST', 'github', { url }),
  git: () => call<GitStatus>('GET', 'git'),
  publish: (message: string) => call<{ ok: boolean; log: string }>('POST', 'publish', { message }),
};
