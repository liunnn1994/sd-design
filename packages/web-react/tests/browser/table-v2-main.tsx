import { TableV2 } from '@sdata/web-react';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import Basic from '../../../sd-vue-docs/src/components/react/generated/table-v2/basic.js';
import Cells from '../../../sd-vue-docs/src/components/react/generated/table-v2/cells.js';
import Controlled from '../../../sd-vue-docs/src/components/react/generated/table-v2/controlled.js';
import DragSort from '../../../sd-vue-docs/src/components/react/generated/table-v2/drag-sort.js';
import Interactive from '../../../sd-vue-docs/src/components/react/generated/table-v2/interactive.js';
import Virtual from '../../../sd-vue-docs/src/components/react/generated/table-v2/virtual.js';
import { getTableV2RegressionFixture } from '../../../web-core/tests/browser/table-v2-regressions.js';
import '../../styles/table-v2.scss';

type Regression = Parameters<typeof getTableV2RegressionFixture>[0];
function RegressionTable({ name }: { name: Regression }) {
  const fixture = getTableV2RegressionFixture(name);
  const [clientSort, setClientSort] = useState(false);
  return (
    <TableV2
      {...fixture.props}
      options={clientSort ? { enableCellSelection: true } : fixture.props.options}
      dir={fixture.rtl ? 'rtl' : undefined}
      style={{ width: fixture.width }}
      renderExpandedRow={fixture.detail ? (row) => `Detail ${row.id}` : undefined}
      renderToolbar={
        fixture.controls
          ? (table) => (
              <>
                <button type="button" onClick={() => setClientSort(true)}>
                  Client sort
                </button>
                <button
                  type="button"
                  onClick={() => table.getColumn('name')!.toggleVisibility(false)}
                >
                  Hide names
                </button>
              </>
            )
          : undefined
      }
    />
  );
}

const regression = new URLSearchParams(location.search).get('regression') as Regression | null;
createRoot(document.getElementById('root')!).render(
  regression ? (
    <RegressionTable name={regression} />
  ) : (
    <>
      <section style={{ width: 342 }}>
        <Basic />
      </section>
      <section style={{ width: 530 }}>
        <Interactive />
      </section>
      <section style={{ width: 400 }}>
        <Controlled />
      </section>
      <section>
        <Cells />
      </section>
      <section>
        <Virtual />
      </section>
      <section>
        <DragSort />
      </section>
    </>
  ),
);
