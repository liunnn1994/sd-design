import type { TableProps, TableScrollTarget } from '../../src/table/types';

import {
  checkTableNoVerticalOverflow,
  checkTableOffsetHeader,
  checkTablePinnedHeader,
} from './table-details';

const rows = Array.from({ length: 40 }, (_, index) => ({
  id: index + 1,
  team: `Team ${Math.floor(index / 2) + 1}`,
  name: `Row ${index + 1}`,
}));
const details = rows.slice(0, 3).map((row) => ({ ...row, team: 'Shared' }));
const sortable = [...rows.slice(0, 3)].reverse();
const names = { accessorKey: 'name', header: 'Name' } as const;
type Row = (typeof rows)[number] & { children?: Row[] };
type Fixture = {
  props: TableProps<Row> & {
    getRowProps?: () => { style: { height: string } };
    getCellProps?: () => { tabIndex: number; style: { textAlign: 'right' } };
    getFooterProps?: () => { style: { textAlign: 'right' } };
    getHeaderProps?: (column: { id: string }) => { 'aria-sort'?: 'ascending' | 'descending' };
  };
  width?: number;
  rtl?: boolean;
  detail?: boolean;
  nestedDetail?: TableProps<Row>;
  controls?: boolean;
  replaceComponents?: boolean;
  scrollTarget?: TableScrollTarget;
  showSelection?: boolean;
  controlledSelection?: boolean;
  toggleFixed?: boolean;
  dataUpdates?: Record<
    string,
    (data: TableProps<Row>['data']) => Pick<TableProps<Row>, 'data' | 'options'>
  >;
};
const base = { rowKey: 'id', pagination: false } as const;
const windowed = { ...base, scroll: { y: 164 }, virtualListProps: { itemSize: 40, overscan: 0 } };
const pinnedProps = {
  ...base,
  columnResizable: true,
  bordered: { headerCell: true },
  scroll: { x: 600 },
  data: rows.slice(0, 1),
  columns: [
    { ...names, size: 100 },
    { accessorKey: 'id', header: 'Rank', size: 100 },
    { accessorKey: 'team', header: 'Team', size: 100 },
  ],
  options: { initialState: { columnPinning: { start: ['name', 'id'], end: ['team'] } } },
} satisfies TableProps<Row>;
const cappedWidths = {
  ...pinnedProps,
  columns: pinnedProps.columns.map((column, index) =>
    index ? { ...column, maxSize: 200 } : column,
  ),
  options: {
    initialState: {
      ...pinnedProps.options.initialState,
      columnSizing: { name: 200, id: 200, team: 200 },
    },
  },
} satisfies TableProps<Row>;
const wideCappedWidths = { ...cappedWidths, scroll: { x: 1200 } };

const selectionTree: Row[] = [{ ...rows[0]!, children: rows.slice(1, 3) }];
const selectionProps = {
  ...base,
  data: selectionTree,
  columns: [names],
  expandable: true,
  options: {
    initialState: { expanded: true as const },
    getSubRows: (row: Row) => row.children,
  },
} satisfies TableProps<Row>;

const nestedDetail: Fixture = {
  nestedDetail: {
    ...base,
    ariaLabel: 'Inner table',
    columns: [names],
    data: [rows[20]!],
  },
  scrollTarget: { key: 21 },
  props: {
    ...base,
    ariaLabel: 'Outer table',
    columns: [names],
    data: rows,
    scroll: { y: 240 },
    virtualListProps: { estimatedSize: 60, overscan: 0 },
    getRowProps: () => ({ style: { height: '60px' } }),
  },
};

function unexpectedLoad(): never {
  throw new Error('Loaded children for a row that already has children');
}

const lazyPagination = {
  ...base,
  pagination: true,
  data: rows.slice(0, 6),
  columns: [{ ...names, enableColumnFilter: true }],
  options: { initialState: { pagination: { pageIndex: 0, pageSize: 2 } } },
  loadMore: (_row, done) => done([{ id: 100, name: 'Loaded child', team: 'Team' }]),
  isLeaf: (row) => row.id === 100,
} satisfies TableProps<Row>;

const lazyChildren = [{ id: 100, name: 'Loaded child', team: 'Team' }, rows[2]!];
const getSubRows = (row: Row) => row.children;

