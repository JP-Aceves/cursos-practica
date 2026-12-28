import { defineConfig, devices } from '@playwright/test';
import base from './playwright.config.ts';

export default defineConfig({
  ...base,
  projects: [
    ...(base.projects ?? []),
    { name: 'firefox', use: { ...devices['Desktop Firefox'], storageState: 'playwright/.auth/ana.json' }, dependencies: ['setup'], default: false },
    { name: 'webkit', use: { ...devices['Desktop Safari'], storageState: 'playwright/.auth/ana.json' }, dependencies: ['setup'], default: false },
  ],
});
