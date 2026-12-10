import type { App } from 'vue';

import type { SDOptions } from '../_utils/types';

import { getComponentPrefix, setGlobalConfig } from '../_utils/global-config';
import TableV2 from './table-v2.vue';

export { createTableV2ColumnHelper } from '@sdata/web-core/table-v2/foundation';
export type {
  TableV2Column,
  TableV2ColumnInstance,
  TableV2ColumnMeta,
  TableV2Draggable,
  TableV2Instance,
  TableV2Options,
  TableV2ScrollTarget,
  TableV2RowOrderChange,
  TableV2OperationColumn,
  TableV2PagePosition,
  TableV2RowSelection,
  TableV2SummaryRow,
} from '@sdata/web-core/table-v2/types';

export type { TableV2Props } from './types';

export default Object.assign(TableV2, {
  install(app: App, options?: SDOptions) {
    setGlobalConfig(app, options);
    app.component(`${getComponentPrefix(options)}TableV2`, TableV2);
  },
});
