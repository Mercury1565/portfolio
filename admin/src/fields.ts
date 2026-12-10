// Form definitions for every content type. The site's schemas (src/schemas.ts) are the
// source of truth for validation; these only describe how each field is edited.

export type Field = {
  key: string;
  label: string;
  kind:
    | 'text' | 'url' | 'email' | 'textarea' | 'number' | 'select' | 'checkbox' | 'date'
    | 'tags' | 'lines' | 'paragraphs' | 'links' | 'image' | 'file' | 'group' | 'list';
  help?: string;
  placeholder?: string;
  required?: boolean;
  options?: { value: string; label: string }[];
  /** group / list: sub-fields */
  fields?: Field[];
  /** list: how to label each row */
  itemTitle?: (item: any) => string;
  /** image / file / links: upload folder and fixed name */
  uploadDir?: string;
  fixedName?: string;
  accept?: string;
  rows?: number;
  wide?: boolean;
};

export type Section = { title: string; description?: string; fields: Field[] };

export const profileSections: Section[] = [
  {
    title: 'Basics',
    fields: [
      { key: 'name', label: 'Display name', kind: 'text', required: true },
      { key: 'fullName', label: 'Full name', kind: 'text', help: 'Used in search results and metadata.' },
      { key: 'title', label: 'Title', kind: 'text', required: true, placeholder: 'Ph.D. Student' },
      { key: 'department', label: 'Department', kind: 'text', required: true },
      { key: 'university', label: 'University', kind: 'text', required: true },
      { key: 'email', label: 'Email', kind: 'email', required: true },
      { key: 'location', label: 'Location', kind: 'text' },
      { key: 'office', label: 'Office', kind: 'text', placeholder: 'e.g. Beyster Building, Room 4xxx' },
    ],
  },
  {
    title: 'Headline',
    description: 'The one sentence under your name at the top of the site.',
    fields: [{ key: 'tagline', label: 'Research statement', kind: 'textarea', rows: 2, required: true, wide: true }],
  },
  {
    title: 'Photo & CV',
    fields: [
      { key: 'photo', label: 'Profile photo', kind: 'image', fixedName: 'headshot', help: 'A square or portrait photo works best (at least 800px).' },
      { key: 'photoAlt', label: 'Photo description', kind: 'text', help: 'Read aloud by screen readers.' },
      { key: 'cv', label: 'CV (PDF)', kind: 'file', fixedName: 'cv.pdf', accept: 'application/pdf', help: 'Uploading replaces the old CV. Your CV link (/cv) never changes.' },
      { key: 'cvUpdated', label: 'CV last updated', kind: 'text', placeholder: 'Dec 2026', help: 'Filled in automatically when you upload.' },
    ],
  },
  {
    title: 'About me',
    description: 'One to two paragraphs. Links: [text](https://…), emphasis: *text*.',
    fields: [{ key: 'bio', label: 'Paragraphs', kind: 'paragraphs', wide: true }],
  },
  {
    title: 'Advisor & lab',
    fields: [
      { key: 'advisor', label: 'Advisor', kind: 'group', fields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'url', label: 'Website', kind: 'url' },
      ] },
      { key: 'lab', label: 'Lab', kind: 'group', fields: [
        { key: 'name', label: 'Name', kind: 'text' },
        { key: 'url', label: 'Website', kind: 'url' },
      ] },
    ],
  },
  {
    title: 'Profiles & links',
    description: 'Leave blank to hide. Icons appear on the site automatically.',
    fields: [
      { key: 'social', label: '', kind: 'group', wide: true, fields: [
        { key: 'github', label: 'GitHub', kind: 'url', placeholder: 'https://github.com/…' },
        { key: 'linkedin', label: 'LinkedIn', kind: 'url', placeholder: 'https://www.linkedin.com/in/…' },
        { key: 'scholar', label: 'Google Scholar', kind: 'url', placeholder: 'https://scholar.google.com/citations?user=…' },
        { key: 'orcid', label: 'ORCID', kind: 'url', placeholder: 'https://orcid.org/0000-…' },
        { key: 'x', label: 'X / Twitter', kind: 'url', placeholder: 'https://x.com/…' },
        { key: 'bluesky', label: 'Bluesky', kind: 'url', placeholder: 'https://bsky.app/profile/…' },
      ] },
    ],
  },
  {
    title: 'Education',
    fields: [
      { key: 'education', label: '', kind: 'list', wide: true, itemTitle: (e) => e.degree || 'New degree', fields: [
        { key: 'degree', label: 'Degree', kind: 'text' },
        { key: 'school', label: 'School', kind: 'text' },
        { key: 'period', label: 'Period', kind: 'text', placeholder: '2026 – present' },
        { key: 'note', label: 'Note', kind: 'text' },
      ] },
    ],
  },
  {
    title: 'Experience',
    fields: [
      { key: 'experience', label: '', kind: 'list', wide: true, itemTitle: (e) => [e.role, e.org].filter(Boolean).join(' · ') || 'New position', fields: [
        { key: 'role', label: 'Role', kind: 'text' },
        { key: 'org', label: 'Organization', kind: 'text' },
        { key: 'url', label: 'Organization website', kind: 'url' },
        { key: 'period', label: 'Period', kind: 'text', placeholder: 'Jan 2026 – Jul 2026' },
        { key: 'location', label: 'Location', kind: 'text' },
        { key: 'summary', label: 'One-line summary', kind: 'textarea', rows: 2 },
      ] },
    ],
  },
  {
    title: 'Outside the lab',
    fields: [
      { key: 'interests', label: '', kind: 'list', wide: true, itemTitle: (e) => e.title || 'New interest', fields: [
        { key: 'title', label: 'Title', kind: 'text' },
        { key: 'icon', label: 'Icon', kind: 'select', options: ['soccer', 'film', 'music', 'book', 'code', 'travel', 'camera', 'star'].map((v) => ({ value: v, label: v })) },
        { key: 'text', label: 'Text', kind: 'textarea', rows: 2 },
      ] },
    ],
  },
  {
    title: 'Search & sharing',
    fields: [
      { key: 'seoDescription', label: 'Search description', kind: 'textarea', rows: 3, wide: true, help: 'Shown by Google and in link previews. Aim for about 160 characters.' },
      { key: 'authorAliases', label: 'Other spellings of your name', kind: 'lines', rows: 4, wide: true, help: 'One per line. These are bolded in publication author lists.' },
    ],
  },
];

