import { useState } from 'react';

type Attempt = { body: string; key: string };
export type SendOnce = <T>(type: string, input: unknown, send: (idempotencyKey: string) => Promise<T>) => Promise<T>;

/** Retrying the same data reuses the key (no duplicates); edited data gets a new one (reusing it is a 409). */
export function createSendOnce(): SendOnce {
  const attempts = new Map<string, Attempt>();
  return async (type, input, send) => {
    const body = JSON.stringify(input);
    const previous = attempts.get(type);
    const attempt = previous?.body === body ? previous : { body, key: crypto.randomUUID() };
    attempts.set(type, attempt);
    const result = await send(attempt.key);
    attempts.delete(type);
    return result;
  };
}

/** Call it in the page, not in a dialog: closing and reopening the dialog after a failure must keep the key. */
export function useSendOnce(): SendOnce {
  return useState(createSendOnce)[0];
}
