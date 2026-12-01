// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// Tailwind 4 uses its own Vite plugin; the old @astrojs/tailwind integration is for v3.
export default defineConfig({
  output: 'server',
  // The node adapter needs an explicit mode in v11; standalone = it starts its own HTTP server.
  adapter: node({ mode: 'standalone' }),
  vite: {
    plugins: [tailwindcss()],
  },
});
