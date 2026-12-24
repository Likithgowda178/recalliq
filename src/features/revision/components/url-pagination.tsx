"use client";

import { PaginationBar } from "@/components/shared/pagination-bar";
import { useUrlState } from "@/hooks/use-url-state";

type UrlPaginationProps = {
  page: number;
  pageSize: number;
  totalItems: number;
};

/** Page controls for a list that the server reads from the address. */
export function UrlPagination(props: UrlPaginationProps) {
  const { update } = useUrlState();
  return (
    <PaginationBar
      {...props}
      onPageChange={(page) => update({ page: String(page) })}
    />
  );
}
