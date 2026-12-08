import type { Column, ColumnDef, RowData, Table, TableOptions } from '@tanstack/table-core';

import type { TableV2Features } from './foundation.js';

export interface TableV2ColumnMeta {
  align?: 'left' | 'center' | 'right';
  ellipsis?: boolean;
  headerWrap?: boolean;
}

export type TableV2Column<T extends RowData> = ColumnDef<TableV2Features, T>;
export type TableV2ColumnInstance<T extends RowData> = Column<TableV2Features, T>;
export type TableV2Instance<T extends RowData> = Table<TableV2Features, T>;
export type TableV2Options<T extends RowData> = Omit<
  TableOptions<TableV2Features, T>,
  'features' | 'data' | 'columns'
>;

export interface TableV2Draggable {
  type?: 'handle';
  title?: string;
  width?: number;
}

export interface TableV2RowOrderChange<T> {
  /** The reordered rows at this level, including rows hidden by filters or pagination. */
  rows: T[];
  parent: T | undefined;
  row: T;
  oldIndex: number;
  newIndex: number;
}

export interface TableV2Props<T extends RowData> {
  data: readonly T[];
  columns: readonly TableV2Column<T>[];
  rowKey?: keyof T | ((row: T, index: number) => string) | undefined;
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
  rowSelection?: boolean | 'radio' | undefined;
  expandable?: boolean | undefined;
  draggable?: boolean | TableV2Draggable | undefined;
  columnDraggable?: boolean | undefined;
  columnResizable?: boolean | undefined;
  stickyHeader?: boolean | undefined;
  scroll?: { x?: number | string; y?: number | string };
  virtualListProps?: { itemSize: number; overscan?: number };
  ariaLabel?: string;
}
