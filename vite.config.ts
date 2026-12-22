import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';

/**
 * The production CSP (`default-src 'self'`) is kept strict. The dev server injects
 * <style> tags and uses a websocket for HMR, so relax the policy for `vite` (serve) only.
 */
function devCsp(): Plugin {
  return {
    name: 'dev-csp',
    apply: 'serve',
    transformIndexHtml(html) {
      return html.replace(
        "content=\"default-src 'self'\"",
        "content=\"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self' ws: wss:\"",
      );
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [devCsp()],
  build: { target: 'es2022', sourcemap: false },
  test: {
    include: ['tests/**/*.test.ts'],
    environment: 'node',
  },
});
