import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { collectionSchemas } from './schemas';

const md = (dir: string) => glob({ pattern: '**/[^_.]*.md', base: `./content/${dir}` });

export const collections = {
  research: defineCollection({ loader: md('research'), schema: collectionSchemas.research }),
  projects: defineCollection({ loader: md('projects'), schema: collectionSchemas.projects }),
  publications: defineCollection({ loader: md('publications'), schema: collectionSchemas.publications }),
  news: defineCollection({ loader: md('news'), schema: collectionSchemas.news }),
  notes: defineCollection({ loader: md('notes'), schema: collectionSchemas.notes }),
};
