import type { TableColumnInstance, TableProps as BaseProps } from '@sdata/web-core/table/types';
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
