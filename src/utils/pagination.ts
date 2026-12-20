/** Supabase/PostgREST returns at most 1000 rows per request by default. */
export const PAGE_SIZE = 1000;

/** Fetches every row by requesting inclusive ranges until a page comes back short. */
export async function fetchAllPages<T>(
  fetchPage: (from: number, to: number) => Promise<T[]>,
  pageSize = PAGE_SIZE,
): Promise<T[]> {
  const all: T[] = [];
  for (let from = 0; ; from += pageSize) {
    const page = await fetchPage(from, from + pageSize - 1);
    all.push(...page);
    if (page.length < pageSize) return all;
  }
}