export const tableRegressionFixtures = {
  typedFilter: {
    props: {
      ...base,
      data: rows.slice(0, 5),
      columns: [
        names,
        {
          id: 'code',
          accessorFn: (row) => [1, '1', null, NaN, 0][row.id - 1],
          enableColumnFilter: true,
        },
      ],
      options: {
        initialState: { columnFilters: [{ id: 'code', value: ['1', null, NaN, '1'] }] },
      },
    },
  },
  lazyRefresh: {
    props: {
      ...base,
      columns: [names],
      data: rows.slice(0, 2),
      options: { getSubRows },
      isLeaf: (row) => row.id !== 1 && row.id !== 4,
      loadMore: (_row, done) => done(lazyChildren),
    },
    dataUpdates: {
      'Replace parent': (data) => ({
        data: data.map((row) => (row.id === 1 ? { ...row, name: 'Renamed parent' } : row)),
      }),
      'Supply reordered children': (data) => ({
        data: [...data],
        options: {
          getSubRows: (row) => (row.id === 1 ? [...lazyChildren].reverse() : getSubRows(row)),
        },
      }),
      'Return to lazy loading': (data) => ({ data: [...data], options: { getSubRows } }),
      'Remove parent': (data) => ({ data: data.filter((row) => row.id !== 1) }),
      'Append parent': (data) => ({
        data: [...data, { ...rows[3]!, children: [rows[4]!] }],
      }),
    },
  },
  lazyInitiallyExpanded: {
    props: {
      ...base,
      columns: [names],
      data: rows.slice(0, 1),
      options: { initialState: { expanded: { '1': true } } },
      isLeaf: (row) => row.id !== 1,
      loadMore: (_row, done) => done(lazyChildren),
    },
    dataUpdates: {},
  },
  lazyExpandedDepth: {
    props: {
      pagination: false,
      columns: [names],
      data: [{ ...rows[0]!, children: [rows[1]!] }],
      options: { getSubRows, initialState: { expanded: true } },
      isLeaf: (row) => row.id === 3,
      loadMore: (_row, done) => done([rows[2]!]),
    },
    dataUpdates: {},
  },
  lazyIndexRefresh: {
    detail: true,
    props: {
      pagination: false,
      columns: [names],
      data: rows.slice(0, 1),
      isLeaf: (row) => row.id !== 1,
      loadMore: (_row, done) => setTimeout(() => done(lazyChildren), 1000),
    },
    dataUpdates: {
      'Insert before parent': (data) => ({ data: [rows[3]!, ...data] }),
    },
  },
  leafDetailRefresh: {
    detail: true,
    props: {
      ...base,
      columns: [names],
      data: rows.slice(0, 1),
      isLeaf: () => true,
      loadMore: unexpectedLoad,
      options: { autoResetExpanded: false },
    },
    dataUpdates: {
      'Supply leaf children': (data) => ({
        data: [...data],
        options: {
          autoResetExpanded: false,
          getSubRows: (row) => (row.id === 1 ? lazyChildren : undefined),
        },
      }),
      'Withdraw children': (data) => ({ data: [...data], options: { autoResetExpanded: false } }),
    },
  },
  lazyFilteredParent: {
    props: {
      ...selectionProps,
      columns: [{ ...names, enableColumnFilter: true }],
      options: { ...selectionProps.options, initialState: {}, filterFromLeafRows: true },
      loadMore: unexpectedLoad,
    },
  },
  lazyGroup: {
    props: {
      ...base,
      data: rows.slice(0, 2),
      columns: [{ accessorKey: 'team', header: 'Team' }, names],
      options: { initialState: { grouping: ['team'] } },
      loadMore: unexpectedLoad,
    },
  },
  pendingLazyGroup: {
    props: {
      ...base,
      data: rows.slice(0, 2),
      columns: [{ accessorKey: 'team', header: 'Team' }, names],
      options: { initialState: { grouping: ['team'], expanded: { 'team:Team 1': true } } },
      loadMore: () => {},
    },
  },
  lazyHideEmpty: {
    props: { ...lazyPagination, pagination: false, hideExpandButtonOnEmpty: true },
  },
  lazyPagination: { props: lazyPagination },
  lazyPaginationReset: {
    props: { ...lazyPagination, options: { ...lazyPagination.options, autoResetPageIndex: true } },
  },
  lazyPaginationWithParent: {
    props: {
      ...lazyPagination,
      options: { ...lazyPagination.options, paginateExpandedRows: false },
    },
  },
  lazyLeaf: {
    detail: true,
    props: {
      ...base,
      data: rows.slice(0, 1),
      columns: [names],
      loadMore: (_row, done) => done(),
      isLeaf: () => true,
    },
  },
  strictSelection: {
    showSelection: true,
    props: { ...selectionProps, rowSelection: { checkStrictly: true, showCheckedAll: true } },
  },
  linkedSelection: {
    showSelection: true,
    props: { ...selectionProps, rowSelection: { checkStrictly: false } },
  },
  filteredLinkedSelection: {
    showSelection: true,
    props: {
      ...selectionProps,
      columns: [{ ...names, enableColumnFilter: true }],
      rowSelection: { checkStrictly: false, showCheckedAll: true },
      options: { ...selectionProps.options, filterFromLeafRows: true },
    },
  },
  limitedLinkedSelection: {
    showSelection: true,
    props: {
      ...selectionProps,
      rowSelection: { checkStrictly: false },
      options: { ...selectionProps.options, enableMultiRowSelection: (row) => row.id !== '1' },
    },
  },
  groupedSelection: {
    showSelection: true,
    props: {
      ...base,
      data: rows.slice(0, 2),
      columns: [names, { accessorKey: 'team', header: 'Team' }],
      rowSelection: true,
      options: { initialState: { grouping: ['team'], expanded: true } },
    },
  },
  controlledLinkedSelection: {
    showSelection: true,
    controlledSelection: true,
    props: { ...selectionProps, rowSelection: { checkStrictly: false } },
  },
  nestedDetail,
  nestedCellFocus: {
    props: {
      ...base,
      ariaLabel: 'Outer cell table',
      data: rows.slice(0, 2),
      columns: [names],
      options: { enableCellSelection: true },
    },
    nestedDetail: {
      ...base,
      ariaLabel: 'Inner cell table',
      data: [rows[1]!],
      columns: [names],
      options: { enableCellSelection: true },
    },
  },
  cellProps: {
    props: {
      ...base,
      data: rows.slice(0, 1),
      columns: [{ ...names, footer: 'Custom footer' }],
      summary: () => [{ name: 'Custom summary' }],
      getCellProps: () => ({ tabIndex: 0, style: { textAlign: 'right' } }),
      getFooterProps: () => ({ style: { textAlign: 'right' } }),
    },
  },
  longFilterLabel: {
    props: {
      ...base,
      data: rows.slice(0, 1),
      columns: [
        {
          ...names,
          enableColumnFilter: true,
          meta: {
            filterMultiple: false,
            filterOptions: [{ value: 'Row 1', label: 'Long filter label '.repeat(40) }],
          },
        },
      ],
    },
  },
  nestedHiddenHeader: {
    ...nestedDetail,
    props: { ...nestedDetail.props, showHeader: false },
  },
  nestedHiddenDraggableHeader: {
    ...nestedDetail,
    props: {
      ...nestedDetail.props,
      showHeader: false,
      columnDraggable: true,
      options: { initialState: { expanded: { '1': true } } },
    },
  },
  customHeaderSort: {
    props: {
      ...base,
      columns: [names, { accessorKey: 'team', header: 'Team' }],
      data: rows.slice(0, 2),
      getHeaderProps: (column) => (column.id === 'name' ? { 'aria-sort': 'descending' } : {}),
    },
  },
  variableScrollEnd: {
    detail: true,
    scrollTarget: { key: 21 },
    props: {
      ...base,
      ariaLabel: 'Measured table',
      columns: [names],
      data: rows,
      scroll: { y: 240 },
      virtualListProps: { estimatedSize: 35, overscan: 0 },
      getRowProps: () => ({ style: { height: '70px' } }),
      options: { initialState: { expanded: { '21': true } } },
    },
  },
  summaryAndControls: {
    detail: true,
    replaceComponents: true,
    width: 420,
    props: {
      ...base,
      columns: [
        { ...names, size: 240, enableColumnFilter: true, meta: { filterMultiple: false } },
        { accessorKey: 'id', header: 'ID', size: 100 },
        { accessorKey: 'team', header: 'Team', size: 100 },
      ],
      data: rows.slice(0, 3),
      scroll: { x: 440 },
      columnDraggable: true,
      filterIconAlignLeft: true,
      summary: () => [{ id: 'End total' }],
      summarySpanMethod: ({ column }) =>
        column.id === 'id' ? { rowspan: 1, colspan: 2 } : undefined,
      options: {
        initialState: {
          columnPinning: { start: [], end: ['id', 'team'] },
          expanded: { '1': true },
        },
      },
    },
  },
  expandedWithoutDetail: {
    props: {
      ...base,
      data: [{ ...rows[0]!, children: [rows[2]!] }, rows[1]!],
      columns: [{ accessorKey: 'team', header: 'Team', spanRows: true }],
      showEmptyTree: true,
      options: {
        manualExpanding: true,
        getSubRows: (row: Row) => row.children,
        initialState: { expanded: { '1': true } },
      },
    },
  },
  pinnedScroll: {
    scrollTarget: { key: 21 },
    props: {
      ...windowed,
      data: rows,
      columns: [names],
      options: { initialState: { rowPinning: { top: ['1'], bottom: ['40'] } } },
    },
  },
  stickyHeaderOffset: {
    scrollTarget: { key: 21 },
    props: { ...windowed, data: rows, columns: [names], stickyHeader: 12 },
  },
  indexedScroll: {
    scrollTarget: { index: 20 },
    props: {
      ...windowed,
      data: rows,
      columns: [names],
      options: { initialState: { rowPinning: { top: ['1'], bottom: [] } } },
    },
  },
  operationPin: {
    toggleFixed: true,
    props: {
      ...pinnedProps,
      options: { initialState: { columnPinning: { start: ['name'], end: ['team'] } } },
    },
  },
  pinnedColumnsWithoutScroll: {
    props: {
      ...base,
      data: rows.slice(0, 4),
      columns: pinnedProps.columns,
      options: { initialState: { columnPinning: { start: ['name'], end: ['team'] } } },
    },
  },
  details: {
    detail: true,
    props: {
      ...base,
      data: details,
      columns: [{ accessorKey: 'team', header: 'Team', spanRows: true }, names],
    },
  },
  covered: {
    props: {
      ...windowed,
      data: rows,
      columns: [{ accessorKey: 'team', header: 'Team', spanRows: true }],
    },
  },
  window: {
    props: {
      ...windowed,
      stickyHeader: false,
      data: rows,
      columns: [names],
      options: { enableCellSelection: true },
    },
  },
  options: {
    controls: true,
    props: {
      ...base,
      data: sortable,
      columns: [names, { accessorKey: 'id', header: 'Rank', enableSorting: true }],
      options: { manualSorting: true, enableCellSelection: true },
    },
  },
  minimum: {
    width: 544,
    props: {
      ...base,
      data: rows.slice(0, 1),
      columns: [
        { ...names, minSize: 400 },
        { accessorKey: 'id', header: 'Rank' },
      ],
    },
  },
  pinned: {
    width: 340,
    rtl: true,
    props: pinnedProps,
  },
  pinnedResize: { width: 500, props: pinnedProps },
  exactFitResize: {
    width: 300,
    props: { ...pinnedProps, scroll: { x: 300 } },
  },
  minSizeResize: {
    width: 500,
    props: {
      ...pinnedProps,
      columns: pinnedProps.columns.map((column) => ({ ...column, minSize: 100 })),
    },
  },
  controlledWidthsResize: {
    width: 500,
    props: {
      ...pinnedProps,
      options: {
        initialState: {
          ...pinnedProps.options.initialState,
          columnSizing: { name: 200, id: 200, team: 200 },
        },
      },
    },
  },
  overflowingWidthsResize: {
    width: 500,
    props: {
      ...pinnedProps,
      scroll: { x: 500 },
      options: {
        initialState: {
          ...pinnedProps.options.initialState,
          columnSizing: { name: 200, id: 200, team: 200 },
        },
      },
    },
  },
  limitedAutomaticWidth: {
    width: 500,
    props: {
      ...base,
      scroll: { x: 600 },
      data: rows.slice(0, 1),
      columns: [
        { ...names, maxSize: 150 },
        { accessorKey: 'id', header: 'Rank', size: 100 },
        { accessorKey: 'team', header: 'Team', size: 100 },
      ],
    },
  },
  lastAutoResize: {
    width: 500,
    props: {
      ...pinnedProps,
      columns: [
        names,
        { accessorKey: 'id', header: 'Rank' },
        { accessorKey: 'team', header: 'Team' },
      ],
      options: { initialState: { columnSizing: { name: 200, id: 200 } } },
    },
  },
  cappedWidthsResize: { width: 500, props: cappedWidths },
  cappedWidthsResizeRtl: { width: 500, rtl: true, props: cappedWidths },
  wideCappedWidths: { width: 500, props: wideCappedWidths },
  wideCappedWidthsRtl: { width: 500, rtl: true, props: wideCappedWidths },
  wideGroupedGap: {
    width: 500,
    props: {
      ...wideCappedWidths,
      data: rows.slice(0, 2),
      columns: [
        {
          header: 'Group',
          columns: [
            { ...names, footer: 'Total' },
            { accessorKey: 'id', header: 'Rank', footer: '2' },
            { accessorKey: 'team', header: 'Team', spanRows: true, footer: 'Team total' },
          ],
        },
      ],
    },
  },
  partiallyCappedResize: {
    width: 500,
    props: {
      ...pinnedProps,
      columns: [
        { ...names, size: 200 },
        { accessorKey: 'id', header: 'Rank', size: 200, maxSize: 203 },
        { accessorKey: 'team', header: 'Team', size: 200, maxSize: 220 },
      ],
    },
  },
  pinnedResizeOnEnd: {
    width: 500,
    props: {
      ...pinnedProps,
      options: { ...pinnedProps.options, columnResizeMode: 'onEnd' },
    },
  },
  rtlSelection: {
    rtl: true,
    props: {
      ...base,
      data: rows.slice(0, 2),
      columns: [
        names,
        { accessorKey: 'id', header: 'Rank' },
        { accessorKey: 'team', header: 'Team' },
      ],
      options: { enableCellSelection: true },
    },
  },
  resize: {
    width: 500,
    props: {
      ...base,
      columnResizable: true,
      data: rows.slice(0, 1),
      columns: [
        {
          id: 'group',
          header: 'Group',
          columns: [
            { ...names, size: 100 },
            { accessorKey: 'id', header: 'Rank', size: 150 },
          ],
        },
        { accessorKey: 'team', header: 'Team' },
      ],
    },
  },
} satisfies Record<string, Fixture>;

