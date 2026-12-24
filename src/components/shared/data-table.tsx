"use client";

import type { ReactNode } from "react";
import {
  createColumnHelper,
  createPaginatedRowModel,
  createSortedRowModel,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_basic,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type RowData,
  type SortingState,
  type Updater,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronsUpDown } from "lucide-react";

import { PaginationBar } from "@/components/shared/pagination-bar";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

const features = tableFeatures({
  rowSortingFeature,
  rowPaginationFeature,
  sortedRowModel: createSortedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    basic: sortFn_basic,
    text: sortFn_text,
  },
});

export type DataTableColumn<TData extends RowData> = ColumnDef<
  typeof features,
  TData,
  // Each column has its own value type, so a mixed list needs `any` here.
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  any
>;

export function dataTableColumnHelper<TData extends RowData>() {
  return createColumnHelper<typeof features, TData>();
}

const ariaSort = { asc: "ascending", desc: "descending" } as const;

type DataTableProps<TData extends RowData> = {
  /** Describes the table to screen readers. */
  caption: string;
  /** Define columns outside the component, or memoise them. */
  columns: DataTableColumn<TData>[];
  data: TData[];
  getRowId: (row: TData) => string;
  /** Shown in place of the table when there are no rows. */
  emptyState: ReactNode;
  /** Replaces the table with a list on small screens. */
  renderListItem?: (row: TData) => ReactNode;
  isLoading?: boolean;
  pageSize?: number;
  /**
   * Set this when `data` is one page that the server has already sorted.
   * Without it, the table sorts and pages through `data` in the browser.
   */
  server?: ServerTableState;
};

export type ServerTableState = {
  /** 1-based. */
  page: number;
  totalItems: number;
  sort: { id: string; desc: boolean };
  onPageChange: (page: number) => void;
  onSortChange: (sort: { id: string; desc: boolean }) => void;
};

export function DataTable<TData extends RowData>({
  caption,
  columns,
  data,
  getRowId,
  emptyState,
  renderListItem,
  isLoading = false,
  pageSize = 10,
  server,
}: DataTableProps<TData>) {
  const table = useTable({
    features,
    columns,
    data,
    getRowId,
    ...(server
      ? {
          manualSorting: true,
          manualPagination: true,
          enableSortingRemoval: false,
          rowCount: server.totalItems,
          state: {
            sorting: [server.sort],
            pagination: { pageIndex: server.page - 1, pageSize },
          },
          onSortingChange: (updater: Updater<SortingState>) => {
            const next =
              typeof updater === "function" ? updater([server.sort]) : updater;
            if (next[0]) server.onSortChange(next[0]);
          },
        }
      : { initialState: { pagination: { pageIndex: 0, pageSize } } }),
  });

  if (isLoading) return <DataTableSkeleton rows={Math.min(pageSize, 5)} />;

  if (data.length === 0) {
    return <div className="rounded-xl border bg-card">{emptyState}</div>;
  }

  const { rows } = table.getRowModel();
  const { pagination } = table.state;

  return (
    <div className="space-y-4">
      {renderListItem ? (
        <ul className="divide-y rounded-xl border bg-card md:hidden">
          {rows.map((row) => (
            <li key={row.id} className="p-4">
              {renderListItem(row.original)}
            </li>
          ))}
        </ul>
      ) : null}
      <div
        className={`overflow-hidden rounded-xl border bg-card ${renderListItem ? "hidden md:block" : ""}`}
      >
        <Table>
          <TableCaption className="sr-only">{caption}</TableCaption>
          <TableHeader>
            {table.getHeaderGroups().map((group) => (
              <TableRow key={group.id} className="hover:bg-transparent">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  return (
                    <TableHead
                      key={header.id}
                      className="px-4"
                      aria-sort={sorted ? ariaSort[sorted] : undefined}
                    >
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <Button
                          variant="ghost"
                          className="-ml-2.5"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp aria-hidden="true" />
                          ) : sorted === "desc" ? (
                            <ArrowDown aria-hidden="true" />
                          ) : (
                            <ChevronsUpDown
                              className="text-muted-foreground"
                              aria-hidden="true"
                            />
                          )}
                        </Button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </TableHead>
                  );
                })}
              </TableRow>
            ))}
          </TableHeader>
          <TableBody>
            {rows.map((row) => (
              <TableRow key={row.id}>
                {row.getAllCells().map((cell) => (
                  <TableCell key={cell.id} className="px-4 py-3">
                    <table.FlexRender cell={cell} />
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
      <PaginationBar
        page={pagination.pageIndex + 1}
        pageSize={pagination.pageSize}
        totalItems={server?.totalItems ?? data.length}
        onPageChange={
          server?.onPageChange ?? ((page) => table.setPageIndex(page - 1))
        }
      />
    </div>
  );
}

function DataTableSkeleton({ rows }: { rows: number }) {
  return (
    <div role="status" className="divide-y rounded-xl border bg-card">
      <span className="sr-only">Loading table</span>
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex items-center gap-4 px-4 py-4">
          <Skeleton className="h-4 flex-1" />
          <Skeleton className="h-4 w-20" />
          <Skeleton className="hidden h-4 w-24 sm:block" />
        </div>
      ))}
    </div>
  );
}
