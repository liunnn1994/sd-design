import type { ComponentProps, ComponentRef } from 'react';

import { Table } from '@sdata/web-react';
import { useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import Cells from '../../../sd-vue-docs/src/components/react/generated/table/cells.js';
import Controlled from '../../../sd-vue-docs/src/components/react/generated/table/controlled.js';
import Details from '../../../sd-vue-docs/src/components/react/generated/table/details.js';
import DragSort from '../../../sd-vue-docs/src/components/react/generated/table/drag-sort.js';
import Interactive from '../../../sd-vue-docs/src/components/react/generated/table/interactive.js';
import Variable from '../../../sd-vue-docs/src/components/react/generated/table/variable.js';
import Virtual from '../../../sd-vue-docs/src/components/react/generated/table/virtual.js';
import { getTableRegressionFixture } from '../../../web-core/tests/browser/table-regressions.js';
import '../../styles/table.scss';

type Regression = Parameters<typeof getTableRegressionFixture>[0];
const customTableComponents = {
  tbody: (props: ComponentProps<'tbody'>) => <tbody {...props} data-custom-body="" />,
  tr: (props: ComponentProps<'tr'>) => <tr {...props} data-custom-row="" />,
  td: (props: ComponentProps<'td'>) => <td {...props} data-custom-cell="" />,
};

function RegressionTable({ name }: { name: Regression }) {
  const fixture = getTableRegressionFixture(name);
  const { nestedDetail } = fixture;
  const [clientSort, setClientSort] = useState(false);
  const [pin, setPin] = useState<boolean>();
  const [selection, setSelection] = useState<Record<string, true>>({ '1': true });
  const [props, setProps] = useState(fixture.props);
  const [loads, setLoads] = useState(0);
  const tableRef = useRef<ComponentRef<typeof Table<(typeof fixture.props.data)[number]>>>(null);
  const target = fixture.scrollTarget;
  const toolbar =
    target !== undefined
      ? () =>
          (['start', 'end', 'nearest'] as const).map((align) => (
            <button
              type="button"
              key={align}
              onClick={() => tableRef.current!.scrollIntoView({ ...target, align })}
            >
              Scroll to {align}
            </button>
          ))
      : fixture.toggleFixed
        ? () => (
            <button type="button" onClick={() => setPin(!pin)}>
              Toggle operation pinning
            </button>
          )
        : undefined;
  return (
    <Table
      {...props}
      {...(fixture.dataUpdates && {
        loadMore: (...args: Parameters<NonNullable<typeof props.loadMore>>) => {
          setLoads((count) => count + 1);
          props.loadMore!(...args);
        },
      })}
      {...(fixture.replaceComponents && {
        components: customTableComponents,
        renderAppend: () => 'Appended row',
      })}
      ref={tableRef}
      {...(fixture.toggleFixed &&
        pin !== undefined && { rowSelection: { fixed: pin, title: 'Selection' } })}
      options={
        clientSort
          ? { enableCellSelection: true }
          : fixture.controlledSelection
            ? {
                ...props.options,
                state: { rowSelection: selection },
                onRowSelectionChange: setSelection,
              }
            : props.options
      }
      dir={fixture.rtl ? 'rtl' : undefined}
      style={{ width: fixture.width }}
      renderExpandedRow={
        nestedDetail
          ? () => <Table {...nestedDetail} />
          : fixture.detail
            ? (row) => `Detail ${row.id}`
            : undefined
      }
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
          : fixture.showSelection
            ? (table) => (
                <>
                  <output aria-label="Selected rows">
                    {table
                      .getSelectedRowModel()
                      .flatRows.map(({ id }) => id)
                      .join(',') || 'None'}
                  </output>
                  {name === 'groupedSelection' && (
                    <>
                      <button type="button" onClick={() => table.setGrouping([])}>
                        Clear grouping
                      </button>
                      <output aria-label="Selected row IDs">
                        {table.getSelectedRowIds().join(',') || 'None'}
                      </output>
                      <output aria-label="Some rows selected">
                        {String(table.getIsSomeRowsSelected())}
                      </output>
                    </>
                  )}
                  {fixture.controlledSelection && (
                    <output aria-label="Controlled selection">
                      {Object.keys(selection).join(',') || 'None'}
                    </output>
                  )}
                  {name === 'filteredLinkedSelection' && (
                    <>
                      <button type="button" onClick={() => table.toggleAllPageRowsSelected(true)}>
                        Select page through instance
                      </button>
                      <button type="button" onClick={() => table.toggleAllPageRowsSelected()}>
                        Toggle page through instance
                      </button>
                    </>
                  )}
                  {name === 'strictSelection' && (
                    <>
                      <output aria-label="All page rows selected">
                        {String(table.getIsAllPageRowsSelected())}
                      </output>
                      <output aria-label="Some page rows selected">
                        {String(table.getIsSomePageRowsSelected())}
                      </output>
                    </>
                  )}
                </>
              )
            : fixture.dataUpdates
              ? (table) => (
                  <>
                    <output aria-label="Load requests">{loads}</output>
                    <output aria-label="All rows expanded">
                      {String(table.getIsAllRowsExpanded())}
                    </output>
                    <output aria-label="Some rows expanded">
                      {String(table.getIsSomeRowsExpanded())}
                    </output>
                    <button type="button" onClick={() => table.setExpanded(true)}>
                      Expand all through instance
                    </button>
                    <button type="button" onClick={() => table.toggleAllRowsExpanded()}>
                      Toggle all through instance
                    </button>
                    <button type="button" onClick={table.getToggleAllRowsExpandedHandler()}>
                      Toggle all through handler
                    </button>
                    <output aria-label="Expanded depth">{table.getExpandedDepth()}</output>
                    {Object.entries(fixture.dataUpdates!).map(([label, update]) => (
                      <button
                        type="button"
                        key={label}
                        onClick={() =>
                          setProps((current) => ({ ...current, ...update(current.data) }))
                        }
                      >
                        {label}
                      </button>
                    ))}
                  </>
                )
              : toolbar
      }
    />
  );
}

