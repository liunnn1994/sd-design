import type {
  TableV2ColumnInstance,
  TableV2Props as BaseProps,
} from '@sdata/web-core/table-v2/types';
import type { RowData } from '@tanstack/vue-table';

import type { Component, HTMLAttributes, TdHTMLAttributes, ThHTMLAttributes } from 'vue';

import type { PaginationProps } from '../pagination/interface';
import type { SpinProps } from '../spin';

export type TableV2Props<T extends RowData> = Omit<BaseProps<T>, 'loading' | 'pagination'> & {
  loading?: boolean | SpinProps;
  spinProps?: SpinProps;
  pagination?: boolean | Omit<PaginationProps, 'total' | 'current' | 'pageSize'>;
  components?: Partial<Record<'thead' | 'tbody' | 'tr' | 'td' | 'th', Component>>;
  getRowProps?: (row: T, index: number) => HTMLAttributes;
  getCellProps?: (row: T, column: TableV2ColumnInstance<T>, index: number) => TdHTMLAttributes;
  getHeaderProps?: (column: TableV2ColumnInstance<T>) => ThHTMLAttributes;
  getFooterProps?: (column: TableV2ColumnInstance<T>) => TdHTMLAttributes;
};