const linkHelp = 'Paste a URL, or upload a file (PDF, slides, poster) to host it on the site.';

export type CollectionConfig = {
  name: string;
  label: string;
  singular: string;
  description: string;
  fields: Field[];
  body?: { label: string; help?: string; rows?: number };
  defaults: () => Record<string, any>;
  titleOf: (data: Record<string, any>, body: string) => string;
  subtitleOf?: (data: Record<string, any>) => string;
  slugOf: (data: Record<string, any>, body: string) => string;
  previewPath: (slug: string) => string;
  sort: (a: { data: any }, b: { data: any }) => number;
  githubImport?: 'project' | 'research';
  bibtexImport?: boolean;
  uploadDir: string;
};

export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '');

const today = () => new Date().toISOString().slice(0, 10);
const byOrder = (a: { data: any }, b: { data: any }) => (a.data.order ?? 100) - (b.data.order ?? 100);
const byDateDesc = (a: { data: any }, b: { data: any }) => String(b.data.date).localeCompare(String(a.data.date));

export const collections: CollectionConfig[] = [
  {
    name: 'research',
    label: 'Research',
    singular: 'research project',
    description: 'Current and past research projects. The summary paragraph appears on the home page; the body is the project page.',
    uploadDir: 'research',
    githubImport: 'research',
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true, wide: true },
      { key: 'summary', label: 'Summary paragraph', kind: 'textarea', rows: 6, required: true, wide: true },
      { key: 'status', label: 'Status', kind: 'select', options: [{ value: 'current', label: 'Ongoing' }, { value: 'past', label: 'Earlier work' }] },
      { key: 'period', label: 'Period', kind: 'text', placeholder: '2026 – present' },
      { key: 'order', label: 'Order', kind: 'number', help: 'Lower numbers appear first.' },
      { key: 'tags', label: 'Topics', kind: 'tags', help: 'Comma separated.' },
      { key: 'links', label: 'Links', kind: 'links', uploadDir: 'research', help: linkHelp, wide: true },
      { key: 'image', label: 'Image (optional)', kind: 'image', uploadDir: 'research' },
      { key: 'imageAlt', label: 'Image description', kind: 'text' },
    ],
    body: { label: 'Project page', help: 'Markdown. Use ## for headings, **bold**, - lists, and [links](https://…).', rows: 18 },
    defaults: () => ({ title: '', summary: '', status: 'current', period: `${new Date().getFullYear()} – present`, order: 10, tags: [], links: [] }),
    titleOf: (d) => d.title || 'Untitled',
    subtitleOf: (d) => `${d.status === 'past' ? 'Earlier work' : 'Ongoing'}${d.period ? ` · ${d.period}` : ''}`,
    slugOf: (d) => slugify(d.title ?? ''),
    previewPath: (slug) => `/research/${slug}/`,
    sort: byOrder,
  },
  {
    name: 'publications',
    label: 'Publications',
    singular: 'publication',
    description: 'Papers, preprints and theses. The Publications section appears on the site as soon as there is one.',
    uploadDir: 'papers',
    bibtexImport: true,
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true, wide: true },
      { key: 'authors', label: 'Authors', kind: 'lines', rows: 4, required: true, help: 'One per line, in order. Your name is bolded automatically.' },
      { key: 'venue', label: 'Venue', kind: 'text', required: true, placeholder: 'IEEE/ACM International Symposium on Microarchitecture (MICRO)' },
      { key: 'venueShort', label: 'Short venue', kind: 'text', placeholder: "MICRO '26" },
      { key: 'year', label: 'Year', kind: 'number', required: true },
      { key: 'status', label: 'Status', kind: 'select', options: [
        { value: 'published', label: 'Published' },
        { value: 'accepted', label: 'Accepted' },
        { value: 'to-appear', label: 'To appear' },
        { value: 'preprint', label: 'Preprint' },
        { value: 'under-review', label: 'Under review' },
        { value: 'in-preparation', label: 'In preparation' },
      ] },
      { key: 'type', label: 'Type', kind: 'select', options: ['conference', 'journal', 'workshop', 'preprint', 'thesis', 'talk', 'other'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) })) },
      { key: 'links', label: 'Links', kind: 'links', uploadDir: 'papers', help: 'e.g. PDF, arXiv, Code, Slides, Video. ' + linkHelp, wide: true },
      { key: 'doi', label: 'DOI', kind: 'text', placeholder: '10.1145/…' },
      { key: 'award', label: 'Award', kind: 'text', placeholder: 'Best Paper Award' },
      { key: 'selected', label: 'Highlight as a selected paper', kind: 'checkbox' },
      { key: 'bibtex', label: 'BibTeX', kind: 'textarea', rows: 7, wide: true, help: 'Visitors can copy this with one click.' },
    ],
    body: { label: 'Abstract (optional)', rows: 6 },
    defaults: () => ({ title: '', authors: [], venue: '', year: new Date().getFullYear(), status: 'accepted', type: 'conference', links: [] }),
    titleOf: (d) => d.title || 'Untitled',
    subtitleOf: (d) => [d.venueShort || d.venue, d.year, d.status && d.status !== 'published' ? d.status.replace('-', ' ') : ''].filter(Boolean).join(' · '),
    slugOf: (d) => slugify(`${d.year ?? ''} ${(d.title ?? '').split(/\s+/).slice(0, 6).join(' ')}`),
    previewPath: () => '/publications/',
    sort: (a, b) => (b.data.year ?? 0) - (a.data.year ?? 0),
  },
  {
    name: 'projects',
    label: 'Projects',
    singular: 'project',
    description: 'Engineering and personal projects. Paste a GitHub link to fill in the details.',
    uploadDir: 'projects',
    githubImport: 'project',
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true },
      { key: 'year', label: 'Year', kind: 'text' },
      { key: 'summary', label: 'Summary', kind: 'textarea', rows: 4, required: true, wide: true },
      { key: 'tech', label: 'Technologies', kind: 'tags', help: 'Comma separated.', wide: true },
      { key: 'repo', label: 'Code URL', kind: 'url' },
      { key: 'demo', label: 'Live demo URL', kind: 'url' },
      { key: 'image', label: 'Cover image', kind: 'image', uploadDir: 'projects', help: 'A screenshot works well (16:9-ish). Without one, a typographic cover is used.' },
      { key: 'imageAlt', label: 'Image description', kind: 'text' },
      { key: 'order', label: 'Order', kind: 'number', help: 'Lower numbers appear first.' },
      { key: 'featured', label: 'Show on the home page', kind: 'checkbox' },
    ],
    body: { label: 'Project page', help: 'Markdown. Details, features, what you learned.', rows: 14 },
    defaults: () => ({ title: '', summary: '', tech: [], featured: true, order: 10, year: String(new Date().getFullYear()) }),
    titleOf: (d) => d.title || 'Untitled',
    subtitleOf: (d) => [d.year, (d.tech ?? []).slice(0, 3).join(', '), d.featured === false ? 'hidden' : ''].filter(Boolean).join(' · '),
    slugOf: (d) => slugify(d.title ?? ''),
    previewPath: (slug) => `/projects/${slug}/`,
    sort: byOrder,
  },
  {
    name: 'news',
    label: 'News',
    singular: 'news item',
    description: 'Short dated updates: papers, talks, awards, internships. The five newest appear on the home page.',
    uploadDir: '',
    fields: [{ key: 'date', label: 'Date', kind: 'date', required: true }],
    body: { label: 'Text', help: 'One or two sentences. **bold** and [links](https://…) work.', rows: 4 },
    defaults: () => ({ date: today() }),
    titleOf: (_d, body) => body.replace(/[*_[\]]|\(https?:[^)]*\)/g, '').trim().slice(0, 90) || 'Empty news item',
    subtitleOf: (d) => String(d.date ?? ''),
    slugOf: (d, body) => slugify(`${String(d.date ?? today()).slice(0, 7)} ${body.replace(/\(https?:[^)]*\)/g, '').split(/\s+/).slice(0, 5).join(' ')}`),
    previewPath: () => '/#news',
    sort: byDateDesc,
  },
  {
    name: 'notes',
    label: 'Notes',
    singular: 'note',
    description: 'Optional blog posts. A "Notes" link appears in the menu once there is a published note.',
    uploadDir: 'notes',
    fields: [
      { key: 'title', label: 'Title', kind: 'text', required: true, wide: true },
      { key: 'date', label: 'Date', kind: 'date', required: true },
      { key: 'draft', label: 'Draft (hidden on the live site)', kind: 'checkbox' },
      { key: 'summary', label: 'Summary', kind: 'textarea', rows: 2, wide: true },
      { key: 'tags', label: 'Tags', kind: 'tags', wide: true },
    ],
    body: { label: 'Post', help: 'Markdown.', rows: 22 },
    defaults: () => ({ title: '', date: today(), draft: true, tags: [] }),
    titleOf: (d) => d.title || 'Untitled',
    subtitleOf: (d) => `${d.date ?? ''}${d.draft ? ' · Draft' : ''}`,
    slugOf: (d) => slugify(d.title ?? ''),
    previewPath: (slug) => `/notes/${slug}/`,
    sort: byDateDesc,
  },
];
