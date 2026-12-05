import { cloudflareTest } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  plugins: [
    cloudflareTest({
      main: './worker/src/index.ts',
      miniflare: {
        compatibilityDate: '2026-11-29',
        d1Databases: ['DB'],
        kvNamespaces: ['PHOTOS'],
        bindings: {
          ALLOWED_ORIGINS: 'https://little-chapters-2026.pages.dev,http://127.0.0.1:5173',
          RECIPIENT_PASSPHRASE: 'test-recipient-passphrase',
          OWNER_PASSPHRASE: 'test-owner-passphrase',
          INVITE_TOKEN: 'test-invitation',
          SESSION_SECRET: 'a-synthetic-secret-for-isolated-worker-tests',
        },
      },
    }),
  ],
  test: {
    include: ['tests/worker.test.ts'],
  },
});
