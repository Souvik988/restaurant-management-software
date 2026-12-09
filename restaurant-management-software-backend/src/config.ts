import { z } from 'zod'

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  HOST: z.string().default('0.0.0.0'),
  CORS_ORIGINS: z.string().default('http://localhost:5180'),
  DATABASE_URL: z.string().optional().transform((v) => (v ? v : undefined)),
  JWT_SECRET: z.string().min(16),
  ACCESS_TOKEN_TTL: z.string().default('15m'),
  REFRESH_TOKEN_DAYS: z.coerce.number().default(30),
  ENGINE_URL: z.string().url().optional().transform((v) => (v ? v : undefined)), // Rust engine; unset = use the built-in TypeScript maths
  OLA_MAPS_API_KEY: z.string().optional().transform((v) => (v ? v : undefined)),
  SEED_OWNER_EMAIL: z.string().default('owner@example.com'),
  SEED_OWNER_PASSWORD: z.string().default('ChangeMe@123'),
})

const parsed = schema.safeParse({ JWT_SECRET: process.env.NODE_ENV === 'test' ? 'test-secret-test-secret-test' : undefined, ...process.env })
if (!parsed.success) {
  console.error('Invalid environment:', parsed.error.flatten().fieldErrors)
  process.exit(1)
}
export const config = parsed.data
if (config.NODE_ENV === 'production' && (config.JWT_SECRET.length < 32 || config.JWT_SECRET.startsWith('dev-') || config.JWT_SECRET.startsWith('change-me') || !config.DATABASE_URL)) {
  console.error('Production needs DATABASE_URL and a strong JWT_SECRET (32+ chars).')
  process.exit(1)
}
