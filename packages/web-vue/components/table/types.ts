import type {
  TableInstance,
  TableSummaryRow,
  TableColumnInstance,
  TableProps as BaseProps,
} from '@sdata/web-core/table/types';
import type { RowData } from '@tanstack/vue-table';

import type { Component, HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'vue';

import type { PaginationProps } from '../pagination/interface';
import type { SpinProps } from '../spin';

export type TableProps<T extends RowData> = Omit<BaseProps<T>, 'loading' | 'pagination'> & {
  loading?: boolean | SpinProps;
  spinProps?: SpinProps;
  pagination?: boolean | Omit<PaginationProps, 'total' | 'current' | 'pageSize'> | undefined;
  components?: Partial<Record<'thead' | 'tbody' | 'tr' | 'td' | 'th', Component>>;
  getRowProps?: (row: T, index: number) => HTMLAttributes;
  getCellProps?: (row: T, column: TableColumnInstance<T>, index: number) => TdHTMLAttributes;
  getHeaderProps?: (column: TableColumnInstance<T>) => ThHTMLAttributes;
  getFooterProps?: (column: TableColumnInstance<T>) => TdHTMLAttributes;
};

export type TableSlots<T extends RowData> = {
  toolbar?: (scope: { table: TableInstance<T> }) => unknown;
  expandedRow?: (scope: { row: T }) => unknown;
  empty?: () => unknown;
  append?: () => unknown;
  footer?: () => unknown;
  paginationLeft?: () => unknown;
  paginationRight?: () => unknown;
  dragHandleIcon?: () => unknown;
  summaryCell?: (scope: {
    record: TableSummaryRow;
    column: TableColumnInstance<T>;
    rowIndex: number;
  }) => unknown;
  expandIcon?: (scope: { row: T; expanded: boolean }) => unknown;
  filterIcon?: (scope: { column: TableColumnInstance<T> }) => unknown;
  filter?: (scope: { column: TableColumnInstance<T> }) => unknown;
};
