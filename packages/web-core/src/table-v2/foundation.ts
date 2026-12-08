import type {
  Column,
  ColumnDef,
  Header,
  Row,
  RowData,
  RowSpanContext,
  Table,
  TableFeature,
  TableOptions,
} from '@tanstack/table-core';

import {
  aggregationFns,
  assignTableAPIs,
  constructFilterFn,
  createColumnHelper,
  createExpandedRowModel,
  createFacetedMinMaxValues,
  createFacetedRowModel,
  createFacetedUniqueValues,
  createFilteredRowModel,
  createGroupedRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFns,
  filterFn_includesString,
  metaHelper,
  sortFns,
  stockFeatures,
  tableFeatures,
} from '@tanstack/table-core';
import { table_getCellSpanIndex } from '@tanstack/table-core/static-functions';

import type { TableV2ColumnMeta, TableV2Props } from './types.js';

import { distributeColumnWidth } from './column-width.js';

export const tableV2Filter = constructFilterFn({
  filter: (value, filter, row, columnId, addMeta) =>
    Array.isArray(filter)
      ? filter.includes(value)
      : filterFn_includesString(
          row,
          columnId,
          filterFn_includesString.resolveFilterValue!(filter),
          addMeta,
        ),
  autoRemove: (value) =>
    Array.isArray(value) ? value.length === 0 : filterFn_includesString.autoRemove!(value),
});

const features = tableFeatures({
  ...stockFeatures,
  // Leave unspecified columns fluid in CSS. TanStack still supplies getSize() fallbacks.
  columnSizingFeature: { ...stockFeatures.columnSizingFeature, getDefaultColumnDef: () => ({}) },
  cellSpanningFeature: {
    ...stockFeatures.cellSpanningFeature,
    constructTableAPIs(instance) {
      const table = instance as unknown as Table<typeof stockFeatures, RowData>;
      assignTableAPIs('cellSpanningFeature', table, {
        table_getCellSpanIndex: {
          fn: () => table_getCellSpanIndex(table),
          memoDeps: () => [
            table.getRowModel().rows,
            // Details can change native adjacency while the data row model stays the same.
            table.atoms.expanded?.get(),
            table.options.getIsRowExpanded,
            table.atoms.rowPinning?.get(),
            table.options.keepPinnedRows,
            table.atoms.columnVisibility?.get(),
            table.atoms.columnOrder?.get(),
            table.atoms.columnPinning?.get(),
            table.atoms.grouping?.get(),
            table.options.columns,
            table.options.defaultColumn?.spanRows,
            table.options.groupedColumnMode,
            table.options.enableCellSpanning,
          ],
        },
      });
    },
  },
  columnMeta: metaHelper<TableV2ColumnMeta>(),
  expandedRowModel: createExpandedRowModel(),
  facetedRowModel: createFacetedRowModel(),
  facetedUniqueValues: createFacetedUniqueValues(),
  facetedMinMaxValues: createFacetedMinMaxValues(),
  filteredRowModel: createFilteredRowModel(),
  groupedRowModel: createGroupedRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  aggregationFns,
  filterFns,
  sortFns,
});

export type TableV2Features = typeof features;
export const createTableV2ColumnHelper = <T extends RowData>() =>
  createColumnHelper<TableV2Features, T>();

export const selectionColumnId = '_sd_selection';
export const expansionColumnId = '_sd_expansion';
export const dragColumnId = '_sd_drag';

function breakSpansAtDetails<T extends RowData>(
  spanRows: Exclude<ColumnDef<TableV2Features, T>['spanRows'], false | undefined>,
) {
  return (context: RowSpanContext<TableV2Features, T>) =>
    !(context.previousRow.getIsExpanded() && !context.previousRow.getIsGrouped()) &&
    (typeof spanRows === 'function'
      ? spanRows(context)
      : context.value != null && Object.is(context.value, context.anchorValue));
}

