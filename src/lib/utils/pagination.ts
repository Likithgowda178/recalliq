export type PageItem = number | "gap-start" | "gap-end";

/**
 * Page numbers to show for a 1-based `page`: always the first and last page,
 * plus the current page and its neighbours.
 */
export function getPageItems(page: number, pageCount: number): PageItem[] {
  if (pageCount <= 7) {
    return Array.from({ length: pageCount }, (_, index) => index + 1);
  }

  const start = Math.max(2, Math.min(page - 1, pageCount - 4));
  const end = Math.min(pageCount - 1, Math.max(page + 1, 5));
  const items: PageItem[] = [1];

  if (start > 2) items.push("gap-start");
  for (let current = start; current <= end; current += 1) items.push(current);
  if (end < pageCount - 1) items.push("gap-end");
  items.push(pageCount);

  return items;
}
