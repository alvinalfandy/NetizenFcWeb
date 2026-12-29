import { defineConfig } from '@playwright/test';
// Tes berjalan di hasil build dengan header yang sama seperti Vercel. Jalankan `npm run build` lebih dulu.
// KERJA=3 npm test menjalankan tiga peramban sekaligus, untuk komputer dengan memori lega.
export default defineConfig({
  testDir: 'tests',
  timeout: 60_000,
  expect: { timeout: 8_000 },
  fullyParallel: true,
  workers: Number(process.env.KERJA ?? 1),
  reporter: [['list']],
  use: {
    baseURL: 'http://127.0.0.1:4322',
    channel: 'chrome',
    viewport: { width: 1280, height: 720 },
    acceptDownloads: true,
    launchOptions: { args: ['--ignore-gpu-blocklist', '--enable-gpu', '--mute-audio', ...(process.platform === 'win32' ? ['--use-angle=d3d11'] : [])] },
  },
  webServer: { command: 'npm run preview', url: 'http://127.0.0.1:4322/', reuseExistingServer: true },
});
