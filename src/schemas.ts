// Content schemas, shared by the public site (content collections) and the admin
// (validates before it writes a file). Change a field here and both follow.
import { z } from 'astro/zod';

/** A labelled link, e.g. { label: "Code", url: "https://github.com/..." }. */
export const link = z.object({
  label: z.string().min(1, 'Label is required'),
  url: z.string().min(1, 'URL is required'),
});

const optionalText = z.string().optional();
/** Text that may be typed as a bare number in YAML (e.g. a year). */
const looseText = z.union([z.string(), z.number()]).transform(String).optional();

export const profileSchema = z.object({
  name: z.string().min(1),
  fullName: optionalText,
  /** Other spellings of your name in author lists; they are bolded on the site. */
  authorAliases: z.array(z.string()).default([]),
  title: z.string().min(1),
  department: z.string().min(1),
  university: z.string().min(1),
  /** One-line research statement shown under your name. */
  tagline: z.string().min(1),
  /** About-me paragraphs. Inline Markdown (links, *emphasis*) is allowed. */
  bio: z.array(z.string()).min(1),
  email: z.email(),
  location: optionalText,
  office: optionalText,
  /** Path under /public, e.g. "/uploads/headshot.jpg". */
  photo: optionalText,
  photoAlt: optionalText,
  /** Path under /public, e.g. "/uploads/cv.pdf". */
  cv: optionalText,
  cvUpdated: optionalText,
  advisor: z.object({ name: z.string(), url: optionalText }).optional(),
  lab: z.object({ name: z.string(), url: optionalText }).optional(),
  social: z
    .object({
      github: optionalText,
      linkedin: optionalText,
      scholar: optionalText,
      orcid: optionalText,
      x: optionalText,
      bluesky: optionalText,
    })
    .default({}),
  education: z
    .array(
      z.object({
        degree: z.string(),
        school: z.string(),
        period: z.string(),
        note: optionalText,
      }),
    )
    .default([]),
  experience: z
    .array(
      z.object({
        role: z.string(),
        org: z.string(),
        url: optionalText,
        period: z.string(),
        location: optionalText,
        summary: optionalText,
      }),
    )
    .default([]),
  interests: z
    .array(
      z.object({
        title: z.string(),
        text: z.string(),
        icon: z.enum(['soccer', 'film', 'music', 'book', 'code', 'travel', 'camera', 'star']).default('star'),
      }),
    )
    .default([]),
  /** Short description for search engines and link previews. */
  seoDescription: optionalText,
});

export const researchSchema = z.object({
  title: z.string().min(1),
  /** One paragraph, shown on the home page card. */
  summary: z.string().min(1),
  status: z.enum(['current', 'past']).default('current'),
  period: looseText,
  order: z.number().default(100),
  tags: z.array(z.string()).default([]),
  links: z.array(link).default([]),
  image: optionalText,
  imageAlt: optionalText,
});

export const projectSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  tech: z.array(z.string()).default([]),
  repo: optionalText,
  demo: optionalText,
  image: optionalText,
  imageAlt: optionalText,
  year: looseText,
  featured: z.boolean().default(true),
  order: z.number().default(100),
});

export const publicationStatus = [
  'published',
  'accepted',
  'to-appear',
  'preprint',
  'under-review',
  'in-preparation',
] as const;

export const publicationSchema = z.object({
  title: z.string().min(1),
  authors: z.array(z.string()).min(1),
  venue: z.string().min(1),
  venueShort: optionalText,
  year: z.coerce.number().int(),
  status: z.enum(publicationStatus).default('published'),
  type: z.enum(['conference', 'journal', 'workshop', 'preprint', 'thesis', 'talk', 'other']).default('conference'),
  links: z.array(link).default([]),
  doi: optionalText,
  award: optionalText,
  bibtex: optionalText,
  selected: z.boolean().default(false),
});

export const newsSchema = z.object({
  date: z.coerce.date(),
});

export const noteSchema = z.object({
  title: z.string().min(1),
  date: z.coerce.date(),
  summary: optionalText,
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
});

export type Profile = z.infer<typeof profileSchema>;

/** Collections stored as Markdown files under content/<name>/. */
export const collectionSchemas = {
  research: researchSchema,
  projects: projectSchema,
  publications: publicationSchema,
  news: newsSchema,
  notes: noteSchema,
} as const;

export type CollectionName = keyof typeof collectionSchemas;