type TreeRow = { id: number; children?: TreeRow[] };
const largeTree: TreeRow[] = [
  { id: 1, children: Array.from({ length: 9_999 }, (_, index) => ({ id: index + 2 })) },
];

function LargeTreeSelection() {
  const checks = useRef(0);
  const result = useRef<HTMLOutputElement>(null);
  return (
    <Table
      columns={[{ accessorKey: 'id', header: 'ID' }]}
      data={largeTree}
      rowKey="id"
      expandable
      rowSelection
      pagination={false}
      scroll={{ y: 720 }}
      virtualListProps={{ itemSize: 32, overscan: 0 }}
      options={{
        initialState: { expanded: true, rowSelection: { '2': true } },
        getSubRows: (row) => row.children,
        enableRowSelection: () => {
          checks.current++;
          return true;
        },
      }}
      renderToolbar={() => (
        <>
          <button type="button" onClick={() => (result.current!.value = String(checks.current))}>
            Count row eligibility checks
          </button>
          <output ref={result} />
        </>
      )}
    />
  );
}

function CsvExample() {
  const props = {
    rowKey: 'id',
    data: [
      { id: 1, name: 'a,"b"', value: -4 },
      { id: 2, name: '=2+2', value: 7 },
    ],
    columns: [
      { accessorKey: 'id', header: 'ID' },
      { accessorKey: 'name', header: 'Name' },
      { accessorKey: 'value', header: 'Value' },
    ],
    options: { initialState: { columnVisibility: { id: false } } },
    rowSelection: true,
  } satisfies ComponentProps<typeof Table<{ id: number; name: string; value: number }>>;
  const ref = useRef<ComponentRef<typeof Table<(typeof props.data)[number]>>>(null);
  return (
    <>
      <button onClick={() => ref.current!.downloadCsv('react-table.csv')}>CSV</button>
      <Table ref={ref} {...props} />
    </>
  );
}
const regression = new URLSearchParams(location.search).get('regression') as Regression | null;
createRoot(document.getElementById('root')!).render(
  location.search === '?csv' ? (
    <CsvExample />
  ) : location.search === '?large-tree-selection' ? (
    <LargeTreeSelection />
  ) : regression ? (
    <RegressionTable name={regression} />
  ) : (
    <>
      <section style={{ width: 342 }}>
        <Table
          data={[{ name: '王芳', team: '产品设计' }]}
          columns={[
            { accessorKey: 'name', header: '成员姓名与公开显示名称', size: 112 },
            { accessorKey: 'team', header: '所属团队' },
          ]}
          pagination={false}
        />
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
      <section>
        <Details />
      </section>
      <section>
        <Variable />
      </section>
    </>
  ),
);
