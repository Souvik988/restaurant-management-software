import { defineConfig } from 'vitest/config'
export default defineConfig({ test: { environment: 'node', testTimeout: 60_000, hookTimeout: 120_000, env: { NODE_ENV: 'test', SEED_OWNER_EMAIL: 'owner@test.local', SEED_OWNER_PASSWORD: 'TestPass@12345' } } })