type Case = keyof typeof tableRegressionFixtures;
export function getTableRegressionFixture(name: Case): Fixture {
  return tableRegressionFixtures[name];
}

export function testTableRegressions(open: (name: Case) => void) {
  testTableTreeAndSelection(open);
  testTableLayout(open);
}

export function testTableTreeAndSelection(open: (name: Case) => void) {
  const checkbox = (id: number) => `[data-table-row="${id}"] input[type=checkbox]`;
  const parentToggle = '[data-table-row="1"] button[aria-expanded]';
  const loads = 'output[aria-label="Load requests"]';
  const allExpanded = 'output[aria-label="All rows expanded"]';
  const someExpanded = 'output[aria-label="Some rows expanded"]';

  it('matches multi-value filters without coercing keys or duplicating rows', () => {
    open('typedFilter');
    cy.get('[data-table-row]').should(($rows) => {
      expect($rows.toArray().map((row) => row.dataset.tableRow)).to.deep.equal(['2', '3', '4']);
    });
  });

  for (const action of ['Toggle all through instance', 'Toggle all through handler']) {
    it(`${action} preserves open branches while another branch awaits loading`, () => {
      open('lazyRefresh');
      cy.contains('button', 'Append parent').click();
      cy.contains('button', 'Expand all through instance').click();
      cy.get(allExpanded).should('have.text', 'false');
      cy.get('[data-table-row="5"]').should('be.visible');
      cy.contains('button', action).click();
      cy.get('[data-table-row="5"]').should('be.visible');
      cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false').click();
      cy.contains('td', 'Loaded child').should('be.visible');
      cy.get(allExpanded).should('have.text', 'true');
      cy.contains('button', action).click();
      cy.get('[data-table-row="5"]').should('not.exist');
      cy.get(someExpanded).should('have.text', 'false');
    });
  }

  it('reports the deepest open level without counting an unloaded nested branch', () => {
    open('lazyExpandedDepth');
    const depth = 'output[aria-label="Expanded depth"]';
    cy.get('[data-table-row="0"] button[aria-expanded]').should(
      'have.attr',
      'aria-expanded',
      'true',
    );
    cy.get(depth).should('have.text', '1');
    cy.get('[data-table-row="0.0"] button[aria-expanded]')
      .should('have.attr', 'aria-expanded', 'false')
      .click();
    cy.get('[data-table-row="0.0.0"]').should('be.visible');
    cy.get(depth).should('have.text', '2');
    cy.contains('button', 'Toggle all through instance').click();
    cy.get(depth).should('have.text', '0');
  });

  it('loads on the first click when an unloaded parent is in the initial expansion map', () => {
    open('lazyInitiallyExpanded');
    cy.get(someExpanded).should('have.text', 'false');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false').click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '1');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'true');
  });

  it('reports effective expansion when expand-all includes an unloaded parent', () => {
    open('lazyInitiallyExpanded');
    cy.contains('button', 'Expand all through instance').click();
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false');
    cy.get(allExpanded).should('have.text', 'false');
    cy.get(someExpanded).should('have.text', 'false');
    cy.get(parentToggle).click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(allExpanded).should('have.text', 'true');
    cy.get(someExpanded).should('have.text', 'true');
  });

  it('leaves an unloaded parent ready to load after collapsing another branch from expand-all', () => {
    open('lazyRefresh');
    cy.contains('button', 'Append parent').click();
    cy.contains('button', 'Expand all through instance').click();
    cy.get('[data-table-row="5"]').should('be.visible');
    cy.get(allExpanded).should('have.text', 'false');
    cy.get(someExpanded).should('have.text', 'true');
    cy.get('[data-table-row="4"] button[aria-expanded="true"]').click();
    cy.get('[data-table-row="5"]').should('not.exist');
    cy.get(someExpanded).should('have.text', 'false');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false').click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '1');
  });

  it('opens the original parent after its index changes during a lazy request', () => {
    open('lazyIndexRefresh');
    cy.clock(Date.now(), ['setTimeout', 'clearTimeout']);
    cy.get('[data-table-row="0"] button[aria-expanded]').click();
    cy.get(loads).should('have.text', '1');
    cy.contains('button', 'Insert before parent').click();
    cy.get('[data-table-row="1"]').should('contain.text', 'Row 1');
    cy.tick(1000);
    cy.get('[data-table-row="0"] button[aria-expanded]').should(
      'have.attr',
      'aria-expanded',
      'false',
    );
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'true');
    cy.contains('td', 'Loaded child').should('be.visible');
  });

  it('keeps a leaf detail open when its supplied children are withdrawn', () => {
    open('leafDetailRefresh');
    cy.contains('button', 'Supply leaf children').click();
    cy.get(parentToggle).click();
    cy.contains('[data-table-detail]', 'Detail 1').should('be.visible');
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.contains('button', 'Withdraw children').click();
    cy.contains('td', 'Loaded child').should('not.exist');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'true');
    cy.contains('[data-table-detail]', 'Detail 1').should('be.visible');
    cy.get(loads).should('have.text', '0');
  });

  it('keeps expand-all active when a retained parent needs lazy loading again', () => {
    open('lazyRefresh');
    cy.contains('button', 'Supply reordered children').click();
    cy.contains('button', 'Expand all through instance').click();
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'true');
    cy.contains('button', 'Return to lazy loading').click();
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false').click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '1');
    cy.contains('button', 'Append parent').click();
    cy.get('[data-table-row="5"]').should('be.visible');
  });

  it('reloads a replaced same-key parent and prefers child order provided by the caller', () => {
    open('lazyRefresh');
    cy.get(parentToggle).click().should('have.attr', 'aria-expanded', 'true');
    cy.get(loads).should('have.text', '1');
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.contains('button', 'Append parent').click();
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'true');
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '1');
    cy.contains('button', 'Replace parent').click();
    cy.contains('td', 'Renamed parent').should('be.visible');
    cy.contains('td', 'Loaded child').should('not.exist');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false').click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '2');
    cy.contains('button', 'Supply reordered children').click();
    cy.get('tbody [data-table-row]').eq(1).should('have.attr', 'data-table-row', '3');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'true');
    cy.get(loads).should('have.text', '2');
  });

  it('collapses an expanded parent when supplied children are withdrawn and loads on the next click', () => {
    open('lazyRefresh');
    cy.contains('button', 'Supply reordered children').click();
    cy.get(parentToggle).click().should('have.attr', 'aria-expanded', 'true');
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '0');
    cy.contains('button', 'Return to lazy loading').click();
    cy.contains('td', 'Loaded child').should('not.exist');
    cy.get(parentToggle).should('have.attr', 'aria-expanded', 'false').click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.get(loads).should('have.text', '1');
  });

  it('keeps all rows expanded after removing a loaded parent and appending another parent', () => {
    open('lazyRefresh');
    cy.get(parentToggle).click();
    cy.contains('td', 'Loaded child').should('be.visible');
    cy.contains('button', 'Expand all through instance').click();
    cy.contains('button', 'Remove parent').click();
    cy.get(parentToggle).should('not.exist');
    cy.contains('button', 'Append parent').click();
    cy.get('[data-table-row="4"] button').should('have.attr', 'aria-expanded', 'true');
    cy.get('[data-table-row="5"]').should('be.visible');
  });

  it('leaves an inner header unbound when the draggable outer header is hidden', () => {
    open('nestedHiddenDraggableHeader');
    cy.get('table[aria-label="Outer table"] > thead').should('not.exist');
    cy.get('table[aria-label="Inner table"] > thead').should('be.visible');
    cy.get('table[aria-label="Inner table"] > thead[data-drag-sort-root]').should('not.exist');
  });

  it('keeps caller-provided sort semantics without an active built-in sort', () => {
    open('customHeaderSort');
    cy.contains('thead th', 'Name').should('have.attr', 'aria-sort', 'descending');
    cy.contains('thead th', 'Team').should('not.have.attr', 'aria-sort');
  });

  it('expands existing children from a filtered clone without calling the loader', () => {
    open('lazyFilteredParent');
    cy.get('button[aria-label="Filter Name"]').click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 2$/)
      .click();
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get('[data-table-row="1"] button[aria-label="Expand row"]').click();
    cy.get('[data-table-row="2"]').should('be.visible');
  });

  it('expands the operation cell of a synthetic group without calling the loader', () => {
    open('lazyGroup');
    cy.get('[data-table-row="team:Team 1"] button[aria-label="Expand row"]').click();
    cy.get('[data-table-row="1"]').should('be.visible');
    cy.get('[data-table-row="2"]').should('be.visible');
  });

  it('keeps a group button available while its first member loads children', () => {
    open('pendingLazyGroup');
    const group = '[data-table-row="team:Team 1"] button[aria-label="Collapse row"]';
    const member = '[data-table-row="1"] button[aria-label="Expand row"]';
    cy.get(member).click().should('have.attr', 'aria-busy', 'true');
    cy.get(group)
      .should(([button]) => {
        expect(button!.hasAttribute('aria-busy')).to.equal(false);
        expect(button!.hasAttribute('aria-disabled')).to.equal(false);
      })
      .click();
    cy.get('[data-table-row="1"]').should('not.exist');
  });

  it('expands a nonempty lazy result on the first click and keeps its control after filtering', () => {
    open('lazyHideEmpty');
    const parent = '[data-table-row="1"]';
    const child = '[data-table-row="100"]';
    const filter = 'button[aria-label="Filter Name"]';
    cy.get(`${parent} button[aria-label="Expand row"]`).click();
    cy.get(child).should('be.visible');
    cy.get(filter).click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 1$/)
      .click();
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get(child).should('not.exist');
    cy.get(`${parent} button[aria-label="Collapse row"]`).should('be.visible');
    cy.get(filter).click();
    cy.get('[role=dialog]').contains('button', '重置').click();
    cy.get(child).should('be.visible');
  });

  it('keeps ordinary cells tabbable and preserves custom body and footer alignment', () => {
    open('cellProps');
    cy.contains('tbody td', 'Row 1')
      .should('have.css', 'text-align', 'right')
      .and('have.attr', 'tabindex', '0');
    cy.get('[role=region]').focus();
    cy.press(Cypress.Keyboard.Keys.TAB);
    cy.contains('tbody td', 'Row 1').should('have.focus');
    cy.contains('tfoot td', 'Custom footer').should('have.css', 'text-align', 'right');
    cy.contains('tfoot td', 'Custom summary').should('have.css', 'text-align', 'right');
  });

  it('truncates a long single-select filter label without horizontal scrolling', () => {
    open('longFilterLabel');
    cy.get('button[aria-label="Filter Name"]').click();
    cy.get('[role=dialog] [role=radiogroup]').should(([group]) => {
      expect(group!.scrollWidth).to.be.at.most(group!.clientWidth + 1);
      const text = group!.querySelector('.sd-ellipsis--single-line')!;
      expect(text.scrollWidth).to.be.greaterThan(text.clientWidth);
    });
  });

  it('resets the page after loading when automatic page reset is explicitly enabled', () => {
    open('lazyPaginationReset');
    cy.contains('.sd-pagination-item', /^2$/).click();
    cy.get('[data-table-row="3"] button[aria-label="Expand row"]').click();
    cy.get('.sd-pagination-item-active').should('have.text', '1');
  });

  it('keeps loaded children with the last parent when expanded rows do not count toward pagination', () => {
    open('lazyPaginationWithParent');
    cy.contains('.sd-pagination-item', /^2$/).click();
    cy.get('[data-table-row="4"] button[aria-label="Expand row"]').click();
    cy.get('.sd-pagination-item-active').should('have.text', '2');
    cy.get('[data-table-row="100"]').should('be.visible');
  });

  it('preserves a rowspan when expanding a row that has no rendered detail', () => {
    open('expandedWithoutDetail');
    cy.get('[data-table-detail]').should('not.exist');
    cy.contains('td', 'Team 1').should('have.attr', 'rowspan', '2');
  });

  it('pins a merged end summary to the last column and uses the configured row components', () => {
    open('summaryAndControls');
    cy.contains('tfoot td', 'End total')
      .should('have.attr', 'colspan', '2')
      .and('have.css', 'inset-inline-end', '0px')
      .and('have.attr', 'data-custom-cell');
    cy.get('tfoot tr').should('have.attr', 'data-custom-row');
    cy.get('[data-table-detail][data-custom-row] > td[data-custom-cell]').should('exist');
    cy.contains('td', 'Appended row').should('have.attr', 'data-custom-cell');
    cy.contains('tbody[data-custom-body] > tr[data-custom-row] > td', 'Appended row').should(
      'exist',
    );
  });

  it('keeps the left filter clickable next to the drag handle and groups single filter radios', () => {
    open('summaryAndControls');
    const filter = 'button[aria-label="Filter Name"]';
    cy.get(filter)
      .should(([button]) => {
        const bounds = button!.getBoundingClientRect();
        const hit = button!.ownerDocument.elementFromPoint(
          bounds.left + bounds.width / 2,
          bounds.top + bounds.height / 2,
        );
        expect(button!.contains(hit)).to.equal(true);
      })
      .click();
    cy.get('[role=dialog]')
      .closest('.sd-trigger-popup-wrapper')
      .should('not.have.class', 'fade-in-enter-active');
    cy.get('[role=dialog] [role=radiogroup] input[type=radio]').first().focus();
    cy.press(Cypress.Keyboard.Keys.DOWN);
    cy.get('[role=dialog] [role=radiogroup] input[type=radio]').eq(1).should('be.checked');
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get('[data-table-row]').should('have.length', 1).and('contain.text', 'Row 2');
  });

  it('keeps the page when loading children and resets it when filtering', () => {
    open('lazyPagination');
    cy.contains('.sd-pagination-item', /^2$/).click();
    cy.get('[data-table-row="3"] button[aria-label="Expand row"]').click();
    cy.get('[data-table-row="100"]').should('contain.text', 'Loaded child');
    cy.get('.sd-pagination-item-active').should('have.text', '2');
    cy.get('button[aria-label="Filter Name"]').click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 1$/)
      .click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 2$/)
      .click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 3$/)
      .click();
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get('.sd-pagination-item-active').should('have.text', '1');
    cy.get('[data-table-row]').should('have.length', 2).and('contain.text', 'Row 1');

    cy.contains('.sd-pagination-item', /^2$/).click();
    cy.get('button[aria-label="Filter Name"]').click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 2$/)
      .click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 3$/)
      .click();
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get('[data-table-row]').should('have.length', 1).and('contain.text', 'Row 1');
  });

  it('opens a leaf detail without loading children', () => {
    open('lazyLeaf');
    cy.get('[data-table-row="1"] button[aria-label="Expand row"]').click();
    cy.get('[data-table-detail]').should('contain.text', 'Detail 1');
  });

  it('keeps the parent unchecked when a child is selected in strict mode', () => {
    open('strictSelection');
    cy.get(checkbox(2)).check({ force: true });
    cy.get(checkbox(1)).should('not.be.checked').and('have.prop', 'indeterminate', false);
  });

  it('reports the same strict page selection through the header and instance', () => {
    open('strictSelection');
    const header = 'thead input[type=checkbox]';
    const all = 'output[aria-label="All page rows selected"]';
    const some = 'output[aria-label="Some page rows selected"]';
    cy.get(checkbox(1)).check({ force: true });
    cy.get(checkbox(2)).should('not.be.checked');
    cy.get(header).should('not.be.checked').and('have.prop', 'indeterminate', true);
    cy.get(all).should('have.text', 'false');
    cy.get(some).should('have.text', 'true');
    cy.get(header).check({ force: true });
    cy.get(all).should('have.text', 'true');
    cy.get(some).should('have.text', 'true');
    cy.get(header).uncheck({ force: true });
    cy.get(all).should('have.text', 'false');
    cy.get(some).should('have.text', 'false');
  });

  it('reflects partial and full child selections in linked mode', () => {
    open('linkedSelection');
    cy.get(checkbox(2)).check({ force: true });
    cy.get(checkbox(1)).should('not.be.checked').and('have.prop', 'indeterminate', true);
    cy.get(checkbox(3)).check({ force: true });
    const parent = '[data-table-row="1"]';
    const result = 'output[aria-label="Selected rows"]';
    cy.get(checkbox(1)).should('be.checked').and('have.prop', 'indeterminate', false);
    cy.get(parent).should('have.class', 'sd-table-tr-checked');
    cy.get(result).should('have.text', '1,2,3');
    cy.get(checkbox(1)).uncheck({ force: true });
    cy.get(checkbox(2)).should('not.be.checked');
    cy.get(checkbox(3)).should('not.be.checked');

    cy.get(checkbox(1)).check({ force: true });
    cy.get(result).should('have.text', '1,2,3');
    cy.get(checkbox(2)).uncheck({ force: true });
    cy.get(checkbox(1)).should('not.be.checked').and('have.prop', 'indeterminate', true);
    cy.get(parent).should('not.have.class', 'sd-table-tr-checked');
    cy.get(result).should('have.text', '3');
    cy.get(checkbox(3)).uncheck({ force: true });
    cy.get(checkbox(1)).should('not.be.checked').and('have.prop', 'indeterminate', false);
    cy.get(parent).should('not.have.class', 'sd-table-tr-checked');
    cy.get(result).should('have.text', 'None');
  });

  it('selects and clears the full subtree while a child is filtered out', () => {
    open('filteredLinkedSelection');
    const filter = 'button[aria-label="Filter Name"]';
    const result = 'output[aria-label="Selected rows"]';

    cy.get(filter).click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 2$/)
      .find('input[type="checkbox"]')
      .check({ force: true });
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get(checkbox(3)).should('not.exist');
    cy.get(checkbox(1)).check({ force: true });
    cy.get(checkbox(1)).should('be.checked').and('have.prop', 'indeterminate', false);
    cy.get(result).should('have.text', '1,2,3');

    cy.get(filter).click();
    cy.get('[role=dialog]').contains('button', '重置').click();
    cy.get(checkbox(3)).should('be.checked');
    cy.get(filter).click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 2$/)
      .find('input[type="checkbox"]')
      .check({ force: true });
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get(checkbox(3)).should('not.exist');
    cy.get(checkbox(1)).uncheck({ force: true });
    cy.get(result).should('have.text', 'None');
    cy.get(filter).click();
    cy.get('[role=dialog]').contains('button', '重置').click();
    cy.get(checkbox(3)).should('not.be.checked');
  });

  it('keeps a parent with single-selection restrictions selected independently', () => {
    open('limitedLinkedSelection');
    cy.get(checkbox(2)).check({ force: true });
    cy.get(checkbox(1)).should('have.prop', 'indeterminate', false);
    cy.get(checkbox(1)).check({ force: true });
    cy.get(checkbox(1)).should('be.checked');
    cy.get(checkbox(2)).should('not.be.checked');
    cy.get(checkbox(3)).should('not.be.checked');
    cy.get('output[aria-label="Selected rows"]').should('have.text', '1');
  });

  function openFilteredSelection() {
    open('filteredLinkedSelection');
    cy.get('button[aria-label="Filter Name"]').click();
    cy.get('[role=dialog]')
      .contains('label', /^Row 2$/)
      .find('input[type="checkbox"]')
      .check({ force: true });
    cy.get('[role=dialog]').contains('button', '确定').click();
    cy.get(checkbox(3)).should('not.exist');
  }

  it('selects and clears full linked subtrees from the filtered page header', () => {
    openFilteredSelection();
    const header = 'thead input[type=checkbox]';
    cy.get(header).check({ force: true });
    cy.get(header).should('be.checked').and('have.prop', 'indeterminate', false);
    cy.get('output[aria-label="Selected rows"]').should('have.text', '1,2,3');
    cy.get(header).uncheck({ force: true });
    cy.get('output[aria-label="Selected rows"]').should('have.text', 'None');
  });

  it('uses the filtered header selection scope from the instance API', () => {
    openFilteredSelection();
    const header = 'thead input[type=checkbox]';
    const selected = 'output[aria-label="Selected rows"]';
    cy.contains('button', 'Select page through instance').click();
    cy.get(selected).should('have.text', '1,2,3');
    cy.get(header).should('be.checked').and('have.prop', 'indeterminate', false);
    cy.contains('button', 'Toggle page through instance').click();
    cy.get(selected).should('have.text', 'None');
    cy.contains('button', 'Toggle page through instance').click();
    cy.get(selected).should('have.text', '1,2,3');
    cy.get(header).uncheck({ force: true });
    cy.get(selected).should('have.text', 'None');
  });

  it('removes a selected group ID when grouping is cleared', () => {
    open('groupedSelection');
    cy.get('[data-table-row="team:Team 1"] input[type=checkbox]').check({ force: true });
    cy.get('output[aria-label="Selected row IDs"]').should('contain.text', 'team:Team 1');
    cy.contains('button', 'Clear grouping').click();
    cy.get('output[aria-label="Selected row IDs"]').should('have.text', '1,2');
    cy.get('thead input[type=checkbox]').uncheck({ force: true });
    cy.get('output[aria-label="Selected rows"]').should('have.text', 'None');
    cy.get('output[aria-label="Selected row IDs"]').should('have.text', 'None');
    cy.get('output[aria-label="Some rows selected"]').should('have.text', 'false');
  });

  it('synchronizes a group checkbox and row highlight with its members', () => {
    open('groupedSelection');
    const group = '[data-table-row="team:Team 1"]';
    const groupCheckbox = `${group} input[type=checkbox]`;
    cy.get(checkbox(1)).check({ force: true });
    cy.get(groupCheckbox).should('not.be.checked').and('have.prop', 'indeterminate', true);
    cy.get(checkbox(2)).check({ force: true });
    cy.get(groupCheckbox).should('be.checked');
    cy.get(group).should('have.class', 'sd-table-tr-checked');
    cy.get(groupCheckbox).uncheck({ force: true });
    cy.get(groupCheckbox).check({ force: true });
    cy.get(checkbox(1)).uncheck({ force: true });
    cy.get(checkbox(2)).uncheck({ force: true });
    cy.get(groupCheckbox).should('not.be.checked').and('have.prop', 'indeterminate', false);
    cy.get(group).should('not.have.class', 'sd-table-tr-checked');
    cy.get('output[aria-label="Selected rows"]').should('have.text', 'None');
  });

  it('normalizes a controlled linked selection and reports matching ids to its owner', () => {
    open('controlledLinkedSelection');
    const model = 'output[aria-label="Selected rows"]';
    const state = 'output[aria-label="Controlled selection"]';
    cy.get(model).should('have.text', 'None');
    cy.get(checkbox(1)).should('not.be.checked');
    cy.get(checkbox(2)).check({ force: true });
    cy.get(state).should('have.text', '2');
    cy.get(model).should('have.text', '2');
    cy.get(checkbox(3)).check({ force: true });
    cy.get(state).should('have.text', '1,2,3');
    cy.get(model).should('have.text', '1,2,3');
  });
}

