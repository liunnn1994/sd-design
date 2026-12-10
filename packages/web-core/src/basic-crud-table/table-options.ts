import type { TableOptions } from '../table/types.js';

export const actionColumnId = '__basic_crud_action__';

export function getCrudRowKey(row: Record<string, unknown>, index: number) {
  return String(row.key ?? index);
}

export function getCrudTableOptions<Row extends Record<string, unknown>>(
  props: TableOptions<Row> | undefined,
  current: number,
  pageSize: number,
  total: number,
  sortBy: string | undefined,
  remote: boolean,
  showAction: boolean,
  onPageChange: (page: number) => void,
  onPageSizeChange: (size: number) => void,
  onSortChange: (sortBy: string | undefined) => void,
): TableOptions<Row> {
  const pagination = { pageIndex: current - 1, pageSize };
  const sorting = sortBy
    ? [{ id: sortBy.startsWith('-') ? sortBy.slice(1) : sortBy, desc: sortBy.startsWith('-') }]
    : [];
  const pinning = props?.state?.columnPinning ?? props?.initialState?.columnPinning;
  const actionPinning = showAction
    ? { start: pinning?.start ?? [], end: [...(pinning?.end ?? []), actionColumnId] }
    : pinning;
  return {
    ...props,
    manualPagination: true,
    manualSorting: remote,
    enableMultiSort: false,
    rowCount: total,
    initialState: {
      ...props?.initialState,
      ...(actionPinning && { columnPinning: actionPinning }),
    },
    state: {
      ...props?.state,
      pagination,
      ...(props?.state?.columnPinning && actionPinning && { columnPinning: actionPinning }),
      ...(remote && { sorting }),
    },
    onPaginationChange(updater) {
      const next = typeof updater === 'function' ? updater(pagination) : updater;
      if (next.pageSize !== pageSize) onPageSizeChange(next.pageSize);
      else if (next.pageIndex !== pagination.pageIndex) onPageChange(next.pageIndex + 1);
    },
    ...(remote && {
      onSortingChange(updater) {
        const [next] = typeof updater === 'function' ? updater(sorting) : updater;
        onSortChange(next ? (next.desc ? '-' + next.id : next.id) : undefined);
      },
    }),
  };
}
