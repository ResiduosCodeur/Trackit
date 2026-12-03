export const PAGE_SIZE = 10;

export type PageSearch = Promise<{ page?: string | string[] }>;

export async function readPage(search: PageSearch) {
  const { page } = await search;
  const value = Number(page);
  return typeof page === "string" && /^\d+$/.test(page) && value > 0 &&
    Number.isSafeInteger(value * PAGE_SIZE) ? value : 1;
}
