import { defineComponent, h, reactive, shallowRef } from 'vue';

import type { TableColumn, TableOptions, TableScrollTarget } from '..';

import Table, { createTableColumnHelper } from '..';
import DetailsDemo from '../../../../sd-vue-docs/src/components/generated/table/details.vue';
import VariableDemo from '../../../../sd-vue-docs/src/components/generated/table/variable.vue';
import VirtualDemo from '../../../../sd-vue-docs/src/components/generated/table/virtual.vue';
import { moveDrag, startDrag } from '../../../../web-core/tests/browser/drag-sort';
import {
  checkTableDetails,
  checkTableScrollTarget,
  checkTableVariableRows,
} from '../../../../web-core/tests/browser/table-details';
import {
  getTableRegressionFixture,
  testTableRegressions,
} from '../../../../web-core/tests/browser/table-regressions';
import '../style';

const initial = [
  { id: 'a', name: 'Ada', rank: 3 },
  { id: 'b', name: 'Grace', rank: 1 },
  { id: 'c', name: 'Linus', rank: 2 },
];
function customTableComponent(tag: 'tbody' | 'tr' | 'td', marker: string) {
  return defineComponent({
    inheritAttrs: false,
    setup:
      (_, { attrs, slots }) =>
      () =>
        h(tag, { ...attrs, [marker]: '' }, slots.default?.()),
  });
}
const customTableComponents = {
  tbody: customTableComponent('tbody', 'data-custom-body'),
  tr: customTableComponent('tr', 'data-custom-row'),
  td: customTableComponent('td', 'data-custom-cell'),
};
const column = createTableColumnHelper<(typeof initial)[number]>();
const columns: TableColumn<(typeof initial)[number]>[] = column.columns([
  column.accessor('name', {
    header: 'A very long member display name',
    size: 110,
    enableColumnFilter: true,
  }),
  column.group({
    id: 'stats',
    header: 'Statistics',
    columns: [column.accessor('rank', { header: 'Rank', enableSorting: true, footer: 'Total' })],
  }),
]);

