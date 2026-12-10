import type { Column, ColumnDef, RowData, Table, TableOptions } from '@tanstack/table-core';

import type { ScrollbarProps } from '../scrollbar/types.js';
import type { TableV2Features } from './foundation.js';

export interface TableV2ColumnMeta {
  align?: 'left' | 'center' | 'right';
  ellipsis?: boolean;
  tooltip?: boolean;
  headerWrap?: boolean;
  filterMultiple?: boolean;
  filterOptions?: readonly { label: string; value: unknown }[];
}

export type TableV2Column<T extends RowData> = ColumnDef<TableV2Features, T>;
export type TableV2ColumnInstance<T extends RowData> = Column<TableV2Features, T>;
export type TableV2Instance<T extends RowData> = Table<TableV2Features, T>;
export type TableV2Options<T extends RowData> = Omit<
  TableOptions<TableV2Features, T>,
  'features' | 'data' | 'columns'
>;

export interface TableV2OperationColumn {
  title?: string;
  width?: number;
  fixed?: boolean;
}

export interface TableV2RowSelection extends TableV2OperationColumn {
  type?: 'checkbox' | 'radio';
  showCheckedAll?: boolean;
  checkStrictly?: boolean;
  onlyCurrent?: boolean;
}

export interface TableV2Draggable extends TableV2OperationColumn {
  type?: 'handle';
}

export interface TableV2RowOrderChange<T> {
  /** The reordered rows at this level, including rows hidden by filters or pagination. */
  rows: T[];
  parent: T | undefined;
  row: T;
  oldIndex: number;
  newIndex: number;
}

export type TableV2PagePosition = 'tl' | 'top' | 'tr' | 'bl' | 'bottom' | 'br';

export interface TableV2Props<T extends RowData> {
  data: readonly T[];
  columns: readonly TableV2Column<T>[];
  rowKey?: keyof T | ((row: T, index: number) => string | number) | undefined;
  options?: TableV2Options<T> | undefined;
  bordered?:
    | boolean
    | { wrapper?: boolean; cell?: boolean; headerCell?: boolean; bodyCell?: boolean }
    | undefined;
  hoverable?: boolean | undefined;
  stripe?: boolean | undefined;
  size?: 'mini' | 'small' | 'medium' | 'large' | undefined;
  loading?: boolean;
  pagination?: boolean | undefined;
  rowSelection?: boolean | 'radio' | TableV2RowSelection | undefined;
  expandable?: boolean | TableV2OperationColumn | undefined;
  loadMore?: (row: T, done: (children?: T[]) => void) => void;
  isLeaf?: (row: T) => boolean;
  hideExpandButtonOnEmpty?: boolean | undefined;
  showEmptyTree?: boolean | undefined;
  draggable?: boolean | TableV2Draggable | undefined;
  columnDraggable?: boolean | undefined;
  columnResizable?: boolean | undefined;
  showHeader?: boolean | undefined;
  pagePosition?: TableV2PagePosition | undefined;
  indentSize?: number | undefined;
  stickyHeader?: boolean | number | undefined;
  scroll?: {
    x?: number | string;
    y?: number | string;
    minWidth?: number | string;
    maxHeight?: number | string;
  };
  filterIconAlignLeft?: boolean | undefined;
  summary?:
    | boolean
    | ((context: { columns: TableV2ColumnInstance<T>[]; data: T[] }) => TableV2SummaryRow[])
    | undefined;
  summaryText?: string | undefined;
  summarySpanMethod?:
    | ((context: {
        record: TableV2SummaryRow;
        column: TableV2ColumnInstance<T>;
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

export type TableV2SummaryRow = Record<string, string | number | null | undefined>;

export type TableV2ScrollTarget = {
  index?: number;
  key?: string | number;
  align?: 'start' | 'center' | 'end' | 'nearest';
};
