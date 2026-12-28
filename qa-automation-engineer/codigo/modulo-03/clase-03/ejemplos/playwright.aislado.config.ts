import { defineConfig } from '@playwright/test';
import base from './playwright.config.ts';

export default defineConfig({ ...base, retries: 1, retryStrategy: 'isolated' });
