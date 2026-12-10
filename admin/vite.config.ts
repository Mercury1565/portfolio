import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { contentApi, ROOT } from './server/api';

export default defineConfig({
  root: path.join(ROOT, 'admin'),
  // Serve the site's public/ folder so uploaded images preview in the admin.
  publicDir: path.join(ROOT, 'public'),
  plugins: [react(), contentApi()],
  server: {
    port: 4322,
    strictPort: true,
    host: 'localhost',
    // Saving content must not reload the admin and wipe what you're typing.
    watch: { ignored: ['**/content/**', '**/public/**', '**/dist/**', '**/.astro/**'] },
  },
  define: {
    __SITE_PREVIEW__: JSON.stringify(process.env.SITE_PREVIEW ?? 'http://localhost:4321/portfolio'),
    __SITE_LIVE__: JSON.stringify('https://mercury1565.github.io/portfolio/'),
  },
});
