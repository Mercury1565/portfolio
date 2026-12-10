import { getCollection, type CollectionEntry } from 'astro:content';
import { marked } from 'marked';
import profileJson from '../../content/profile.json';
import { profileSchema, type Profile } from '../schemas';

export const profile: Profile = profileSchema.parse(profileJson);

/** Prefix a site path with the deploy base (/portfolio or /~hermong). External URLs pass through. */
export function url(path = '/'): string {
  if (!path) return path;
  if (/^([a-z]+:|\/\/|#)/i.test(path)) return path;
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${base}${clean}`;
}

/** Inline Markdown (links, emphasis) → HTML, for short strings like bio paragraphs. */
export function inlineMd(text: string): string {
  return marked.parseInline(text, { async: false }) as string;
}

export function isExternal(href: string) {
  return /^https?:\/\//.test(href);
}

const monthYear = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });
const fullDate = new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
export const fmtMonth = (d: Date) => monthYear.format(d);
export const fmtDate = (d: Date) => fullDate.format(d);
export const isoDate = (d: Date) => d.toISOString().slice(0, 10);

const byOrder = <T extends { data: { order: number; title: string } }>(a: T, b: T) =>
  a.data.order - b.data.order || a.data.title.localeCompare(b.data.title);

export async function getResearch() {
  const all = (await getCollection('research')).sort(byOrder);
  return {
    current: all.filter((r) => r.data.status === 'current'),
    past: all.filter((r) => r.data.status === 'past'),
    all,
  };
}

export async function getProjects() {
  return (await getCollection('projects')).sort(byOrder);
}

const statusRank: Record<string, number> = {
  'in-preparation': 0,
  'under-review': 1,
  preprint: 2,
  accepted: 3,
  'to-appear': 3,
  published: 4,
};

export async function getPublications() {
  return (await getCollection('publications')).sort(
    (a, b) =>
      b.data.year - a.data.year ||
      (statusRank[a.data.status] ?? 9) - (statusRank[b.data.status] ?? 9) ||
      a.data.title.localeCompare(b.data.title),
  );
}

export function groupByYear(pubs: CollectionEntry<'publications'>[]) {
  const groups = new Map<number, CollectionEntry<'publications'>[]>();
  for (const p of pubs) {
    const list = groups.get(p.data.year) ?? [];
    list.push(p);
    groups.set(p.data.year, list);
  }
  return [...groups.entries()];
}

export async function getNews() {
  return (await getCollection('news')).sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}

export async function getNotes() {
  return (await getCollection('notes', (n) => import.meta.env.DEV || !n.data.draft)).sort(
    (a, b) => b.data.date.getTime() - a.data.date.getTime(),
  );
}

export const statusLabel: Record<string, string> = {
  published: 'Published',
  accepted: 'Accepted',
  'to-appear': 'To appear',
  preprint: 'Preprint',
  'under-review': 'Under review',
  'in-preparation': 'In preparation',
};

/** Normalize a name for comparison: lowercase, no punctuation or extra spaces. */
const norm = (s: string) => s.toLowerCase().replace(/[.,]/g, ' ').replace(/\s+/g, ' ').trim();
const myNames = new Set([profile.name, profile.fullName ?? '', ...profile.authorAliases].filter(Boolean).map(norm));
export const isMe = (author: string) => myNames.has(norm(author.replace(/\*/g, '')));

/** Section ids shown in the nav, in page order; empty sections drop out. */
export async function navSections() {
  const [pubs, news, notes] = await Promise.all([getPublications(), getNews(), getNotes()]);
  const items = [
    { id: 'about', label: 'About' },
    { id: 'research', label: 'Research' },
    ...(pubs.length ? [{ id: 'publications', label: 'Publications' }] : []),
    { id: 'projects', label: 'Projects' },
    ...(news.length ? [{ id: 'news', label: 'News' }] : []),
    { id: 'contact', label: 'Contact' },
  ];
  return { items, hasNotes: notes.length > 0 };
}

const socialLabels: Record<string, string> = {
  github: 'GitHub',
  linkedin: 'LinkedIn',
  scholar: 'Google Scholar',
  orcid: 'ORCID',
  x: 'X',
  bluesky: 'Bluesky',
};

/** Social profiles that have a URL, in a fixed order. */
export function socialLinks() {
  return Object.entries(socialLabels)
    .map(([key, label]) => ({ key, label, url: (profile.social as Record<string, string | undefined>)[key] }))
    .filter((s): s is { key: string; label: string; url: string } => !!s.url);
}
