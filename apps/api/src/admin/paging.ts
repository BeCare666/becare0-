export const PAGE_SIZE = 25;
/** Paramètre ?page=2 → skip/take pour Prisma. */
export const paging = (page?: string) => ({ skip: (Math.max(1, Math.floor(Number(page)) || 1) - 1) * PAGE_SIZE, take: PAGE_SIZE });
