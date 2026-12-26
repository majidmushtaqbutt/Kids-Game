import { defineConfig } from 'vite';

// Using relative base './' so the built site works smoothly on
// GitHub Pages subpaths (https://<user>.github.io/<repo>/) and root domains alike.
export default defineConfig({
  base: './',
  build: {
    outDir: 'dist',
    sourcemap: true,
    target: 'es2022',
  },
  server: {
    port: 5173,
    open: false,
  },
});
