import { PageQuery, Paged } from '../types/pagination.types';

export async function pageOf<T>(
  page: PageQuery,
  list: () => Promise<T[]>,
  count: () => Promise<number>,
): Promise<Paged<T>> {
  const [data, totalItems] = await Promise.all([list(), count()]);
  return {
    data,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / page.limit)),
    page: page.page,
    limit: page.limit,
  };
}

export const offsetOf = (page: PageQuery): number => (page.page - 1) * page.limit;
