import { z } from 'zod';

const schema = z.object({
  API_BASE_URL: z.string().url().default('http://localhost:8000'),
  SESSION_COOKIE_NAME: z.string().default('mywallets_session'),
  SESSION_COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
});

export const env = schema.parse({
  API_BASE_URL: process.env.API_BASE_URL,
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME,
  SESSION_COOKIE_SECURE: process.env.SESSION_COOKIE_SECURE,
});
