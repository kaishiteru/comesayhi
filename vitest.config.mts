import { existsSync } from 'node:fs'
import path from 'node:path'
import { defineConfig } from 'vitest/config'

for (const name of ['.env.local', '.env']) {
  if (existsSync(name)) process.loadEnvFile(name)
}

const testDatabase = process.env.TEST_DATABASE_URL
if (!testDatabase) {
  throw new Error('TEST_DATABASE_URL is not set. Copy .env.example to .env.local.')
}

export default defineConfig({
  resolve: { alias: { '@': path.resolve(import.meta.dirname) } },
  test: {
    include: ['tests/**/*.test.ts'],
    globalSetup: ['tests/global-setup.ts'],
    // Every test file shares one database.
    fileParallelism: false,
    env: {
      DATABASE_URL: testDatabase,
      SESSION_SECRET: 'test-secret-at-least-sixteen-chars',
    },
  },
})
