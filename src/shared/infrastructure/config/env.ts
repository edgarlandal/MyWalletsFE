import { z } from 'zod';

const schema = z.object({
  API_BASE_URL: z.string().url().default('http://localhost:8000'),
  SESSION_COOKIE_NAME: z.string().default('mywallets_session'),
  SESSION_COOKIE_SECURE: z.enum(['true', 'false']).default('false'),
  /** Proxies in front of this server that append to X-Forwarded-For: 0 none, 1 ALB, 2 CloudFront + ALB. */
  TRUSTED_PROXY_COUNT: z.coerce.number().int().min(0).default(0),
});

export const env = schema.parse({
  API_BASE_URL: process.env.API_BASE_URL,
  SESSION_COOKIE_NAME: process.env.SESSION_COOKIE_NAME,
  SESSION_COOKIE_SECURE: process.env.SESSION_COOKIE_SECURE,
  TRUSTED_PROXY_COUNT: process.env.TRUSTED_PROXY_COUNT,
});
