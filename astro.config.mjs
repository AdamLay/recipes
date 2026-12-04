// @ts-check
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'astro/config';

// Tailwind 4 uses its own Vite plugin; the old @astrojs/tailwind integration is for v3.
export default defineConfig({
  output: 'server',
  // The node adapter needs an explicit mode in v11; standalone = it starts its own HTTP server.
  adapter: node({ mode: 'standalone' }),
  security: {
    // Allow ALL domains
    allowedDomains: [{  }],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
