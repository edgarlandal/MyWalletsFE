import { z } from 'zod';

const schema = z.object({
  API_BASE_URL: z.string().url().default('http://localhost:8000'),
  SESSION_COOKIE_NAME: z.string().default('mywallets_session'),
  SESSION_COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  NEXT_PUBLIC_APP_NAME: z.string().default('MyWallets'),
  NEXT_PUBLIC_STALE_DATA_DAYS: z.coerce.number().int().positive().default(7),
  LOG_LEVEL: z.string().default('info'),
});

export const env = schema.parse({
  API_BASE_URL: process.env.API_BASE_URL,
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME,
  SESSION_COOKIE_SECURE: process.env.SESSION_COOKIE_SECURE,
  NEXT_PUBLIC_APP_NAME: process.env.NEXT_PUBLIC_APP_NAME,
  NEXT_PUBLIC_STALE_DATA_DAYS: process.env.NEXT_PUBLIC_STALE_DATA_DAYS,
  LOG_LEVEL: process.env.LOG_LEVEL,
});
