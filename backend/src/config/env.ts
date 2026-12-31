import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const isTest = process.env.NODE_ENV === 'test';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z
    .string()
    .min(1)
    .default(isTest ? 'mongodb://127.0.0.1:27017/lesstaxi_hr_test' : 'mongodb://127.0.0.1:27017/lesstaxi_hr'),
  USE_IN_MEMORY_DB: z
    .enum(['true', 'false'])
    .default('false')
    .transform((val) => val === 'true'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters long')
    .default(
      isTest
        ? 'lesstaxi-test-jwt-secret-key-minimum-32-chars'
        : 'lesstaxi-dev-jwt-secret-change-in-production'
    ),
  JWT_EXPIRES_IN: z.string().min(1).default('1d'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(4).max(15).default(isTest ? 4 : 12),
  CORS_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  APP_TIMEZONE: z.string().min(1).default('Asia/Colombo'),
  SEED_ADMIN_EMAIL: z.string().email().default('admin@lesstaxi.com'),
  SEED_ADMIN_PASSWORD: z.string().min(8).default('Admin@1234'),
  SEED_ADMIN_NAME: z.string().min(2).default('LessTaxi Administrator')
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;
