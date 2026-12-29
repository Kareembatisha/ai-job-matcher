import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    globals: true,
    root: './',
    include: ['test/**/*.spec.ts'],
    // Tests must never depend on (or spend) a real key from the developer's shell.
    env: {
      OPENAI_API_KEY: '',
      OPENAI_MODEL: '',
      OPENAI_BASE_URL: '',
      AI_TEMPERATURE: '',
      RATE_LIMIT_PER_MINUTE: '1000',
      FRONTEND_URL: 'http://localhost:5173',
    },
  },
});
