import type { App } from 'vue';

import type { SDOptions } from '../_utils/types';

import { getComponentPrefix, setGlobalConfig } from '../_utils/global-config';
import Table from './table.vue';

export { createTableColumnHelper } from '@sdata/web-core/table/foundation';
export type {
  TableColumn,
  TableColumnInstance,
  TableColumnMeta,
  TableDraggable,
  TableInstance,
  TableOptions,
  TableScrollTarget,
  TableRowOrderChange,
  TableOperationColumn,
  TablePagePosition,
  TableRowSelection,
  TableSummaryRow,
} from '@sdata/web-core/table/types';

export type { UnknownRecord as TableData } from 'type-fest';
export type { TableProps } from './types';

export default Object.assign(Table, {
  install(app: App, options?: SDOptions) {
    setGlobalConfig(app, options);
    app.component(`${getComponentPrefix(options)}Table`, Table);
  },
});
