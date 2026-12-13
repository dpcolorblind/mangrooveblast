// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { projects } from './src/data/site.ts';

// Project pages still marked `cooking: true` in src/data/site.ts stay out of the sitemap.
const cookingPaths = projects.filter((p) => p.cooking).map((p) => `/work/${p.slug}/`);

export default defineConfig({
  site: 'https://www.mangrooveblast.com',
  // Every URL ends in "/" (matches vercel.json "trailingSlash": true and the canonical tags).
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => !cookingPaths.some((path) => page.endsWith(path)),
    }),
  ],
});
