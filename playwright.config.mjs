import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: 'tests/e2e',
  reporter: [['list']],
  use: { baseURL: process.env.BASE_URL ?? 'http://127.0.0.1:4173' },
  // BASE_URL=<lien public> : vérifie le site déployé, sans serveur local.
  webServer: process.env.BASE_URL ? undefined : { command: 'node scripts/serve.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
  projects: [
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
    { name: 'bureau', use: { viewport: { width: 1440, height: 900 } } },
  ],
});
