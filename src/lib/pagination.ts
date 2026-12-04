export const PAGE_SIZE = 10;

export type PageSearch = Promise<{ page?: string | string[]; q?: string | string[] }>;

export async function readQuery(search: PageSearch) {
  const { q } = await search;
  return typeof q === "string" ? q.trim() : "";
}

export function listQuery(query: string, page = 1) {
  const params = new URLSearchParams();
  if (query) params.set("q", query);
  if (page > 1) params.set("page", String(page));
  return params.size ? `?${params}` : "";
}

export async function readPage(search: PageSearch) {
  const { page } = await search;
  const value = Number(page);
  return typeof page === "string" && /^\d+$/.test(page) && value > 0 &&
    Number.isSafeInteger(value * PAGE_SIZE) ? value : 1;
}