describe('Table', () => {
  it('matches a raw cell object in a reactive filter array', () => {
    const selected = {};
    cy.mount(Table, {
      props: {
        data: [
          { name: 'Ada', key: selected },
          { name: 'Grace', key: {} },
        ],
        columns: [
          { accessorKey: 'name' },
          { accessorKey: 'key', enableColumnFilter: true, cell: () => '' },
        ],
        options: {
          state: { columnFilters: [{ id: 'key', value: reactive([selected]) }] },
        },
      },
    });
    cy.get('tbody').should('contain.text', 'Ada').and('not.contain.text', 'Grace');
  });

  it('keeps loaded tasks together when paging and updates the filtered hours total', () => {
    cy.mount(DetailsDemo);
    checkTableDetails();
  });

  it('scrolls to a virtual row by key', () => {
    cy.mount(VirtualDemo);
    checkTableScrollTarget();
  });

  it('measures variable rows and expanded details in a bounded window', () => {
    cy.mount(VariableDemo);
    checkTableVariableRows();
  });

  testTableRegressions((name) => {
    cy.viewport(1000, 680);
    const fixture = getTableRegressionFixture(name);
    const { nestedDetail } = fixture;
    const clientSort = shallowRef(false);
    cy.mount(
      defineComponent(() => {
        const pin = shallowRef<boolean>();
        const selection = shallowRef<Record<string, true>>({ '1': true });
        const props = shallowRef(fixture.props);
        const loads = shallowRef(0);
        const onRowSelectionChange: NonNullable<
          TableOptions<(typeof fixture.props.data)[number]>['onRowSelectionChange']
        > = (update) => {
          selection.value = typeof update === 'function' ? update(selection.value) : update;
        };
        const instance = shallowRef<{
          scrollIntoView: (target: TableScrollTarget) => void;
        }>();
        return () =>
          h(
            Table,
            {
              ...props.value,
              ...(fixture.dataUpdates && {
                loadMore: (...args: Parameters<NonNullable<typeof props.value.loadMore>>) => {
                  loads.value++;
                  props.value.loadMore!(...args);
                },
              }),
              ...(fixture.replaceComponents && { components: customTableComponents }),
              ref: (value) => {
                instance.value = value as typeof instance.value;
              },
              ...(fixture.toggleFixed &&
                pin.value !== undefined && {
                  rowSelection: { fixed: pin.value, title: 'Selection' },
                }),
              options: clientSort.value
                ? { enableCellSelection: true }
                : fixture.controlledSelection
                  ? {
                      ...props.value.options,
                      state: { rowSelection: selection.value },
                      onRowSelectionChange,
                    }
                  : props.value.options,
              dir: fixture.rtl ? 'rtl' : undefined,
              style: { width: fixture.width ? `${fixture.width}px` : undefined },
            },
            {
              ...(fixture.detail && { expandedRow: ({ row }) => `Detail ${row.id}` }),
              ...(fixture.replaceComponents && { append: () => 'Appended row' }),
              ...(nestedDetail && {
                expandedRow: () => h(Table, nestedDetail),
              }),
              ...(fixture.showSelection && {
                toolbar: ({ table }) => [
                  h(
                    'output',
                    { 'aria-label': 'Selected rows' },
                    table
                      .getSelectedRowModel()
                      .flatRows.map(({ id }) => id)
                      .join(',') || 'None',
                  ),
                  name === 'groupedSelection' && [
                    h('button', { onClick: () => table.setGrouping([]) }, 'Clear grouping'),
                    h(
                      'output',
                      { 'aria-label': 'Selected row IDs' },
                      table.getSelectedRowIds().join(',') || 'None',
                    ),
                    h(
                      'output',
                      { 'aria-label': 'Some rows selected' },
                      String(table.getIsSomeRowsSelected()),
                    ),
                  ],
                  name === 'filteredLinkedSelection' && [
                    h(
                      'button',
                      { onClick: () => table.toggleAllPageRowsSelected(true) },
                      'Select page through instance',
                    ),
                    h(
                      'button',
                      { onClick: () => table.toggleAllPageRowsSelected() },
                      'Toggle page through instance',
                    ),
                  ],
                  name === 'strictSelection' && [
                    h(
                      'output',
                      { 'aria-label': 'All page rows selected' },
                      String(table.getIsAllPageRowsSelected()),
                    ),
                    h(
                      'output',
                      { 'aria-label': 'Some page rows selected' },
                      String(table.getIsSomePageRowsSelected()),
                    ),
                  ],
                  fixture.controlledSelection &&
                    h(
                      'output',
                      { 'aria-label': 'Controlled selection' },
                      Object.keys(selection.value).join(',') || 'None',
                    ),
                ],
              }),
              ...(fixture.scrollTarget !== undefined && {
                toolbar: () =>
                  (['start', 'end', 'nearest'] as const).map((align) =>
                    h(
                      'button',
                      {
                        onClick: () =>
                          instance.value!.scrollIntoView({ ...fixture.scrollTarget, align }),
                      },
                      `Scroll to ${align}`,
                    ),
                  ),
              }),
              ...(fixture.toggleFixed && {
                toolbar: () =>
                  h(
                    'button',
                    {
                      onClick: () => {
                        pin.value = !pin.value;
                      },
                    },
                    'Toggle operation pinning',
                  ),
              }),
              ...(fixture.controls && {
                toolbar: ({ table }) => [
                  h(
                    'button',
                    {
                      onClick: () => {
                        clientSort.value = true;
                      },
                    },
                    'Client sort',
                  ),
                  h(
                    'button',
                    { onClick: () => table.getColumn('name')!.toggleVisibility(false) },
                    'Hide names',
                  ),
                ],
              }),
              ...(fixture.dataUpdates && {
                toolbar: ({ table }) => [
                  h('output', { 'aria-label': 'Load requests' }, String(loads.value)),
                  h(
                    'output',
                    { 'aria-label': 'All rows expanded' },
                    String(table.getIsAllRowsExpanded()),
                  ),
                  h(
                    'output',
                    { 'aria-label': 'Some rows expanded' },
                    String(table.getIsSomeRowsExpanded()),
                  ),
                  h(
                    'button',
                    { onClick: () => table.setExpanded(true) },
                    'Expand all through instance',
                  ),
                  h(
                    'button',
                    { onClick: () => table.toggleAllRowsExpanded() },
                    'Toggle all through instance',
                  ),
                  h(
                    'button',
                    { onClick: table.getToggleAllRowsExpandedHandler() },
                    'Toggle all through handler',
                  ),
                  h('output', { 'aria-label': 'Expanded depth' }, String(table.getExpandedDepth())),
                  ...Object.entries(fixture.dataUpdates!).map(([label, update]) =>
                    h(
                      'button',
                      {
                        onClick: () => {
                          props.value = { ...props.value, ...update(props.value.data) };
                        },
                      },
                      label,
                    ),
                  ),
                ],
              }),
            },
          );
      }),
    );
  });

  it('reorders grouped and pinned columns within their own region', () => {
    cy.viewport(900, 600);
    const groupedColumns = column.columns([
      column.accessor('id', { header: 'ID', footer: 'ID footer' }),
      column.accessor('name', { header: 'Name', footer: 'Name footer' }),
      column.group({
        id: 'stats',
        header: 'Statistics',
        columns: [
          column.accessor('rank', { header: 'Rank', footer: 'Rank footer' }),
          column.accessor((row) => row.rank * 2, {
            id: 'double',
            header: 'Double',
            footer: 'Double footer',
          }),
        ],
      }),
    ]);
    const order = shallowRef<string[]>([]);
    cy.mount(() =>
      h(Table, {
        data: initial,
        columns: groupedColumns,
        pagination: false,
        columnDraggable: true,
        style: { width: '600px' },
        options: {
          initialState: { columnPinning: { start: ['id', 'name'], end: [] } },
          state: { columnOrder: order.value },
          onColumnOrderChange: (updater) => {
            order.value = typeof updater === 'function' ? updater(order.value) : updater;
          },
        },
      }),
    );
    const header = (id: string) => `thead [data-table-drag-column="${id}"]`;
    const grip = (id: string) => `${header(id)} button[aria-keyshortcuts]`;
    cy.get('th[scope="colgroup"] button[aria-keyshortcuts]').should('not.exist');
    cy.get(grip('name')).focus().type('{alt}{rightarrow}');
    cy.contains('tbody tr', 'Ada').find('td').first().should('have.text', 'a');
    cy.get(grip('name')).type('{alt}{leftarrow}');
    cy.contains('tbody tr', 'Ada').find('td').first().should('have.text', 'Ada');
    cy.get(header('name')).should('have.class', 'sd-table-col-fixed-left');
    cy.window().then((win) => cy.spy(win.Element.prototype, 'animate').as('columnAnimation'));
    startDrag(grip('rank'));
    moveDrag(header('double'), 0.5, false, 0.75);
    cy.get(header('double')).should('have.attr', 'data-column-drop', 'after');
    moveDrag(header('double'), 0.5, true, 0.75);
    cy.contains('tbody tr', 'Ada').find('td').last().should('have.text', '3');
    cy.get('tfoot td').last().should('have.text', 'Rank footer');
    cy.get('@columnAnimation').should('have.been.called');
    cy.then(() => expect(order.value).to.deep.equal(['id', 'name', 'double', 'rank']));
  });

  it('commits a virtual row drop after the source scrolls out of the window', () => {
    const data = shallowRef(Array.from({ length: 200 }, (_, id) => ({ id, name: `Row ${id}` })));
    const change = cy.spy().as('rowOrderChange');
    cy.mount(() =>
      h(Table, {
        data: data.value,
        columns: [{ accessorKey: 'name', header: 'Name' }],
        rowKey: 'id',
        draggable: true,
        pagination: false,
        scroll: { y: 240 },
        virtualListProps: { itemSize: 40 },
        onRowOrderChange: (order) => {
          change(order);
          data.value = order.rows;
        },
      }),
    );
    const viewport = '.sd-table-grid-viewport';
    cy.window().then((win) => cy.spy(win.Element.prototype, 'animate').as('rowAnimation'));
    startDrag(`${viewport} [data-table-drag-row="1"] .sd-table-drag-handle`);
    cy.get(viewport).scrollTo(0, 2000);
    cy.get(`${viewport} [data-table-drag-row="1"]`).should('not.exist');
    const target = `${viewport} [data-table-drag-row="52"]`;
    moveDrag(target, 0.25, false);
    cy.get(target).should('have.class', 'sd-table-tr-drop-target');
    moveDrag(target, 0.25);
    cy.get('@rowOrderChange').should('have.been.calledOnce');
    cy.get('@rowAnimation').should('have.been.called');
    cy.then(() => {
      expect(data.value.slice(50, 54).map((row) => row.id)).to.deep.equal([51, 1, 52, 53]);
      expect(data.value).to.have.length(200);
    });
  });
  it('renders semantic headers and updates filtering, sorting, selection and detail rows', () => {
    const data = shallowRef(initial);
    cy.mount(
      defineComponent(
        () => () =>
          h(
            Table,
            {
              columns,
              data: data.value,
              pagination: false,
              rowKey: 'id',
              rowSelection: true,
              columnResizable: true,
              style: { width: '390px' },
            },
            {
              expandedRow: ({ row }: { row: (typeof initial)[number] }) => `Detail for ${row.name}`,
            },
          ),
      ),
    );

    cy.get('.sd-table-grid-viewport').should(([viewport]) => {
      expect(viewport!.scrollWidth).to.equal(viewport!.clientWidth);
    });
    cy.contains('th', 'A very long member display name')
      .should('have.attr', 'rowspan', '2')
      .find('.sd-table-th-title.sd-ellipsis')
      .should('have.css', 'text-overflow', 'ellipsis')
      .and('have.css', 'white-space', 'nowrap')
      .then(([title]) => {
        expect(title!.scrollWidth).to.be.greaterThan(title!.clientWidth);
      });
    cy.contains('th', 'Statistics').should('have.attr', 'scope', 'colgroup');
    cy.contains('th', 'Rank')
      .find('[aria-label="Resize column"]')
      .should(([handle]) => {
        const button = handle!.getBoundingClientRect();
        expect(button.left + button.width / 2).to.be.closeTo(
          handle!.closest('th')!.getBoundingClientRect().right,
          0.5,
        );
      });
    cy.contains('button', 'Rank').click().parent().should('have.attr', 'aria-sort', 'ascending');
    cy.get('tbody tr').first().should('contain.text', 'Grace');
    cy.get('tbody tr').first().find('input[type=checkbox]').check({ force: true });
    cy.get('tbody tr').first().should('have.class', 'sd-table-tr-checked');
    cy.get('tbody tr').first().find('[aria-label="Expand row"]').click();
    cy.contains('Detail for Grace').should('be.visible');
    cy.get('[aria-label="Filter A very long member display name"]').click();
    cy.get('[role=dialog] input[aria-label="在筛选选项中搜索"]').type('Ada');
    cy.get('[role=dialog]').contains('label', '全选').click();
    cy.get('tbody tr').should('have.length', 4);
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get('tbody tr').should('have.length', 1).and('contain.text', 'Ada');
    cy.then(() => {
      data.value = [{ id: 'a', name: 'Ada', rank: 4 }];
    });
    cy.get('tbody tr').should('contain.text', 'Ada').and('contain.text', '4');
    cy.get('tfoot tr').should('have.length', 1).and('contain.text', 'Total');
  });

  it('applies server pagination state and reactive row counts', () => {
    const page = shallowRef({ pageIndex: 0, pageSize: 10 });
    const rowCount = shallowRef(25);
    cy.mount(
      defineComponent(
        () => () =>
          h(Table, {
            columns,
            data: [initial[page.value.pageIndex]!],
            options: {
              manualPagination: true,
              rowCount: rowCount.value,
              state: { pagination: page.value },
              onPaginationChange: (update) => {
                page.value = typeof update === 'function' ? update(page.value) : update;
              },
            },
          }),
      ),
    );
    cy.contains('.sd-pagination', '25').should('exist');
    cy.contains('.sd-pagination-item', '2').click();
    cy.get('tbody').should('contain.text', 'Grace').and('not.contain.text', 'Ada');
    cy.then(() => {
      rowCount.value = 32;
    });
    cy.contains('.sd-pagination', '32').should('exist');
  });

  it('honors cancellation from caller-provided cell mouse and keyboard handlers', () => {
    cy.mount(
      defineComponent(
        () => () =>
          h(Table, {
            columns: [
              { accessorKey: 'name', header: 'Name' },
              { accessorKey: 'rank', header: 'Rank' },
            ],
            data: initial,
            pagination: false,
            options: { enableCellSelection: true },
            getCellProps: () => ({
              onMousedown: (event: MouseEvent) => event.preventDefault(),
              onKeydown: (event: KeyboardEvent) => event.preventDefault(),
            }),
          }),
      ),
    );
    cy.get('[data-sd-cell]').first().as('first').trigger('mousedown', { button: 0 });
    cy.get('[data-sd-cell][aria-selected="true"]').should('not.exist');
    cy.get('@first').focus();
    cy.press(Cypress.Keyboard.Keys.RIGHT);
    cy.get('@first').should('have.focus');
  });

  it('allows keyboard selection and skips covered cells', () => {
    cy.mount(
      defineComponent(
        () => () =>
          h(Table, {
            columns: [
              { accessorKey: 'team', header: 'Team', spanRows: true },
              { accessorKey: 'name', header: 'Name' },
            ],
            data: [
              { team: 'Design', name: 'Ada' },
              { team: 'Design', name: 'Grace' },
            ],
            pagination: false,
            options: { enableCellSelection: true },
          }),
      ),
    );
    cy.get('[role=grid]')
      .contains('td', 'Design')
      .should('have.attr', 'rowspan', '2')
      .focus()
      .type('{enter}{rightarrow}');
    cy.focused().should('have.text', 'Ada').and('have.attr', 'aria-selected', 'true');
    cy.get('tbody tr').last().find('td').should('have.length', 1);
  });

  it('keeps the visible row window bounded when scrolling and sorting', () => {
    const data = Array.from({ length: 1500 }, (_, index) => ({ id: index + 1 }));
    cy.mount(
      defineComponent(
        () => () =>
          h(Table, {
            data,
            columns: [{ accessorKey: 'id', header: 'ID', enableSorting: true }],
            rowKey: 'id',
            pagination: false,
            scroll: { y: 240 },
            virtualListProps: { itemSize: 40 },
            options: { enableCellSelection: true },
          }),
      ),
    );
    cy.get('.sd-table-grid-viewport').as('viewport');
    cy.get('table').should('have.attr', 'aria-rowcount', '1501');
    cy.get('tbody tr[aria-rowindex]').should(($rows) => {
      expect($rows.length).to.be.within(6, 20);
      expect($rows[0]!.getBoundingClientRect().height).to.be.closeTo(40, 0.1);
    });
    cy.get('@viewport').scrollTo('bottom');
    cy.get('tbody tr[aria-rowindex="1501"]').should('have.text', '1500');
    cy.get('@viewport').scrollTo('top');
    cy.contains('button', 'ID').click().click();
    cy.get('tbody tr[aria-rowindex="2"]').should('have.text', '1500');
    cy.contains('tbody td', /^1500$/)
      .focus()
      .type('{enter}');
    for (let offset = 1; offset <= 16; offset++) {
      cy.focused().type('{downarrow}');
      cy.focused().should('have.text', String(1500 - offset));
    }
  });
});

it('downloads data columns with safe CSV escaping', () => {
  cy.mount(
    defineComponent({
      components: { Table },
      data: () => ({
        props: {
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
          rowSelection: true as const,
        },
      }),
      template: `<button @click="$refs.table.downloadCsv('vue-table.csv')">CSV</button><Table ref="table" v-bind="props"/>`,
    }),
  );
  cy.contains('button', 'CSV').click();
  cy.readFile(`${Cypress.config('downloadsFolder')}/vue-table.csv`)
    .should('contain', `"Name","Value"\r\n"a,""b""",-4\r\n"'=2+2",7`)
    .and('not.contain', '"ID"');
});
