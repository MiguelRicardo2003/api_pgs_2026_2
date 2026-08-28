export type Paginated<T> = {
  items: T[];
  page: number;
  limit: number;
  total: number;
};

export type PageRequest = { page: number; limit: number };

/** Acota la paginacion para que ningun listado pueda quedar sin limite (SPEC §10). */
export function normalizePage(page?: number, limit?: number): PageRequest {
  const safePage = Number.isFinite(page) && page! > 0 ? Math.floor(page!) : 1;
  const safeLimit = Number.isFinite(limit) && limit! > 0 ? Math.min(Math.floor(limit!), 100) : 20;
  return { page: safePage, limit: safeLimit };
}
