import { apiRequest } from '@/shared/infrastructure/http/api-client';
import type { AccountOptionDto, CursorPageDto } from '../application/dto/api-contract';
import type { AccountOptionsReader } from '../application/ports';
import { queryString } from './http';
import { toAccountOption } from './mappers';

const PAGE_SIZE = '100';

/** Reads the Debts public API only (credit cards under /cards, loans under /debts); never imports the Debts module. */
export class HttpAccountOptionsReader implements AccountOptionsReader {
  async list() {
    const pages = await Promise.all((['cards', 'debts'] as const).map((base) => this.readAll(base)));
    return pages.flat().map(toAccountOption);
  }

  private async readAll(base: 'cards' | 'debts') {
    const items: AccountOptionDto[] = [];
    let offset: string | undefined;
    // Follow next_cursor (the next offset) so the selector offers every active account, not only the first page.
    do {
      const page: CursorPageDto<AccountOptionDto> = await apiRequest(`${base}${queryString({ status: 'active', limit: PAGE_SIZE, offset })}`);
      items.push(...page.items);
      offset = page.next_cursor ?? undefined;
    } while (offset);
    return items;
  }
}