export function getTableV2Columns<T extends RowData>(
  {
    columns,
    rowSelection,
    expandable,
    draggable,
  }: Pick<TableV2Props<T>, 'columns' | 'rowSelection' | 'expandable' | 'draggable'>,
  hasDetails = false,
) {
  if (hasDetails) {
    const wrap = (column: TableV2Props<T>['columns'][number]): TableV2Props<T>['columns'][number] =>
      'columns' in column && column.columns
        ? { ...column, columns: column.columns.map(wrap) }
        : column.spanRows
          ? { ...column, spanRows: breakSpansAtDetails<T>(column.spanRows) }
          : column;
    columns = columns.map(wrap);
  }
  if (!rowSelection && !expandable && !draggable) return columns;
  const operations: ColumnDef<TableV2Features, T>[] = [];
  const operation = {
    size: 48,
    enableHiding: false,
    enableResizing: false,
    enableCellSelection: false,
  };
  if (rowSelection) operations.push({ ...operation, id: selectionColumnId });
  if (expandable) operations.push({ ...operation, id: expansionColumnId });
  if (draggable) {
    const drag = typeof draggable === 'object' ? draggable : {};
    operations.push({
      ...operation,
      id: dragColumnId,
      size: drag.width ?? operation.size,
      header: drag.title ?? '',
    });
  }
  return [...operations, ...columns];
}

export function getTableV2Options<T extends RowData>(
  props: TableV2Props<T>,
  columns: TableV2Props<T>['columns'],
  hasDetails = false,
): TableOptions<TableV2Features, T> {
  const { rowKey } = props;
  const defaultColumn = props.options?.defaultColumn;
  return {
    features,
    columns,
    data: props.data,
    enableCellSelection: false,
    enableColumnResizing: props.columnResizable ?? false,
    enableRowSelection: !!props.rowSelection,
    enableMultiRowSelection: props.rowSelection !== 'radio',
    enableSubRowSelection: props.rowSelection !== 'radio',
    columnResizeMode: 'onChange',
    manualPagination: !props.pagination,
    ...(rowKey === undefined
      ? {}
      : {
          getRowId: typeof rowKey === 'function' ? rowKey : (row: T) => String(row[rowKey]),
        }),
    ...(hasDetails && { getRowCanExpand: () => true }),
    ...props.options,
    defaultColumn: {
      enableSorting: false,
      enableColumnFilter: false,
      filterFn: tableV2Filter,
      sortDescFirst: false,
      ...defaultColumn,
      ...(hasDetails &&
        defaultColumn?.spanRows && {
          spanRows: breakSpansAtDetails<T>(defaultColumn.spanRows),
        }),
    },
  };
}

export function createTableV2OptionsResolver<T extends RowData>(): {
  resolve: (
    props: TableV2Props<T>,
    columns: TableV2Props<T>['columns'],
    hasDetails: boolean,
  ) => TableOptions<TableV2Features, T>;
  connect: (instance: Table<TableV2Features, T>) => void;
} {
  type Options = TableOptions<TableV2Features, T>;
  let current: Options;
  let appliedKeys: string[] = [];
  let table: Table<TableV2Features, T> | undefined;
  let defaults: Record<string, unknown> | undefined;
  const merge: NonNullable<Options['mergeOptions']> = (previous, incoming) => {
    const result = {
      ...(current.mergeOptions?.(previous, incoming) ?? { ...previous, ...incoming }),
      mergeOptions: merge,
    };
    const entries: Record<string, unknown> = result;
    // The adapters merge with the previous options, so restore defaults for removed keys.
    for (const key of appliedKeys) {
      if (Object.hasOwn(current, key) && current[key as keyof Options] !== undefined) continue;
      defaults ??= Object.assign(
        {},
        ...(Object.values(table!._features) as TableFeature[]).map((feature) =>
          feature.getDefaultTableOptions?.(table!),
        ),
      );
      if (Object.hasOwn(defaults!, key)) entries[key] = defaults![key];
      else delete entries[key];
    }
    appliedKeys = Object.keys(current);
    return result;
  };
  return {
    resolve(props: TableV2Props<T>, columns: TableV2Props<T>['columns'], hasDetails: boolean) {
      current = getTableV2Options(props, columns, hasDetails);
      return { ...current, mergeOptions: merge };
    },
    connect(instance: Table<TableV2Features, T>) {
      if (table) return;
      table = instance;
      appliedKeys = Object.keys(current);
      // The Vue adapter installs its own merger during construction.
      if (table.options.mergeOptions !== merge) {
        table.setOptions((previous) => ({ ...previous, mergeOptions: merge }));
      }
    },
  };
}

