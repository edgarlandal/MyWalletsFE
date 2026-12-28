import { expect, it } from 'vitest';
import { createSendOnce } from './use-send-once';

it('keeps the key while the same data fails, and renews it for other data or after a success', async () => {
  const sendOnce = createSendOnce();
  const keys: string[] = [];
  const fail = (key: string) => { keys.push(key); return Promise.reject(new Error('offline')); };
  const succeed = (key: string) => { keys.push(key); return Promise.resolve('ok'); };
  await expect(sendOnce('pay', { amount: '1' }, fail)).rejects.toThrow('offline');
  await expect(sendOnce('pay', { amount: '1' }, succeed)).resolves.toBe('ok');
  await expect(sendOnce('pay', { amount: '1' }, fail)).rejects.toThrow('offline');
  await sendOnce('pay', { amount: '2' }, succeed);
  expect(keys[1]).toBe(keys[0]);
  expect(new Set(keys).size).toBe(3);
});
