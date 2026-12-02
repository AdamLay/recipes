// @ts-check
import { defineConfig } from 'astro/config';
import node from '@astrojs/node';
import tailwindcss from '@tailwindcss/vite';

// Tailwind 4 uses its own Vite plugin; the old @astrojs/tailwind integration is for v3.
export default defineConfig({
  output: 'server',
  // The node adapter needs an explicit mode in v11; standalone = it starts its own HTTP server.
  adapter: node({ mode: 'standalone' }),
  security: {
    // The app runs behind a reverse proxy at recipes.home.arpa. Allow that host so
    // Astro trusts the forwarded Host/X-Forwarded-Proto headers and derives
    // context.url from them — without this, the origin check compares the browser
    // Origin (http://recipes.home.arpa) against http://localhost:8080 and 403s POSTs.
    allowedDomains: [{ hostname: 'recipes.home.arpa' }],
  },
  vite: {
    plugins: [tailwindcss()],
  },
});
