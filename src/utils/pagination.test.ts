import { describe, expect, it } from 'vitest';
import { fetchAllPages } from './pagination';

const source = (count: number) => Array.from({ length: count }, (_, i) => i);
const pager = (rows: number[]) => async (from: number, to: number) => rows.slice(from, to + 1);

describe('fetchAllPages', () => {
  it('returns everything when there are more rows than one page', async () => {
    expect(await fetchAllPages(pager(source(2500)))).toHaveLength(2500);
  });
  it('stops after one request when the first page is short', async () => {
    let calls = 0;
    const result = await fetchAllPages(async (from, to) => {
      calls += 1;
      return source(10).slice(from, to + 1);
    });
    expect(result).toHaveLength(10);
    expect(calls).toBe(1);
  });
  it('handles an exact multiple of the page size and no rows', async () => {
    expect(await fetchAllPages(pager(source(2000)), 1000)).toHaveLength(2000);
    expect(await fetchAllPages(pager([]))).toEqual([]);
  });
});
