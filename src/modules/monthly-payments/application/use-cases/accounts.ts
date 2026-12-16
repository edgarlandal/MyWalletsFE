import type { AccountOptionsReader } from '../ports';

export const listAccountOptions = (reader: AccountOptionsReader) => reader.list();
