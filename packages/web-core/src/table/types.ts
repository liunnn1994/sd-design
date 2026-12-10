import type {
  Column,
  ColumnDef,
  RowData,
  Table,
  TableOptions as TanStackTableOptions,
} from '@tanstack/table-core';
import type { UnknownRecord } from 'type-fest';

import type { ScrollbarProps } from '../scrollbar/types.js';
import type { TableFeatures } from './foundation.js';

export interface TableColumnMeta {
  align?: 'left' | 'center' | 'right';
  ellipsis?: boolean;
  tooltip?: boolean;
  headerWrap?: boolean;
  filterMultiple?: boolean;
  filterOptions?: readonly { label: string; value: unknown }[];
}

export type TableColumn<T extends RowData = UnknownRecord> = ColumnDef<TableFeatures, T>;
export type TableColumnInstance<T extends RowData> = Column<TableFeatures, T>;
export type TableInstance<T extends RowData> = Table<TableFeatures, T>;
export type TableOptions<T extends RowData> = Omit<
  TanStackTableOptions<TableFeatures, T>,
  'features' | 'data' | 'columns'
>;

export interface TableOperationColumn {
  title?: string;
  width?: number;
  fixed?: boolean;
}

export interface TableRowSelection extends TableOperationColumn {
  type?: 'checkbox' | 'radio';
  showCheckedAll?: boolean;
  checkStrictly?: boolean;
  onlyCurrent?: boolean;
}

export interface TableDraggable extends TableOperationColumn {
  type?: 'handle';
}

export interface TableRowOrderChange<T> {
  /** The reordered rows at this level, including rows hidden by filters or pagination. */
  rows: T[];
  parent: T | undefined;
  row: T;
  oldIndex: number;
  newIndex: number;
}

export type TablePagePosition = 'tl' | 'top' | 'tr' | 'bl' | 'bottom' | 'br';

export interface TableProps<T extends RowData> {
  data: readonly T[];
  columns: readonly TableColumn<T>[];
  rowKey?: keyof T | ((row: T, index: number) => string | number) | undefined;
  options?: TableOptions<T> | undefined;
  bordered?:
    | boolean
    | { wrapper?: boolean; cell?: boolean; headerCell?: boolean; bodyCell?: boolean }
    | undefined;
  hoverable?: boolean | undefined;
  stripe?: boolean | undefined;
  size?: 'mini' | 'small' | 'medium' | 'large' | undefined;
  loading?: boolean;
  pagination?: boolean | undefined;
  rowSelection?: boolean | 'radio' | TableRowSelection | undefined;
  expandable?: boolean | TableOperationColumn | undefined;
  loadMore?: (row: T, done: (children?: T[]) => void) => void;
  isLeaf?: (row: T) => boolean;
  hideExpandButtonOnEmpty?: boolean | undefined;
  showEmptyTree?: boolean | undefined;
  draggable?: boolean | TableDraggable | undefined;
  columnDraggable?: boolean | undefined;
  columnResizable?: boolean | undefined;
  showHeader?: boolean | undefined;
  pagePosition?: TablePagePosition | undefined;
  indentSize?: number | undefined;
  stickyHeader?: boolean | number | undefined;
  scroll?:
    | {
        x?: number | string;
        y?: number | string;
        minWidth?: number | string;
        maxHeight?: number | string;
      }
    | undefined;
  filterIconAlignLeft?: boolean | undefined;
  summary?:
    | boolean
    | ((context: { columns: TableColumnInstance<T>[]; data: T[] }) => TableSummaryRow[])
    | undefined;
  summaryText?: string | undefined;
  summarySpanMethod?:
    | ((context: {
        record: TableSummaryRow;
        column: TableColumnInstance<T>;
        rowIndex: number;
        columnIndex: number;
      }) => { rowspan?: number; colspan?: number } | void)
    | undefined;
  virtualListProps?: {
    itemSize?: number;
    estimatedSize?: number;
    minItemSize?: number | string;
    height?: number | string;
    overscan?: number;
  };
  scrollbar?: boolean | Omit<ScrollbarProps, 'outerClass' | 'outerStyle'> | undefined;
  ariaLabel?: string;
}

export type TableSummaryRow = Record<string, string | number | null | undefined>;

export type TableScrollTarget = {
  index?: number;
  key?: string | number;
  align?: 'start' | 'center' | 'end' | 'nearest';
};