export function getTableV2Classes(
  prefix: string,
  props: Pick<TableV2Props<RowData>, 'bordered' | 'hoverable' | 'size' | 'stripe' | 'stickyHeader'>,
) {
  const { bordered = true, hoverable = true, size = 'large', stripe, stickyHeader } = props;
  const border =
    typeof bordered === 'object' ? { wrapper: true, ...bordered } : { wrapper: bordered };
  return [
    prefix,
    `${prefix}-v2`,
    `${prefix}-size-${size}`,
    border.wrapper && `${prefix}-border`,
    border.cell && `${prefix}-border-cell`,
    !border.cell && border.headerCell && `${prefix}-border-header-cell`,
    !border.cell && border.bodyCell && `${prefix}-border-body-cell`,
    hoverable && `${prefix}-hover`,
    stripe && `${prefix}-stripe`,
    stickyHeader && `${prefix}-v2-sticky`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function getTableV2VisibleColumns<T extends RowData>(table: Table<TableV2Features, T>) {
  return [
    ...table.getStartVisibleLeafColumns(),
    ...table.getCenterVisibleLeafColumns(),
    ...table.getEndVisibleLeafColumns(),
  ];
}

export function getTableV2Layout<T extends RowData>(
  table: Table<TableV2Features, T>,
  scrollWidth?: number | string,
  availableWidth = 0,
) {
  const columns = getTableV2VisibleColumns(table);
  const sizing = table.atoms.columnSizing.get();
  const tracks = columns.map((column) => {
    const resized = sizing[column.id] !== undefined;
    const automatic = !resized && column.columnDef.size === undefined && !column.getIsPinned();
    const maximum = column.columnDef.maxSize ?? Infinity;
    const width = automatic ? Math.min(column.columnDef.minSize ?? 144, maximum) : column.getSize();
    return { column, resized, automatic, maximum, width };
  });
  const baseWidth = tracks.reduce((sum, track) => sum + track.width, 0);
  const automatic = tracks.filter((track) => track.automatic);
  const unresized = tracks.filter((track) => !track.resized);
  // Keep pinned widths stable when a center column can fill the table.
  const center =
    !automatic.length && table.getIsSomeColumnsPinned()
      ? unresized.filter(({ column }) => !column.getIsPinned()).at(-1)
      : undefined;
  let remaining = Math.max(0, availableWidth - baseWidth);
  function fill(columns: typeof tracks, equal = false) {
    if (!columns.length || remaining <= 0) return;
    const shares = distributeColumnWidth(
      remaining,
      columns.map((track) => ({
        weight: equal ? 1 : track.width,
        capacity: track.maximum - track.width,
      })),
    );
    columns.forEach((track, index) => {
      const share = shares[index]!;
      track.width += share;
      remaining -= share;
    });
  }
  fill(automatic, true);
  if (center) fill([center]);
  if (remaining > 0) fill(unresized.filter((track) => !track.automatic && track !== center));
  const total = tracks.reduce((sum, track) => sum + track.width, 0);
  let start = 0;
  const positions = new Map<string, { width: number; start: number; end: number }>();
  for (const { column, width } of tracks) {
    positions.set(column.id, {
      width,
      start,
      end: Math.max(0, total - start - width),
    });
    start += width;
  }
  const width = typeof scrollWidth === 'number' ? `${scrollWidth}px` : scrollWidth;
  const hasMeasuredTracks = availableWidth > 0 && tracks.length > 0;
  const spare = hasMeasuredTracks ? Math.max(0, availableWidth - total) : 0;
  const endIndex = spare ? tracks.findIndex(({ column }) => column.getIsPinned() === 'end') : -1;
  // Keep the unused width before the end-pinned columns so sticky positioning stays native.
  const gap = endIndex >= 0 ? { index: endIndex, width: spare } : undefined;
  return {
    tracks,
    positions,
    availableWidth,
    gap,
    // Measure the requested width independently of a previous resize that overflowed it.
    probeStyle: { width, minWidth: '100%' },
    // Table padding keeps the minimum width without giving leftover space to capped columns.
    style: {
      boxSizing: 'border-box' as const,
      width: hasMeasuredTracks ? `${Math.max(total, availableWidth)}px` : width,
      minWidth: hasMeasuredTracks ? undefined : `max(100%, ${total}px)`,
      paddingInlineEnd: spare && !gap ? `${spare}px` : undefined,
    },
  };
}

export type TableV2ColumnPositions = ReturnType<typeof getTableV2Layout>['positions'];
export type TableV2ResizeLayout = Pick<
  ReturnType<typeof getTableV2Layout>,
  'positions' | 'availableWidth'
>;

export function getTableV2HeaderText<T extends RowData>(column: Column<TableV2Features, T>) {
  return typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id;
}

export function getTableV2FooterGroups<T extends RowData>(table: Table<TableV2Features, T>) {
  return table.getFooterGroups().filter((group) =>
    group.headers.some((header) => {
      const footer = header.column.columnDef.footer;
      return !header.isPlaceholder && footer != null && footer !== '';
    }),
  );
}

export function getTableV2HeaderCells<T extends RowData>(
  headers: readonly Header<TableV2Features, T>[],
  gapIndex?: number,
) {
  const cells: ({ header: Header<TableV2Features, T>; colSpan: number } | null)[] = [];
  for (const header of headers) {
    let colSpan = header.colSpan;
    if (gapIndex !== undefined) {
      const start = header.getLeafHeaders()[0]!.index;
      if (start >= gapIndex) {
        cells.push(null);
        gapIndex = undefined;
      } else if (start + colSpan > gapIndex) {
        // A grouped header crossing the boundary covers the gap in this header row.
        colSpan++;
        gapIndex = undefined;
      }
    }
    cells.push({ header, colSpan });
  }
  if (gapIndex !== undefined) cells.push(null);
  return cells;
}

export function getTableV2BodyCells<T extends RowData>(
  row: Row<TableV2Features, T>,
  hasGap: boolean,
) {
  const cells = row.getVisibleCells().filter((cell) => !cell.getIsCovered());
  if (!hasGap) return cells;
  // Body colspans stop at pin boundaries, even when an end cell is covered by a rowspan.
  const index = cells.findIndex(({ column }) => column.getIsPinned() === 'end');
  const gapIndex = index < 0 ? cells.length : index;
  return [...cells.slice(0, gapIndex), null, ...cells.slice(gapIndex)];
}

export function getTableV2ColumnStyle<T extends RowData>(
  column: Column<TableV2Features, T>,
  positions: TableV2ColumnPositions,
) {
  const pinned = column.getIsPinned();
  return {
    textAlign: column.columnDef.meta?.align,
    insetInlineStart: pinned === 'start' ? `${positions.get(column.id)!.start}px` : undefined,
    insetInlineEnd: pinned === 'end' ? `${positions.get(column.id)!.end}px` : undefined,
  };
}

export function getTableV2PinClass<T extends RowData>(
  prefix: string,
  column: Column<TableV2Features, T>,
  edge = column,
) {
  const pinned = column.getIsPinned();
  if (!pinned) return;
  const columns =
    pinned === 'start'
      ? column.table.getStartVisibleLeafColumns()
      : column.table.getEndVisibleLeafColumns();
  const last = pinned === 'start';
  const side = `${prefix}-col-fixed-${last ? 'left' : 'right'}`;
  return edge === columns.at(last ? -1 : 0) ? `${side} ${side}-${last ? 'last' : 'first'}` : side;
}

export function getTableV2HeaderPosition<T extends RowData>(
  prefix: string,
  header: Header<TableV2Features, T>,
  positions: TableV2ColumnPositions,
) {
  const { column } = header;
  const leaves = header.getLeafHeaders().filter((leaf) => leaf.subHeaders.length === 0);
  const first = leaves[0]!.column;
  const pinned = first.getIsPinned();
  const edge =
    pinned && leaves.every((leaf) => leaf.column.getIsPinned() === pinned)
      ? pinned === 'start'
        ? first
        : leaves.at(-1)!.column
      : undefined;
  return {
    className:
      edge && getTableV2PinClass(prefix, edge, pinned === 'start' ? leaves.at(-1)!.column : first),
    style: {
      ...(edge && getTableV2ColumnStyle(edge, positions)),
      textAlign: column.columnDef.meta?.align ?? (column.columns.length ? 'center' : undefined),
    } as const,
  };
}

export function getTableV2RowSections<T extends RowData>(table: Table<TableV2Features, T>) {
  return {
    top: table.getTopRows(),
    center: table.getIsSomeRowsPinned() ? table.getCenterRows() : table.getRowModel().rows,
    bottom: table.getBottomRows(),
  };
}

export const initialTableV2Viewport = {
  top: 0,
  height: 1,
  width: 0,
  header: 0,
  left: false,
  right: false,
  rtl: false,
};

export function observeTableV2Viewport(viewport: HTMLElement, update: () => void) {
  let frame = 0;
  const observer = new ResizeObserver(() => {
    if (frame) return;
    // Updating tracks can resize the observed table again.
    frame = requestAnimationFrame(() => {
      frame = 0;
      update();
    });
  });
  observer.observe(viewport);
  const table = viewport.querySelector('table')!;
  // The width probe resolves CSS lengths independently of the table's current tracks.
  observer.observe(viewport.firstElementChild!.firstElementChild!);
  observer.observe(table);
  if (table.tHead) observer.observe(table.tHead);
  update();
  return () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
  };
}

export function measureTableV2Viewport(
  viewport: HTMLElement,
  previous: typeof initialTableV2Viewport,
  virtual: boolean,
) {
  const max = viewport.scrollWidth - viewport.clientWidth;
  const rtl = getComputedStyle(viewport).direction === 'rtl';
  const leftOffset = rtl ? max + viewport.scrollLeft : viewport.scrollLeft;
  const head = viewport.querySelector('thead')!;
  const next = {
    top: virtual ? viewport.scrollTop : 0,
    height: viewport.clientHeight || 1,
    width: viewport.firstElementChild!.firstElementChild!.getBoundingClientRect().width,
    header: head.offsetHeight,
    left: leftOffset > 1,
    right: max - leftOffset > 1,
    rtl,
  };
  return next.top === previous.top &&
    next.height === previous.height &&
    next.width === previous.width &&
    next.header === previous.header &&
    next.left === previous.left &&
    next.right === previous.right &&
    next.rtl === previous.rtl
    ? previous
    : next;
}

export function getTableV2RowWindow<T extends RowData>(
  table: Table<TableV2Features, T>,
  rows: ReturnType<typeof getTableV2RowSections<T>>['center'],
  settings: TableV2Props<T>['virtualListProps'],
  viewport: { top: number; height: number; header: number },
  hasDetails: boolean,
  stickyHeader: boolean,
) {
  if (
    !settings ||
    !Number.isFinite(settings.itemSize) ||
    settings.itemSize < 32 ||
    !viewport.height ||
    hasDetails
  )
    return undefined;

  const { itemSize, overscan = 5 } = settings;
  const buffer = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 5;
  const visibleTop = Math.max(0, viewport.top - (stickyHeader ? 0 : viewport.header));
  const visibleBottom = Math.max(0, viewport.top + viewport.height - viewport.header);
  const start = Math.max(0, Math.min(rows.length - 1, Math.floor(visibleTop / itemSize)) - buffer);
  // Keep both ends of every intersecting rowspan in the same native table section.
  const spans = Object.values(table.getCellSpanIndex().rowSpans);
  const pinnedCount = table.getTopRows().length;
  let first = start;
  while (first > 0 && spans.some((span) => span[pinnedCount + first] === 0)) first--;
  let end = Math.min(rows.length, Math.max(first, Math.ceil(visibleBottom / itemSize) + buffer));
  while (end < rows.length && spans.some((span) => span[pinnedCount + end] === 0)) end++;
  return {
    first,
    top: first * itemSize,
    bottom: (rows.length - end) * itemSize,
    rows: rows.slice(first, end),
    itemSize,
  };
}

export function getTableV2BodySections<T extends RowData>(
  sections: ReturnType<typeof getTableV2RowSections<T>>,
  window: ReturnType<typeof getTableV2RowWindow<T>>,
) {
  const { top, center, bottom } = sections;
  return [
    ...(top.length ? [{ kind: 'top', rows: top, first: 0, before: [], after: 0 }] : []),
    {
      kind: 'center',
      rows: window?.rows ?? center,
      first: top.length + (window?.first ?? 0),
      // An extra zero-height spacer preserves nth-child striping after an even offset.
      before: window?.top ? (window.first % 2 ? [window.top] : [window.top, 0]) : [],
      after: window?.bottom ?? 0,
    },
    ...(bottom.length
      ? [{ kind: 'bottom', rows: bottom, first: top.length + center.length, before: [], after: 0 }]
      : []),
  ];
}
