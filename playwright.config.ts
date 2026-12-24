import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: process.env.CI ? 4 : '75%',
  timeout: 60_000,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? 'github' : 'list',
  use: { baseURL: 'http://localhost:4173/random-subway-trip/' },
  webServer: {
    command: 'npx vite preview --port 4173 --strictPort --base /random-subway-trip/',
    url: 'http://localhost:4173/random-subway-trip/',
  },
  projects: [
    { name: '안드로이드 390', use: { browserName: 'chromium', viewport: { width: 390, height: 844 } } },
    { name: '아이폰 주소창', use: { browserName: 'webkit', viewport: { width: 390, height: 664 }, isMobile: true, hasTouch: true } },
    { name: '작은 폰 360', use: { browserName: 'chromium', viewport: { width: 360, height: 560 } }, grep: /가볍게:|시간 메뉴:|출발역:|그림이|버튼은/ },
  ],
});