export function testTableLayout(open: (name: Case) => void) {
  const view = '.sd-table-grid-viewport';
  const indexed = 'tbody tr[aria-rowindex]';
  const row = (index: number) => `tbody tr[aria-rowindex="${index}"]`;
  const outerBody = 'table[aria-label="Outer table"] > tbody[data-table-section="center"]';
  const outerTarget = `${outerBody} > tr[data-table-row="21"]`;

  function expandNestedTable() {
    cy.get(`${outerBody} > tr[data-table-row="1"] button[aria-label="Expand row"]`).click();
    cy.get('table[aria-label="Inner table"] [data-table-row="21"]').should('be.visible');
    cy.get(outerTarget).should('not.exist');
  }

  it('keeps the estimated height of an offscreen row with a matching nested key', () => {
    open('nestedDetail');
    cy.get('[role="region"][aria-label="Outer table"]').then(([viewport]) => {
      const collapsedHeight = viewport!.scrollHeight;
      expandNestedTable();
      cy.get(`${outerBody} > tr[data-table-detail]`).should(([detail]) => {
        expect(viewport!.scrollHeight).to.be.closeTo(collapsedHeight + detail!.offsetHeight, 1);
      });
    });
  });

  it('scrolls to an outer virtual row instead of the matching nested row', () => {
    open('nestedDetail');
    expandNestedTable();
    cy.contains('button', 'Scroll to start').click();
    cy.get(outerTarget).should('be.visible');
  });

  it('keeps arrow-key focus in the outer table when the nested cell ID matches', () => {
    open('nestedCellFocus');
    const outer = 'table[aria-label="Outer cell table"] > tbody[data-table-section="center"]';
    const inner = 'table[aria-label="Inner cell table"] [data-sd-cell]';
    const target = `${outer} > tr[data-table-row="2"] > [data-sd-cell]`;
    cy.get(`${outer} > tr[data-table-row="1"] button[aria-label="Expand row"]`).click();
    cy.get(inner)
      .invoke('attr', 'data-sd-cell')
      .then((id) => {
        cy.get(target).should('have.attr', 'data-sd-cell', id);
      });
    cy.get(`${outer} > tr[data-table-row="1"] > [data-sd-cell]`).focus();
    cy.press(Cypress.Keyboard.Keys.DOWN);
    cy.get(target).should('have.focus').and('have.attr', 'aria-selected', 'true');
  });

  it('keeps the outer virtual viewport size when only the inner table has a header', () => {
    open('nestedHiddenHeader');
    expandNestedTable();
    cy.get(outerBody).should(([body]) => {
      const detail = body!.querySelector<HTMLTableRowElement>(':scope > [data-table-detail]')!;
      const viewport = body!.closest('[role=region]')!;
      const visibleRows = Math.ceil((viewport.clientHeight - detail.offsetHeight) / 60);
      expect(body!.querySelectorAll(':scope > [data-table-row]')).to.have.length(visibleRows);
    });
  });

  it('aligns a measured row and its detail to the same end before and after it mounts', () => {
    open('variableScrollEnd');
    const region = '[role=region][aria-label="Measured table"]';
    const target = `${region} [data-table-row="21"]`;
    cy.get(target).should('not.exist');
    function assertEndAlignment() {
      cy.get(target).should(([row]) => {
        const viewport = row!.closest<HTMLElement>(region)!;
        const detail = row!.nextElementSibling!;
        expect(detail.hasAttribute('data-table-detail')).to.equal(true);
        expect(detail.getBoundingClientRect().bottom).to.be.closeTo(
          viewport.getBoundingClientRect().top + viewport.clientTop + viewport.clientHeight,
          2,
        );
      });
    }
    cy.contains('button', 'Scroll to end').click();
    assertEndAlignment();
    cy.contains('button', 'Scroll to end').click();
    assertEndAlignment();
  });

  it('keeps fixed column shadows from creating vertical overflow', () => {
    open('pinnedColumnsWithoutScroll');
    cy.get(`${view} tbody tr:last-child .sd-table-col-fixed-left-last`).should('exist');
    cy.get(`${view} tbody tr:last-child .sd-table-col-fixed-right-first`).should('exist');
    checkTableNoVerticalOverflow(view);
  });

  it('reserves and covers the sticky header offset when virtualizing rows', () => {
    open('stickyHeaderOffset');
    checkTableOffsetHeader(view);
    cy.contains('button', 'Scroll to start').click();
    cy.get('[data-table-row="21"]').should(([row]) => {
      const header = row!.closest('table')!.tHead!.getBoundingClientRect();
      expect(row!.getBoundingClientRect().top).to.be.closeTo(header.bottom, 1);
    });
  });

  it('keeps the top pinned row flush with a fractional-height header while scrolling', () => {
    open('pinnedScroll');
    checkTablePinnedHeader(view);
  });

  it('scrolls a virtual row below the pinned rows for start and nearest alignment', () => {
    open('pinnedScroll');
    const target = '[data-table-row="21"]';
    const pinned = 'tbody[data-table-section="top"]';
    function assertTargetBelowPinned() {
      cy.get(target).should(([row]) => {
        const pinnedBottom = row!
          .closest('table')!
          .querySelector(pinned)!
          .getBoundingClientRect().bottom;
        expect(row!.getBoundingClientRect().top).to.be.closeTo(pinnedBottom, 1);
      });
    }
    cy.get(target).should('not.exist');
    cy.contains('button', 'Scroll to start').click();
    assertTargetBelowPinned();
    cy.get(view).then(([element]) => {
      cy.wrap(element).scrollTo(0, element!.scrollTop + 20);
    });
    cy.contains('button', 'Scroll to nearest').click();
    assertTargetBelowPinned();
  });

  it('scrolls a virtual row above the bottom pinned rows for end and nearest alignment', () => {
    open('pinnedScroll');
    const target = '[data-table-row="21"]';
    function assertTargetAbovePinned() {
      cy.get(target).should(([row]) => {
        const pinnedTop = row!
          .closest('table')!
          .querySelector('tbody[data-table-section="bottom"]')!
          .getBoundingClientRect().top;
        expect(row!.getBoundingClientRect().bottom).to.be.closeTo(pinnedTop, 1);
      });
    }
    cy.contains('button', 'Scroll to end').click();
    assertTargetAbovePinned();
    cy.get(view).then(([element]) => {
      cy.wrap(element).scrollTo(0, element!.scrollTop - 20);
    });
    cy.contains('button', 'Scroll to nearest').click();
    assertTargetAbovePinned();
  });

  it('resolves the scroll index in the row model before excluding pinned rows', () => {
    open('indexedScroll');
    const target = '[data-table-row="21"]';
    cy.contains('button', 'Scroll to start').click();
    cy.get(target).should(([row]) => {
      const pinnedBottom = row!
        .closest('table')!
        .querySelector('tbody[data-table-section="top"]')!
        .getBoundingClientRect().bottom;
      expect(row!.getBoundingClientRect().top).to.be.closeTo(pinnedBottom, 1);
    });
  });

  it('reconciles operation pinning while keeping pinned data columns', () => {
    open('operationPin');
    cy.contains('th', 'Selection').should('not.exist');
    cy.contains('button', 'Toggle operation pinning').click();
    cy.contains('th', 'Selection').should('have.class', 'sd-table-col-fixed-left');
    cy.contains('th', 'Name').should('have.class', 'sd-table-col-fixed-left');
    cy.contains('th', 'Team').should('have.class', 'sd-table-col-fixed-right');
    cy.contains('button', 'Toggle operation pinning').click();
    cy.contains('th', 'Selection').should('not.have.class', 'sd-table-col-fixed-left');
    cy.contains('th', 'Name').should('have.class', 'sd-table-col-fixed-left');
    cy.contains('th', 'Team').should('have.class', 'sd-table-col-fixed-right');
  });

  const firstHandle = 'thead th:first-child button[aria-label="Resize column"]';
  const firstWidth = (width: number) =>
    cy
      .get('thead th')
      .first()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(width, 0.1);
      });

  function resizePointer(
    handle: string,
    delta: number,
    pointerType: 'mouse' | 'touch',
    during?: () => void,
    releaseDelta = delta,
  ) {
    cy.get(handle).then(([button]) => {
      const x = button!.getBoundingClientRect().left + 4;
      const event = {
        eventConstructor: 'PointerEvent',
        pointerId: 1,
        pointerType,
        isPrimary: true,
        button: 0,
        force: true,
      };
      cy.wrap(button).trigger('pointerdown', { ...event, clientX: x, buttons: 1 });
      cy.wrap(button).trigger('pointermove', { ...event, clientX: x + delta, buttons: 1 });
      during?.();
      cy.wrap(button).trigger('pointerup', { ...event, clientX: x + releaseDelta, buttons: 0 });
    });
  }

  it('breaks vertical cell spans before inserted detail rows and restores them on collapse', () => {
    open('details');
    cy.contains('td', 'Shared').should('have.attr', 'rowspan', '3');
    cy.get('tbody button[aria-label="Expand row"]').first().click();
    cy.get('tbody tr')
      .eq(1)
      .find('td')
      .should('have.attr', 'colspan', '3')
      .and('have.text', 'Detail 1');
    cy.get('tbody tr').eq(2).contains('td', 'Shared').should('have.attr', 'rowspan', '2');
    cy.get('tbody tr').first().contains('td', 'Shared').should('have.attr', 'rowspan', '1');
    cy.get('tbody button[aria-label="Collapse row"]').click();
    cy.contains('td', 'Shared').should('have.attr', 'rowspan', '3');
  });

  it('keeps fully covered rows 40px high in every virtual window', () => {
    open('covered');
    cy.get<HTMLTableRowElement>(row(3)).should(($row) => {
      expect($row[0]!.cells).to.have.length(0);
      expect($row[0]!.getBoundingClientRect().height).to.be.closeTo(40, 0.1);
    });
    cy.get(view).then(([viewport]) => {
      const height = viewport!.scrollHeight;
      cy.wrap(viewport).scrollTo(0, 513);
      cy.get(indexed).first().should('not.have.attr', 'aria-rowindex', '2');
      cy.get(view).should(([scrolled]) => expect(scrolled!.scrollHeight).to.equal(height));
      cy.get(view).scrollTo('bottom');
      cy.get(row(41)).should(([last]) =>
        expect(last!.getBoundingClientRect().height).to.be.closeTo(40, 0.1),
      );
      cy.get(view).should(([scrolled]) => expect(scrolled!.scrollHeight).to.equal(height));
    });
  });

  it('uses body coordinates and follows the end of a Shift selection across virtual windows', () => {
    open('window');
    cy.get(view).scrollTo(0, 40);
    cy.get(row(2)).should('contain.text', 'Row 1').and('be.visible');
    cy.get(view).scrollTo('top');
    cy.get(`${row(2)} td`)
      .focus()
      .type('{enter}');
    for (let index = 2; index <= 8; index++) {
      cy.focused().type('{shift}{downarrow}');
      cy.focused().should('have.text', `Row ${index}`).and('have.attr', 'aria-selected', 'true');
    }
    cy.get(view).should(([viewport]) => expect(viewport!.scrollTop).to.be.greaterThan(40));
    cy.get(view).scrollTo('top');
    cy.get(`${row(2)} td`).should('have.attr', 'aria-selected', 'true');
  });

  it('resumes client sorting when an option is removed and repairs the tab stop after hiding a column', () => {
    open('options');
    cy.contains('thead button', 'Rank').click();
    cy.get('tbody tr').first().should('contain.text', 'Row 3');
    cy.contains('button', 'Client sort').click();
    cy.get('tbody tr').first().should('contain.text', 'Row 1');
    cy.contains('tbody td', 'Row 1').focus().type('{enter}');
    cy.contains('button', 'Hide names').click();
    cy.get('td[tabindex="0"]').should('have.length', 1).and('have.text', '1');
    cy.get('td[tabindex="0"]').focus().type('{downarrow}');
    cy.focused().should('have.text', '2');
  });

  it('honors each auto column minimum', () => {
    open('minimum');
    cy.contains('th', 'Name').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.at.least(400),
    );
    cy.contains('th', 'Rank').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.at.least(144),
    );
  });

  it('pins all widened columns to the logical edges with matching RTL shadows', () => {
    open('pinned');
    cy.get(view).then(([viewport]) => {
      viewport!.scrollLeft = -110;
    });
    cy.get(view)
      .should('have.attr', 'data-scroll-left', 'true')
      .and('have.attr', 'data-scroll-right', 'true');
    cy.get('thead th').should(([name, rank, team]) => {
      const bounds = name!.closest(view)!.getBoundingClientRect();
      const first = name!.getBoundingClientRect();
      const second = rank!.getBoundingClientRect();
      expect(first.width).to.be.closeTo(200, 1);
      expect(first.right).to.be.closeTo(bounds.right, 1);
      expect(second.right).to.be.closeTo(first.left, 1);
      expect(team!.getBoundingClientRect().left).to.be.closeTo(bounds.left, 1);
      expect(getComputedStyle(rank!, '::after').boxShadow).not.to.equal('none');
      expect(getComputedStyle(team!, '::after').boxShadow).not.to.equal('none');
    });
  });

  it('resizes proportionally widened fixed columns by a single visible keyboard step', () => {
    open('pinnedResize');
    const expectWidths = (widths: number[]) => {
      cy.get('thead th').should(($headers) => {
        widths.forEach((width, index) =>
          expect($headers[index]!.getBoundingClientRect().width).to.be.closeTo(width, 0.1),
        );
      });
    };
    expectWidths([200, 200, 200]);
    const handle = 'thead th:first-child button[aria-label="Resize column"]';
    cy.get(handle).focus().type('{rightarrow}');
    expectWidths([210, 195, 195]);
    cy.get(handle).type('{rightarrow}');
    expectWidths([220, 190, 190]);
    cy.get(handle).type('{leftarrow}');
    expectWidths([210, 195, 195]);
  });

  it('tracks the pointer when resizing proportionally widened fixed columns', () => {
    open('pinnedResize');
    const expectWidth = () =>
      cy
        .get('thead th')
        .first()
        .should(([header]) => {
          expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 0.1);
        });
    resizePointer(firstHandle, 50, 'mouse', expectWidth);
    expectWidth();
  });

  it('narrows an exact-fit fixed column by the full keyboard step', () => {
    open('exactFitResize');
    firstWidth(100);
    cy.get(firstHandle).focus().type('{leftarrow}');
    firstWidth(90);
    cy.get('thead th')
      .eq(1)
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(105, 0.1);
      });
  });

  it('narrows a stretched fixed column down to its visible minimum with keys and dragging', () => {
    open('minSizeResize');
    firstWidth(200);
    cy.get(firstHandle).focus().type('{leftarrow}');
    firstWidth(190);
    resizePointer(firstHandle, -30, 'mouse');
    firstWidth(160);
    resizePointer(firstHandle, -100, 'mouse');
    firstWidth(100);
    cy.get(firstHandle).dblclick();
    firstWidth(200);
  });

  it('keeps the requested width when all columns already have sizing state', () => {
    open('controlledWidthsResize');
    cy.get(firstHandle).focus().type('{leftarrow}');
    firstWidth(190);
    cy.get('thead th')
      .eq(1)
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(205, 0.1);
      });
    cy.get(firstHandle).type('{rightarrow}');
    firstWidth(200);
    cy.get('table').should(([table]) => {
      expect(table!.getBoundingClientRect().width).to.be.closeTo(600, 0.1);
    });
  });

  it('widens an overflowing table without narrowing its other columns', () => {
    open('overflowingWidthsResize');
    cy.get(firstHandle).focus().type('{rightarrow}');
    cy.get('thead th').should((headers) => {
      const widths = [...headers].map((header) => Math.round(header.getBoundingClientRect().width));
      expect(widths).to.deep.equal([210, 200, 200]);
    });
    cy.get(view).should(([viewport]) => expect(viewport!.scrollWidth).to.equal(610));
  });

  it('fills scroll.x using declared-width columns after the automatic column reaches its maximum', () => {
    open('limitedAutomaticWidth');
    cy.get('thead th').should((headers) => {
      const widths = [...headers].map((header) => Math.round(header.getBoundingClientRect().width));
      expect(widths).to.deep.equal([150, 225, 225]);
    });
    cy.get('table').should(([table]) => {
      expect(table!.getBoundingClientRect().width).to.be.closeTo(600, 0.1);
    });
  });

  it('keeps the full resize step when the last automatic column becomes explicit', () => {
    open('lastAutoResize');
    cy.get('thead th')
      .last()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
      });
    cy.get('thead th:last-child button[aria-label="Resize column"]').focus().type('{leftarrow}');
    cy.get('thead th')
      .last()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(190, 0.1);
      });
    firstWidth(205);
  });

  const endCells = 'thead th:last-child, tbody td:last-child';
  const expectEndCellsAtEdge = (element: Element, cells: Iterable<Element>, rtl: boolean) => {
    const left = element.getBoundingClientRect().left + element.clientLeft;
    const edge = rtl ? left : left + element.clientWidth;
    for (const cell of cells) {
      expect(cell.getBoundingClientRect()[rtl ? 'left' : 'right']).to.be.closeTo(edge, 0.1);
    }
  };
  const expectPinnedEnd = (rtl: boolean, width: number) => {
    cy.get(view)
      .should(([viewport]) => expect(viewport!.scrollWidth).to.equal(width))
      .then(([viewport]) => {
        const max = viewport!.scrollWidth - viewport!.clientWidth;
        const middle = Math.floor(max / 2);
        const offsets = middle > 150 ? [0, 150, middle, max, 0] : [0, middle, max, 0];
        for (const offset of offsets) {
          cy.get(view).then(([element]) => {
            element!.scrollLeft = rtl ? -offset : offset;
          });
          cy.get(endCells).should((cells) => {
            expect(cells).to.have.length(2);
            const element = cells[0]!.closest(view)!;
            expect(Math.abs(element.scrollLeft)).to.equal(offset);
            expectEndCellsAtEdge(element, cells, rtl);
          });
        }
      });
  };

  for (const direction of ['ltr', 'rtl'] as const) {
    const rtl = direction === 'rtl';
    it(`keeps scroll.x and pins capped columns at the ${direction} scroll end`, () => {
      open(rtl ? 'cappedWidthsResizeRtl' : 'cappedWidthsResize');
      cy.get(firstHandle)
        .focus()
        .type(rtl ? '{rightarrow}' : '{leftarrow}');
      firstWidth(190);
      cy.get('thead th').should((headers) => {
        expect(headers[1]!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
        expect(headers[2]!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
      });
      cy.get('table').should(([table]) => {
        expect(table!.getBoundingClientRect().width).to.be.closeTo(600, 0.1);
      });
      expectPinnedEnd(rtl, 600);
    });
    it(`keeps end-pinned cells visible across large ${direction} scroll gaps`, () => {
      open(rtl ? 'wideCappedWidthsRtl' : 'wideCappedWidths');
      cy.get('thead th').should((headers) => {
        expect([...headers].map((header) => header.getBoundingClientRect().width)).to.deep.equal([
          200, 200, 200,
        ]);
      });
      expectPinnedEnd(rtl, 1200);
      cy.get(view).then(async ([element]) => {
        const viewport = element!;
        const cells = viewport.querySelectorAll(endCells);
        const win = viewport.ownerDocument.defaultView!;
        const end = viewport.scrollWidth - viewport.clientWidth;
        const deadline = performance.now() + 2000;
        viewport.scrollTo({ left: rtl ? -end : end, behavior: 'smooth' });
        let offset = 0;
        let reachedMiddle = false;
        do {
          await new Promise<void>((resolve) => win.requestAnimationFrame(() => resolve()));
          offset = Math.abs(viewport.scrollLeft);
          reachedMiddle ||= offset > 0 && offset < end;
          expectEndCellsAtEdge(viewport, cells, rtl);
        } while (offset < end && performance.now() < deadline);
        expect(reachedMiddle).to.equal(true);
        expect(offset).to.equal(end);
      });
    });
  }
  it('keeps grouped headers, row spans and the footer aligned around a wide gap', () => {
    open('wideGroupedGap');
    cy.contains('thead th', 'Group').should('have.attr', 'colspan', '4');
    cy.get('tbody tr').each((row) => {
      cy.wrap(row).children('td[aria-hidden="true"]').should('have.length', 1);
    });
    cy.contains('tbody td', 'Team 1').should('have.attr', 'rowspan', '2');
    cy.get(view).then(([element]) => {
      element!.scrollLeft = element!.scrollWidth;
    });
    cy.contains('tfoot td', 'Team total').should(([footer]) => {
      const view = footer!.closest('.sd-table-grid-viewport')!;
      const edge = view.getBoundingClientRect().left + view.clientLeft + view.clientWidth;
      expect(footer!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
      expect(footer!.getBoundingClientRect().right).to.be.closeTo(edge, 0.1);
    });
  });

  it('passes unused width from an automatic fill column to the next column with room', () => {
    open('partiallyCappedResize');
    resizePointer(firstHandle, -10, 'mouse');
    firstWidth(190);
    cy.get('thead th').should((headers) => {
      expect(headers[1]!.getBoundingClientRect().width).to.be.closeTo(203, 0.1);
      expect(headers[2]!.getBoundingClientRect().width).to.be.closeTo(207, 0.1);
    });
  });

  it('commits touch resizing at the release position in onEnd mode', () => {
    open('pinnedResizeOnEnd');
    resizePointer(
      firstHandle,
      30,
      'touch',
      () => {
        cy.get('thead th')
          .first()
          .should('have.class', 'sd-table-th-resizing')
          .should(([header]) => {
            expect(header!.getBoundingClientRect().width).to.be.closeTo(200, 0.1);
          });
      },
      50,
    );
    cy.get('thead th')
      .first()
      .should('not.have.class', 'sd-table-th-resizing')
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 0.1);
      });
  });

  it('aligns the RTL resize handle to the inner divider', () => {
    open('pinned');
    cy.get(firstHandle).should(([button]) => {
      const rect = button!.getBoundingClientRect();
      const header = button!.closest('th')!;
      const border = parseFloat(getComputedStyle(header).borderLeftWidth);
      expect(border).to.be.greaterThan(0);
      const divider = header.getBoundingClientRect().left + border / 2;
      expect(rect.left + rect.width / 2).to.be.closeTo(divider, 0.5);
    });
    resizePointer(firstHandle, -50, 'mouse');
    cy.get('thead th')
      .first()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 0.1);
      });
    cy.get(firstHandle).focus().type('{leftarrow}');
    cy.get('thead th')
      .first()
      .should(([header]) => {
        expect(header!.getBoundingClientRect().width).to.be.closeTo(260, 0.1);
      });
  });

  it('moves and extends selection in the physical arrow direction in RTL', () => {
    open('rtlSelection');
    const middle = () => cy.get('tbody tr').first().find('td').eq(1);
    middle().focus().type('{enter}{leftarrow}');
    cy.focused().should('have.text', 'Team 1').type('{rightarrow}');
    cy.focused().should('have.text', '1');
    cy.focused().type('{shift}{leftarrow}');
    cy.focused().should('have.text', 'Team 1');
    middle().should('have.attr', 'aria-selected', 'true');
    cy.contains('tbody td', 'Row 1').should('have.attr', 'aria-selected', 'false');
    cy.focused().type('{shift}{rightarrow}');
    cy.focused().should('have.text', '1');
    cy.get('tbody [aria-selected="true"]').should('have.length', 1);
  });

  it('resizes the leaf columns of a group by keyboard and resets pointer changes', () => {
    open('resize');
    const group = 'th[scope="colgroup"]';
    const handle = `${group} button[aria-label="Resize column"]`;
    cy.get(handle).focus().type('{rightarrow}');
    cy.contains('th', 'Name').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(104, 1),
    );
    cy.contains('th', 'Rank').should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(156, 1),
    );
    resizePointer(handle, 40, 'mouse');
    cy.get(group).should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(300, 1),
    );
    cy.get(handle).dblclick();
    cy.get(group).should(([header]) =>
      expect(header!.getBoundingClientRect().width).to.be.closeTo(250, 1),
    );
  });
}
