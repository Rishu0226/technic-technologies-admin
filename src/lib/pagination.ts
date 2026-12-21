export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: PaginationMeta;
}

export function paginateItems<T>(items: T[], page: number, limit: number) {
  const safeLimit = Math.max(1, limit);
  const total = items.length;
  const totalPages = total === 0 ? 0 : Math.ceil(total / safeLimit);
  const currentPage = totalPages === 0 ? 1 : Math.min(Math.max(1, page), totalPages);
  const startIndex = (currentPage - 1) * safeLimit;

  return {
    items: items.slice(startIndex, startIndex + safeLimit),
    pagination: {
      page: currentPage,
      limit: safeLimit,
      total,
      totalPages,
      hasNextPage: totalPages > 0 && currentPage < totalPages,
      hasPrevPage: currentPage > 1,
    } satisfies PaginationMeta,
  };
}
