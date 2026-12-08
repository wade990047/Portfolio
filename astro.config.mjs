import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import { prepareAssets } from './scripts/prepare.mjs';

prepareAssets();

export default defineConfig({
  site: 'https://wade990047.github.io',
  base: '/Portfolio',
  output: 'static',
  outDir: './_site-build',
  publicDir: './_public-build',
  integrations: [react(), {
    name: 'legacy-html-development-routes',
    hooks: {'astro:server:setup': ({server}) => {
      server.middlewares.use((req, _res, next) => {
        if (req.url) req.url = req.url.replace(/^(\/Portfolio\/pages\/(?:works|work|about|partners))\.html(?=\?|$)/, '$1/');
        next();
      });
    }},
  }],
  devToolbar: { enabled: false },
});
