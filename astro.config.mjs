// @ts-check
import { defineConfig } from 'astro/config';

// The same site is built for two hosts:
//   GitHub Pages (default)  https://mercury1565.github.io/portfolio/
//   UMich web space         https://public.websites.umich.edu/~hermong/(scripts/deploy-umich.mjs)
const site = process.env.SITE_URL ?? 'https://mercury1565.github.io';
const base = process.env.SITE_BASE ?? '/portfolio';

export default defineConfig({
  site,
  base,
  trailingSlash: 'ignore',
  outDir: process.env.SITE_OUT_DIR ?? './dist',
  build: { format: 'directory' },
  server: { port: 4321, host: 'localhost' },
  devToolbar: { enabled: false },
});
