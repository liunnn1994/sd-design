import type {
  Column,
  ColumnDef,
  Header,
  Row,
  RowData,
  RowSelectionState,
  RowSpanContext,
  Table,
  TableFeature,
  TableOptions,
  TableState,
  Updater,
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
  functionalUpdate,
  makeObjectMap,
  memo,
  metaHelper,
  sortFns,
  stateSlicesEqual,
  stockFeatures,
  tableFeatures,
} from '@tanstack/table-core';
import {
  isRowSelected,
  table_autoResetPageIndex,
  table_getCellSpanIndex,
} from '@tanstack/table-core/static-functions';

import type { TableColumnMeta, TablePagePosition, TableProps, TableScrollTarget } from './types.js';

import { OverlayScrollbars } from '../scrollbar/engine.js';
import { getScrollbarOptions } from '../scrollbar/options.js';
import { distributeColumnWidth } from './column-width.js';
import { summarizeTableValues } from './data.js';
import { computeTableSpans } from './span.js';

export const tableFilter = constructFilterFn({
  resolveFilterValue: (filter) => {
    if (!Array.isArray(filter)) return filterFn_includesString.resolveFilterValue!(filter);
    // Vue's reactive includes also matches raw objects behind proxies.
    if (filter.some((value) => value !== null && typeof value === 'object')) return filter;
    return new Set(filter);
  },
  filter: (value, filter, row, columnId, addMeta) => {
    if (filter instanceof Set) return filter.has(value);
    if (Array.isArray(filter)) return filter.includes(value);
    return filterFn_includesString(row, columnId, filter, addMeta);
  },
  autoRemove: (value) =>
    Array.isArray(value) ? value.length === 0 : filterFn_includesString.autoRemove!(value),
});

type PageResetAtoms = Pick<
  Table<typeof stockFeatures, RowData>['atoms'],
  'columnFilters' | 'globalFilter' | 'grouping' | 'sorting'
>;

function pageResetInputs(atoms: PageResetAtoms) {
  return [
    atoms.columnFilters.get(),
    atoms.globalFilter.get(),
    atoms.grouping.get(),
    atoms.sorting.get(),
  ];
}

const lazyPageResets = new WeakMap<readonly RowData[], ReturnType<typeof pageResetInputs>>();
const selectedGroupIds = new WeakMap<object, Set<string>>();

const features = tableFeatures({
  ...stockFeatures,
  // Leave unspecified columns fluid in CSS. TanStack still supplies getSize() fallbacks.
  columnSizingFeature: { ...stockFeatures.columnSizingFeature, getDefaultColumnDef: () => ({}) },
  rowExpandingFeature: {
    ...stockFeatures.rowExpandingFeature,
    constructTableAPIs(instance) {
      stockFeatures.rowExpandingFeature.constructTableAPIs!(instance);
      const table = instance as unknown as Table<typeof stockFeatures, RowData>;
      const toggleAllRowsExpanded = table.toggleAllRowsExpanded;
      table.toggleAllRowsExpanded = (expanded) =>
        toggleAllRowsExpanded(expanded ?? !table.getIsAllRowsExpanded());
      table.getToggleAllRowsExpandedHandler = () => () => table.toggleAllRowsExpanded();
      table.getIsSomeRowsExpanded = () =>
        table.getRowModel().flatRows.some((row) => row.getCanExpand() && row.getIsExpanded());
      table.getIsAllRowsExpanded = () => {
        let hasExpandableRow = false;
        for (const row of table.getRowModel().flatRows) {
          if (!row.getCanExpand()) continue;
          if (!row.getIsExpanded()) return false;
          hasExpandableRow = true;
        }
        return hasExpandableRow;
      };
      table.getExpandedDepth = () => {
        let depth = 0;
        for (const row of table.getRowModel().flatRows) {
          if (row.getCanExpand() && row.getIsExpanded()) depth = Math.max(depth, row.depth + 1);
        }
        return depth;
      };
    },
  },
  rowSelectionFeature: {
    ...stockFeatures.rowSelectionFeature,
    getDefaultTableOptions(instance): {
      onRowSelectionChange: (updater: Updater<RowSelectionState>) => void;
    } {
      const defaults = stockFeatures.rowSelectionFeature.getDefaultTableOptions!(instance);
      const table = instance as unknown as Table<TableFeatures, RowData>;
      return {
        ...defaults,
        onRowSelectionChange: (updater) =>
          defaults.onRowSelectionChange!((previous) =>
            normalizeLinkedSelection(table, functionalUpdate(updater, previous)),
          ),
      };
    },
    constructTableAPIs(instance) {
      stockFeatures.rowSelectionFeature.constructTableAPIs!(instance);
      const table = instance as unknown as Table<TableFeatures, RowData>;
      const source = table.atoms.rowSelection;
      const { createOptionsStore } = table._reactivity;
      let lastSelection: RowSelectionState = makeObjectMap<true>();
      // Render-phase adapters re-run the atom reader on every get.
      const readSelection = createOptionsStore
        ? () => normalizeLinkedSelection(table, source.get())
        : memo({
            memoDeps: () => [
              source.get(),
              table.options,
              table.getCoreRowModel(),
              table.atoms.grouping.get().length ? table.getGroupedRowModel() : undefined,
            ],
            fn: (selection) => {
              const next = normalizeLinkedSelection(table, selection);
              if (!stateSlicesEqual(lastSelection, next)) lastSelection = next;
              return lastSelection;
            },
          });
      table.atoms.rowSelection = table._reactivity.createReadonlyAtom(readSelection, {
        compare: createOptionsStore ? stateSlicesEqual : Object.is,
        debugName: 'table/linkedRowSelection',
      });
      table.getIsAllPageRowsSelected = () => getTablePageCheckboxState(table).modelValue;
      table.getIsSomePageRowsSelected = () => {
        const { modelValue, indeterminate } = getTablePageCheckboxState(table);
        return modelValue || indeterminate;
      };
      table.toggleAllPageRowsSelected = (value, options) => {
        table._lastSelectedRowId = null;
        const checked = value ?? !table.getIsAllPageRowsSelected();
        if (!checked && options?.deselectAll) {
          table.setRowSelection(makeObjectMap<true>());
          return;
        }
        setSelectionRows(table, table.getRowModel().rows, checked, true);
      };
      table.getToggleAllPageRowsSelectedHandler = () => (event) =>
        table.toggleAllPageRowsSelected((event as { target: HTMLInputElement }).target.checked);
    },
  },
  rowPaginationFeature: {
    ...stockFeatures.rowPaginationFeature,
    constructTableAPIs(instance) {
      stockFeatures.rowPaginationFeature.constructTableAPIs!(instance);
      const table = instance as unknown as Table<typeof stockFeatures, RowData>;
      table.autoResetPageIndex = () => {
        const { data, autoResetAll, autoResetPageIndex } = table.options;
        const lazyInputs = lazyPageResets.get(data);
        if (
          lazyInputs &&
          autoResetAll === undefined &&
          autoResetPageIndex === undefined &&
          pageResetInputs(table.atoms).every((value, index) => Object.is(value, lazyInputs[index]))
        ) {
          // Rebuilding the row model queues multiple resets for the same lazy data update.
          queueMicrotask(() => lazyPageResets.delete(data));
          return;
        }
        lazyPageResets.delete(data);
        table_autoResetPageIndex(table);
      };
    },
  },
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
  columnMeta: metaHelper<TableColumnMeta>(),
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

export type TableFeatures = typeof features;
export const createTableColumnHelper = <T extends RowData>() =>
  createColumnHelper<TableFeatures, T>();

export const selectionColumnId = '_sd_selection';
export const expansionColumnId = '_sd_expansion';
export const dragColumnId = '_sd_drag';

type TableHasDetail<T extends RowData> = (row: Row<TableFeatures, T>) => boolean;

function breakSpansAtDetails<T extends RowData>(
  spanRows: Exclude<ColumnDef<TableFeatures, T>['spanRows'], false | undefined>,
  hasDetail: TableHasDetail<T>,
) {
  return (context: RowSpanContext<TableFeatures, T>) =>
    !hasDetail(context.previousRow) &&
    (typeof spanRows === 'function'
      ? spanRows(context)
      : context.value != null && Object.is(context.value, context.anchorValue));
}

export function getTableColumns<T extends RowData>(
  {
    columns,
    rowSelection,
    expandable,
    draggable,
  }: Pick<TableProps<T>, 'columns' | 'rowSelection' | 'expandable' | 'draggable'>,
  hasDetail?: TableHasDetail<T>,
) {
  if (hasDetail) {
    const wrap = (column: TableProps<T>['columns'][number]): TableProps<T>['columns'][number] =>
      'columns' in column && column.columns
        ? { ...column, columns: column.columns.map(wrap) }
        : column.spanRows
          ? { ...column, spanRows: breakSpansAtDetails<T>(column.spanRows, hasDetail) }
          : column;
    columns = columns.map(wrap);
  }
  if (!rowSelection && !expandable && !draggable) return columns;
  const operations: ColumnDef<TableFeatures, T>[] = [];
  const operation = {
    size: 48,
    enableHiding: false,
    enableResizing: false,
    enableCellSelection: false,
  };
  const entries = [
    [selectionColumnId, rowSelection],
    [expansionColumnId, expandable],
    [dragColumnId, draggable],
  ] as const;
  for (const [id, config] of entries) {
    if (!config) continue;
    const settings = typeof config === 'object' ? config : {};
    operations.push({
      ...operation,
      id,
      size: settings.width ?? operation.size,
      header: settings.title ?? '',
    });
  }
  return [...operations, ...columns];
}

function getFixedOperations({
  rowSelection,
  expandable,
  draggable,
}: Pick<TableProps<RowData>, 'rowSelection' | 'expandable' | 'draggable'>) {
  return [
    ...(typeof rowSelection === 'object' && rowSelection.fixed ? [selectionColumnId] : []),
    ...(typeof expandable === 'object' && expandable.fixed ? [expansionColumnId] : []),
    ...(typeof draggable === 'object' && draggable.fixed ? [dragColumnId] : []),
  ];
}

export function getTableOptions<T extends RowData>(
  props: TableProps<T>,
  columns: TableProps<T>['columns'],
  hasDetail?: TableHasDetail<T>,
): TableOptions<TableFeatures, T> {
  const { rowKey, rowSelection } = props;
  const selection = typeof rowSelection === 'object' ? rowSelection : undefined;
  const radio = rowSelection === 'radio' || selection?.type === 'radio';
  const pin = (state: Partial<TableState<TableFeatures>> = {}) => {
    const start = getFixedOperations(props);
    if (!start.length) return state;
    return {
      ...state,
      columnPinning: {
        start: [...new Set([...start, ...(state?.columnPinning?.start ?? [])])],
        end: state?.columnPinning?.end?.filter((id) => !start.includes(id)) ?? [],
      },
    };
  };
  const defaultColumn = props.options?.defaultColumn;
  return {
    features,
    columns,
    data: props.data,
    enableCellSelection: false,
    enableColumnResizing: props.columnResizable ?? false,
    enableRowSelection: !!props.rowSelection,
    enableMultiRowSelection: !radio,
    enableSubRowSelection: !radio && !(selection && (selection.checkStrictly ?? true)),
    columnResizeMode: 'onChange',
    manualPagination: !props.pagination,
    ...(rowKey === undefined
      ? {}
      : {
          getRowId: (row: T, index: number) =>
            String(typeof rowKey === 'function' ? rowKey(row, index) : row[rowKey]),
        }),
    ...props.options,
    initialState: pin(props.options?.initialState),
    ...(props.options?.state?.columnPinning && { state: pin(props.options.state) }),
    defaultColumn: {
      enableSorting: false,
      enableColumnFilter: false,
      filterFn: tableFilter,
      sortDescFirst: false,
      ...defaultColumn,
      ...(hasDetail &&
        defaultColumn?.spanRows && {
          spanRows: breakSpansAtDetails<T>(defaultColumn.spanRows, hasDetail),
        }),
    },
  };
}

export function createTableOptionsResolver<T extends RowData>(): {
  resolve: (
    props: TableProps<T>,
    columns: TableProps<T>['columns'],
    hasDetail?: TableHasDetail<T>,
  ) => TableOptions<TableFeatures, T>;
  connect: (instance: Table<TableFeatures, T>) => void;
  syncOperationPinning: () => void;
} {
  type Options = TableOptions<TableFeatures, T>;
  let current: Options;
  let appliedKeys: string[] = [];
  let operationPins: string[] = [];
  let appliedPins: string[] = [];
  let table: Table<TableFeatures, T> | undefined;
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
    resolve(
      props: TableProps<T>,
      columns: TableProps<T>['columns'],
      hasDetail?: TableHasDetail<T>,
    ) {
      operationPins = getFixedOperations(props);
      current = getTableOptions(props, columns, hasDetail);
      const onRowSelectionChange = current.onRowSelectionChange;
      if (onRowSelectionChange) {
        current.onRowSelectionChange = (updater) =>
          onRowSelectionChange((previous) =>
            normalizeLinkedSelection(table!, functionalUpdate(updater, previous)),
          );
      }
      return { ...current, mergeOptions: merge };
    },
    connect(instance: Table<TableFeatures, T>) {
      if (table) return;
      table = instance;
      appliedKeys = Object.keys(current);
      appliedPins = operationPins;
      // The Vue adapter installs its own merger during construction.
      if (table.options.mergeOptions !== merge) {
        table.setOptions((previous) => ({ ...previous, mergeOptions: merge }));
      }
    },
    syncOperationPinning() {
      const previous = appliedPins;
      const next = operationPins;
      appliedPins = next;
      if (
        !table ||
        current.state?.columnPinning ||
        (previous.length === next.length && previous.every((id, index) => id === next[index]))
      )
        return;

      table.setColumnPinning((state) => ({
        start: [
          ...new Set([...next, ...(state.start ?? []).filter((id) => !previous.includes(id))]),
        ],
        end: (state.end ?? []).filter((id) => !previous.includes(id) && !next.includes(id)),
      }));
    },
  };
}

function canLinkSelection<T extends RowData>(row: Row<TableFeatures, T>) {
  return row.getCanSelectSubRows() && row.getCanMultiSelect();
}

function getLinkedSelection<T extends RowData>(
  row: Row<TableFeatures, T>,
  selection: RowSelectionState,
  rowsById: Record<string, Row<TableFeatures, T>>,
  updateParent?: (id: string, checked: boolean) => void,
): boolean | 'mixed' | undefined {
  row = rowsById[row.id] ?? row;
  const linked = canLinkSelection(row);
  let checked = false;
  let unchecked = false;
  if (linked || updateParent) {
    for (const child of row.subRows) {
      const state = getLinkedSelection(child, selection, rowsById, updateParent);
      checked ||= state === true || state === 'mixed';
      unchecked ||= state === false || state === 'mixed';
      if (!updateParent && checked && unchecked) return 'mixed';
    }
  }
  const selectable = row.getCanSelect();
  if (linked && (checked || unchecked)) {
    if (selectable) updateParent?.(row.id, checked && !unchecked);
    return checked && unchecked ? 'mixed' : checked;
  }
  return selectable ? isRowSelected(row, selection) : undefined;
}

function normalizeLinkedSelection<T extends RowData>(
  table: Table<TableFeatures, T>,
  selection: RowSelectionState,
) {
  const ids = Object.keys(selection);
  if (!ids.length) return selection;
  const { rows, flatRows, rowsById } = table.getCoreRowModel();
  const grouped = table.atoms.grouping.get().length ? table.getGroupedRowModel() : undefined;
  let knownGroups = selectedGroupIds.get(table);
  if (grouped && !knownGroups) {
    knownGroups = new Set();
    selectedGroupIds.set(table, knownGroups);
  }

  let normalized: RowSelectionState | undefined;
  function updateParent(id: string, checked: boolean) {
    const current = normalized ?? selection;
    if (checked ? Object.hasOwn(current, id) && current[id] === true : !Object.hasOwn(current, id))
      return;
    normalized ??= Object.assign(makeObjectMap<true>(), selection);
    if (checked) normalized[id] = true;
    else delete normalized[id];
  }

  // Keep unknown data IDs for server-side pagination. Only remove known synthetic groups.
  if (knownGroups) {
    for (const id of knownGroups) {
      if (!Object.hasOwn(selection, id)) knownGroups.delete(id);
    }
    for (const id of ids) {
      if (Object.hasOwn(rowsById, id)) continue;
      if (grouped && Object.hasOwn(grouped.rowsById, id)) knownGroups.add(id);
      else if (knownGroups.has(id)) updateParent(id, false);
    }
  }
  if (table.options.enableSubRowSelection === false) return normalized ?? selection;
  if (flatRows.length !== rows.length) {
    for (const row of rows) getLinkedSelection(row, selection, rowsById, updateParent);
  }
  if (grouped && knownGroups) {
    for (const row of grouped.rows) {
      getLinkedSelection(row, selection, rowsById, (id, checked) => {
        if (Object.hasOwn(rowsById, id)) return;
        if (checked) knownGroups.add(id);
        updateParent(id, checked);
      });
    }
  }
  return normalized ?? selection;
}

export function getTableCheckboxState<T extends RowData>(row: Row<TableFeatures, T>) {
  const { atoms, getCoreRowModel } = row.table;
  const selection = atoms.rowSelection.get();
  return {
    modelValue: isRowSelected(row, selection),
    indeterminate: getLinkedSelection(row, selection, getCoreRowModel().rowsById) === 'mixed',
  };
}

export function toggleTableCheckbox<T extends RowData>(
  row: Row<TableFeatures, T>,
  checked: boolean,
) {
  const { rowsById } = row.table.getCoreRowModel();
  const root = rowsById[row.id] ?? row;
  if (!canLinkSelection(root) || !root.subRows.length) {
    row.toggleSelected(checked);
    return;
  }

  setSelectionRows(row.table, [root], checked);
}

function visitSelectionRows<T extends RowData>(
  table: Table<TableFeatures, T>,
  roots: Row<TableFeatures, T>[],
  visit: (row: Row<TableFeatures, T>) => void,
) {
  const { rowsById } = table.getCoreRowModel();
  const visited = new Set<string>();
  function walk(row: Row<TableFeatures, T>) {
    if (visited.has(row.id)) return;
    visited.add(row.id);
    const node = rowsById[row.id] ?? row;
    visit(node);
    if (canLinkSelection(node)) node.subRows.forEach(walk);
  }
  roots.forEach(walk);
}

function setSelectionRows<T extends RowData>(
  table: Table<TableFeatures, T>,
  roots: Row<TableFeatures, T>[],
  checked: boolean,
  page = false,
) {
  table.setRowSelection((selection) => {
    const next = Object.assign(makeObjectMap<true>(), selection);
    visitSelectionRows(table, roots, (node) => {
      if (checked) {
        if (!node.getCanMultiSelect()) {
          for (const id of Object.keys(next)) delete next[id];
        }
        if (node.getCanSelect()) next[node.id] = true;
      } else if (!page || node.getCanSelect()) {
        delete next[node.id];
      }
    });
    return next;
  });
}

export function getTablePageCheckboxState<T extends RowData>(table: Table<TableFeatures, T>) {
  const selection = table.atoms.rowSelection.get();
  let checked = false;
  let unchecked = false;
  visitSelectionRows(table, table.getRowModel().rows, (row) => {
    if (!row.getCanSelect()) return;
    if (isRowSelected(row, selection)) checked = true;
    else unchecked = true;
  });
  return { modelValue: checked && !unchecked, indeterminate: checked && unchecked };
}

export function getTableClasses(
  prefix: string,
  props: Pick<TableProps<RowData>, 'bordered' | 'hoverable' | 'size' | 'stripe' | 'stickyHeader'>,
) {
  const { bordered = true, hoverable = true, size = 'large', stripe, stickyHeader } = props;
  const border =
    typeof bordered === 'object' ? { wrapper: true, ...bordered } : { wrapper: bordered };
  return [
    prefix,
    `${prefix}-grid`,
    `${prefix}-size-${size}`,
    border.wrapper && `${prefix}-border`,
    border.cell && `${prefix}-border-cell`,
    !border.cell && border.headerCell && `${prefix}-border-header-cell`,
    !border.cell && border.bodyCell && `${prefix}-border-body-cell`,
    hoverable && `${prefix}-hover`,
    stripe && `${prefix}-stripe`,
    (stickyHeader === 0 || stickyHeader) && `${prefix}-grid-sticky`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function getTablePaginationClasses(prefix: string, position: TablePagePosition) {
  const align = position.endsWith('l') ? 'left' : position.endsWith('r') ? 'right' : 'center';
  return [
    `${prefix}-pagination`,
    `${prefix}-pagination-${align}`,
    position.startsWith('t') && `${prefix}-pagination-top`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function getTableVisibleColumns<T extends RowData>(table: Table<TableFeatures, T>) {
  return [
    ...table.getStartVisibleLeafColumns(),
    ...table.getCenterVisibleLeafColumns(),
    ...table.getEndVisibleLeafColumns(),
  ];
}

export function getTableLayout<T extends RowData>(
  table: Table<TableFeatures, T>,
  scrollWidth?: number | string,
  availableWidth = 0,
  minWidth?: number | string,
) {
  const columns = getTableVisibleColumns(table);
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
  const minimum = typeof minWidth === 'number' ? `${minWidth}px` : minWidth;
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
    probeStyle: { width, minWidth: minimum ? `max(100%, ${minimum})` : '100%' },
    // Table padding keeps the minimum width without giving leftover space to capped columns.
    style: {
      boxSizing: 'border-box' as const,
      width: hasMeasuredTracks ? `${Math.max(total, availableWidth)}px` : width,
      minWidth: hasMeasuredTracks ? undefined : `max(100%, ${total}px)`,
      paddingInlineEnd: spare && !gap ? `${spare}px` : undefined,
    },
  };
}

export type TableColumnPositions = ReturnType<typeof getTableLayout>['positions'];
export type TableResizeLayout = Pick<
  ReturnType<typeof getTableLayout>,
  'positions' | 'availableWidth'
>;

function csvCell(value: unknown) {
  if (typeof value === 'number') return String(value);
  const text = String(value ?? '');
  // Spreadsheet applications may interpret untrusted text as formulas even in quoted cells.
  const safe = /^(?:[\t\r\n]|\s*[=+@-])/.test(text) ? "'" + text : text;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function downloadTableCsv<T extends RowData>(
  table: Table<TableFeatures, T>,
  filename = 'table.csv',
) {
  const columns = getTableVisibleColumns(table).filter((column) => column.accessorFn);
  const lines = [columns.map((column) => csvCell(getTableHeaderText(column))).join(',')];
  for (const row of table.getRowModel().rows)
    lines.push(columns.map((column) => csvCell(row.getValue(column.id))).join(','));
  const link = document.createElement('a');
  link.download = filename;
  link.href = URL.createObjectURL(
    new Blob(['\uFEFF', lines.join('\r\n')], { type: 'text/csv;charset=utf-8' }),
  );
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 0);
}

export function getTableHeaderText<T extends RowData>(column: Column<TableFeatures, T>) {
  return typeof column.columnDef.header === 'string' ? column.columnDef.header : column.id;
}

export function getTableFooterGroups<T extends RowData>(table: Table<TableFeatures, T>) {
  return table.getFooterGroups().filter((group) =>
    group.headers.some((header) => {
      const footer = header.column.columnDef.footer;
      return !header.isPlaceholder && footer != null && footer !== '';
    }),
  );
}

export function getTableSummaryRows<T extends RowData>(
  table: Table<TableFeatures, T>,
  {
    summary,
    summaryText = 'Summary',
    summarySpanMethod,
  }: Pick<TableProps<T>, 'summary' | 'summaryText' | 'summarySpanMethod'>,
  gapIndex?: number,
) {
  if (!summary) return [];
  const columns = getTableVisibleColumns(table);
  const dataColumns = columns.filter(
    ({ id }) => ![selectionColumnId, expansionColumnId, dragColumnId].includes(id),
  );
  const rows = table.getFilteredRowModel().flatRows;
  const records =
    typeof summary === 'function'
      ? summary({ columns: dataColumns, data: rows.map((row) => row.original) })
      : [
          Object.fromEntries(
            dataColumns.map((column, index) => [
              column.id,
              index === 0
                ? summaryText
                : summarizeTableValues(rows, (row) => row.getValue(column.id)),
            ]),
          ),
        ];
  const { tableSpan, removedCells } = computeTableSpans(
    records.map((raw, key) => ({ raw, key })),
    dataColumns,
    summarySpanMethod &&
      ((context) => {
        const span = summarySpanMethod(context);
        if (!span?.colspan || span.colspan <= 1) return span;
        const { column, columnIndex } = context;
        const boundary = dataColumns.findIndex(
          (next, index) =>
            index > columnIndex &&
            (next.getIsPinned() !== column.getIsPinned() ||
              columns.indexOf(next) !== columns.indexOf(column) + index - columnIndex),
        );
        return {
          ...span,
          colspan: Math.min(
            span.colspan,
            (boundary < 0 ? dataColumns.length : boundary) - columnIndex,
          ),
        };
      }),
  );
  const covered = new Set(removedCells);
  return records.map((record, rowIndex) => ({
    record,
    cells: columns.flatMap((column, index) => {
      const columnIndex = dataColumns.indexOf(column);
      const key = `${rowIndex}-${columnIndex}-${rowIndex}`;
      const [rowSpan, colSpan] = tableSpan[key] ?? [1, 1];
      const cell = {
        column,
        lastColumn: columns[index + colSpan - 1]!,
        rowSpan: Math.min(rowSpan, records.length - rowIndex),
        colSpan,
        value: columnIndex < 0 ? undefined : record[column.id],
      };
      const gap: (typeof cell | null)[] = gapIndex === index ? [null] : [];
      return covered.has(key) ? gap : [...gap, cell];
    }),
  }));
}

export function getTableHeaderCells<T extends RowData>(
  headers: readonly Header<TableFeatures, T>[],
  gapIndex?: number,
) {
  const cells: ({ header: Header<TableFeatures, T>; colSpan: number } | null)[] = [];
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

export function getTableHeaderSortAttrs<T extends RowData>(column: Column<TableFeatures, T>) {
  const sorted = column.getIsSorted();
  return sorted && column.getSortIndex() === 0
    ? ({ 'aria-sort': sorted === 'asc' ? 'ascending' : 'descending' } as const)
    : {};
}

export function getTableBodyCells<T extends RowData>(row: Row<TableFeatures, T>, hasGap: boolean) {
  const cells = row.getVisibleCells().filter((cell) => !cell.getIsCovered());
  if (!hasGap) return cells;
  // Body colspans stop at pin boundaries, even when an end cell is covered by a rowspan.
  const index = cells.findIndex(({ column }) => column.getIsPinned() === 'end');
  const gapIndex = index < 0 ? cells.length : index;
  return [...cells.slice(0, gapIndex), null, ...cells.slice(gapIndex)];
}

export function getTableColumnStyle<T extends RowData>(
  column: Column<TableFeatures, T>,
  positions: TableColumnPositions,
  lastColumn = column,
) {
  const pinned = column.getIsPinned();
  const textAlign = column.columnDef.meta?.align;
  return {
    ...(textAlign !== undefined && { textAlign }),
    ...(pinned === 'start' && { insetInlineStart: `${positions.get(column.id)!.start}px` }),
    ...(pinned === 'end' && { insetInlineEnd: `${positions.get(lastColumn.id)!.end}px` }),
  };
}

export function getTablePinClass<T extends RowData>(
  prefix: string,
  column: Column<TableFeatures, T>,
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

export function getTableHeaderPosition<T extends RowData>(
  prefix: string,
  header: Header<TableFeatures, T>,
  positions: TableColumnPositions,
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
  const textAlign = column.columnDef.meta?.align ?? (column.columns.length ? 'center' : undefined);
  return {
    className:
      edge && getTablePinClass(prefix, edge, pinned === 'start' ? leaves.at(-1)!.column : first),
    style: {
      ...(edge && getTableColumnStyle(edge, positions)),
      ...(textAlign !== undefined && { textAlign }),
    } as const,
  };
}

export function getTableRowSections<T extends RowData>(table: Table<TableFeatures, T>) {
  return {
    top: table.getTopRows(),
    center: table.getIsSomeRowsPinned() ? table.getCenterRows() : table.getRowModel().rows,
    bottom: table.getBottomRows(),
  };
}

export function getTableDetailRowIndices<T extends RowData>(
  sections: ReturnType<typeof getTableRowSections<T>>,
  hasDetail: (row: Row<TableFeatures, T>) => boolean,
) {
  const indices = new Map<string, number>();
  let count = 0;
  for (const rows of [sections.top, sections.center, sections.bottom]) {
    for (const row of rows) {
      indices.set(row.id, count++);
      if (hasDetail(row)) count++;
    }
  }
  return { indices, count };
}

export const initialTableViewport = {
  top: 0,
  height: 1,
  width: 0,
  header: 0,
  left: false,
  right: false,
  rtl: false,
};

export function connectTableScrollbar(
  viewport: HTMLElement,
  scrollbar: NonNullable<TableProps<RowData>['scrollbar']>,
  prefix: string,
) {
  if (!scrollbar) return;
  const props = typeof scrollbar === 'object' ? scrollbar : {};
  const instance = OverlayScrollbars(
    { target: viewport.parentElement!, elements: { viewport, padding: false, content: false } },
    getScrollbarOptions(
      { ...props, hide: false, disableHorizontal: false, disableVertical: false },
      prefix,
    ) as Parameters<typeof OverlayScrollbars>[1],
    props.events,
  );
  return () => instance.destroy();
}

export function observeTableViewport(viewport: HTMLElement, update: () => void) {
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

export function measureTableViewport(
  viewport: HTMLElement,
  previous: typeof initialTableViewport,
  virtual: boolean,
) {
  const max = viewport.scrollWidth - viewport.clientWidth;
  const rtl = getComputedStyle(viewport).direction === 'rtl';
  const leftOffset = rtl ? max + viewport.scrollLeft : viewport.scrollLeft;
  const head = viewport.querySelector<HTMLTableSectionElement>(':scope > table > thead');
  const next = {
    top: virtual ? viewport.scrollTop : 0,
    height: viewport.clientHeight || 1,
    width: viewport.firstElementChild!.firstElementChild!.getBoundingClientRect().width,
    header: head?.getBoundingClientRect().height ?? 0,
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

export function getTableRowWindow<T extends RowData>(
  table: Table<TableFeatures, T>,
  rows: ReturnType<typeof getTableRowSections<T>>['center'],
  settings: TableProps<T>['virtualListProps'],
  viewport: { top: number; height: number; header: number },
  hasDetails: boolean,
  stickyHeader: boolean,
  offsets?: Float64Array,
) {
  if (
    !settings ||
    !viewport.height ||
    (!offsets &&
      (hasDetails ||
        settings.itemSize === undefined ||
        !Number.isFinite(settings.itemSize) ||
        settings.itemSize < 32))
  )
    return undefined;

  const { itemSize, overscan = 5 } = settings;
  const buffer = Number.isFinite(overscan) ? Math.max(0, Math.floor(overscan)) : 5;
  const visibleTop = Math.max(0, viewport.top - (stickyHeader ? 0 : viewport.header));
  const visibleBottom = Math.max(0, viewport.top + viewport.height - viewport.header);
  const offsetAt = offsets
    ? (index: number) => offsets[index]!
    : (index: number) => index * itemSize!;
  const indexAt = offsets
    ? (offset: number) => tableIndexAtOffset(offsets, offset)
    : (offset: number) => Math.floor(offset / itemSize!);
  const start = Math.max(0, Math.min(rows.length - 1, indexAt(visibleTop)) - buffer);
  // Keep both ends of every intersecting rowspan in the same native table section.
  const spans = Object.values(table.getCellSpanIndex().rowSpans);
  const pinnedCount = table.getTopRows().length;
  let first = start;
  while (first > 0 && spans.some((span) => span[pinnedCount + first] === 0)) first--;
  const lastVisible = indexAt(visibleBottom);
  let end = Math.min(
    rows.length,
    Math.max(first, lastVisible + Number(offsetAt(lastVisible) < visibleBottom) + buffer),
  );
  while (end < rows.length && spans.some((span) => span[pinnedCount + end] === 0)) end++;
  return {
    first,
    top: offsetAt(first),
    bottom: offsetAt(rows.length) - offsetAt(end),
    rows: rows.slice(first, end),
    itemSize: offsets ? undefined : itemSize,
    offsetAt,
  };
}

export function getTableBodySections<T extends RowData>(
  sections: ReturnType<typeof getTableRowSections<T>>,
  window: ReturnType<typeof getTableRowWindow<T>>,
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

const tableCenterBody = ':scope > tbody[data-table-section="center"]';

function getTableRowHeight(row: HTMLTableRowElement) {
  const detail = row.nextElementSibling as HTMLTableRowElement | null;
  return row.offsetHeight + (detail?.hasAttribute('data-table-detail') ? detail.offsetHeight : 0);
}

export function scrollToTableRow<T extends RowData>(
  viewport: HTMLElement,
  tableInstance: Table<TableFeatures, T>,
  centerRows: readonly Row<TableFeatures, T>[],
  { index, key, align = 'nearest' }: TableScrollTarget,
  offsetAt: ((index: number) => number) | undefined,
  stickyHeight: number,
  onEstimated?: (id: string, align: NonNullable<TableScrollTarget['align']>) => void,
) {
  const id = key === undefined ? tableInstance.getRowModel().rows[index ?? -1]?.id : String(key);
  if (id === undefined) return false;
  const rowIndex = centerRows.findIndex((row) => row.id === id);
  if (rowIndex < 0) return false;

  const table = viewport.querySelector<HTMLTableElement>(':scope > table')!;
  const pinnedTop = table.querySelector(':scope > tbody[data-table-section="top"]');
  const pinnedTopHeight = pinnedTop?.getBoundingClientRect().height ?? 0;
  const topInset = stickyHeight + pinnedTopHeight;
  const pinnedBottom = table.querySelector(':scope > tbody[data-table-section="bottom"]');
  const bottomInset = pinnedBottom?.getBoundingClientRect().height ?? 0;
  const element = table.querySelector<HTMLTableRowElement>(
    `${tableCenterBody} > [data-table-row="${CSS.escape(id)}"]`,
  );
  let top: number;
  let height: number;
  if (element) {
    top =
      viewport.scrollTop +
      element.getBoundingClientRect().top -
      viewport.getBoundingClientRect().top -
      viewport.clientTop;
    height = getTableRowHeight(element);
  } else if (offsetAt) {
    const headerInset = Number.parseFloat(getComputedStyle(table).paddingBlockStart);
    top =
      headerInset +
      (table.tHead?.getBoundingClientRect().height ?? 0) +
      pinnedTopHeight +
      offsetAt(rowIndex);
    height = offsetAt(rowIndex + 1) - offsetAt(rowIndex);
  } else {
    return false;
  }

  const visibleStart = viewport.scrollTop + topInset;
  const visibleEnd = viewport.scrollTop + viewport.clientHeight - bottomInset;
  const start = top - topInset;
  const end = top + height - viewport.clientHeight + bottomInset;
  if (!element && onEstimated) {
    // Start at the estimated row start so it mounts even if preceding rows change height.
    viewport.scrollTop = start;
    onEstimated(id, align === 'nearest' ? (top < visibleStart ? 'start' : 'end') : align);
    return true;
  }
  if (align === 'start') viewport.scrollTop = start;
  else if (align === 'end') viewport.scrollTop = end;
  else if (align === 'center') viewport.scrollTop = (start + end) / 2;
  else if (top < visibleStart) viewport.scrollTop = start;
  else if (top + height > visibleEnd) viewport.scrollTop = end;
  return true;
}

function tableIndexAtOffset(offsets: Float64Array, offset: number) {
  let first = 0;
  let last = offsets.length - 1;
  while (first < last) {
    const middle = Math.ceil((first + last) / 2);
    if (offsets[middle]! <= offset) first = middle;
    else last = middle - 1;
  }
  return first;
}

export function getTableMeasuredOffsets<T extends RowData>(
  rows: readonly Row<TableFeatures, T>[],
  settings: NonNullable<TableProps<T>['virtualListProps']>,
  heights: ReadonlyMap<string, number>,
) {
  const { estimatedSize, minItemSize, itemSize } = settings;
  if (estimatedSize === undefined && minItemSize === undefined) return;
  const hint = estimatedSize ?? (typeof minItemSize === 'number' ? minItemSize : (itemSize ?? 44));
  const estimate = Number.isFinite(hint) && hint > 0 ? hint : 44;
  const offsets = new Float64Array(rows.length + 1);
  rows.forEach((row, index) => {
    offsets[index + 1] = offsets[index]! + (heights.get(row.id) ?? estimate);
  });
  return offsets;
}

export function observeTableRowHeights(
  viewport: HTMLElement,
  update: (heights: ReadonlyMap<string, number>) => void,
) {
  const table = viewport.querySelector(':scope > table')!;
  const heights = new Map<string, number>();
  const observed = new Set<Element>();
  function measure() {
    let changed = false;
    for (const row of table.querySelectorAll<HTMLTableRowElement>(
      `${tableCenterBody} > [data-table-row]`,
    )) {
      const id = row.dataset.tableRow!;
      const height = getTableRowHeight(row);
      if (height && height !== heights.get(id)) {
        heights.set(id, height);
        changed = true;
      }
    }
    if (changed) update(new Map(heights));
  }
  const resize = new ResizeObserver(measure);
  function sync() {
    const elements = new Set(
      table.querySelectorAll(`${tableCenterBody} > :is([data-table-row], [data-table-detail])`),
    );
    for (const element of observed) {
      if (elements.has(element)) continue;
      resize.unobserve(element);
      observed.delete(element);
    }
    for (const element of elements) {
      if (observed.has(element)) continue;
      observed.add(element);
      resize.observe(element);
    }
    measure();
  }
  const mutations = new MutationObserver(sync);
  mutations.observe(table, { childList: true, subtree: true });
  sync();
  return () => {
    mutations.disconnect();
    resize.disconnect();
  };
}

export function createTableLazyRows<T extends RowData>(onChange: (changedData: boolean) => void) {
  const loaded = new Map<T, T[]>();
  const pending = new Map<T, object>();
  let previousRows: Record<string, Row<TableFeatures, T>> | undefined;
  let source: readonly T[] | undefined;
  let loadingEnabled = false;
  let lazyData: readonly T[] | undefined;

  function getKnownSubRows(row: Row<TableFeatures, T>) {
    if (row.getIsGrouped()) return;
    return (
      (row.table.getCoreRowModel().rowsById[row.id] ?? row).originalSubRows ??
      loaded.get(row.original)
    );
  }

  function needsChildren(row: Row<TableFeatures, T>, isLeaf: TableProps<T>['isLeaf']) {
    return (
      !row.getIsGrouped() &&
      !isLeaf?.(row.original) &&
      !row.subRows.length &&
      getKnownSubRows(row) === undefined
    );
  }

  const getLazyRowExpanded = memo({
    memoDeps: (input?: { isLeaf: TableProps<T>['isLeaf']; options: TableProps<T>['options'] }) =>
      [input?.isLeaf, input?.options?.getIsRowExpanded] as const,
    fn: (isLeaf, getIsRowExpanded) => (row: Row<TableFeatures, T>) => {
      const state = row.table.atoms.expanded?.get();
      const requested =
        getIsRowExpanded?.(row) ??
        (state === true || !!(state && Object.hasOwn(state, row.id) && state[row.id]));
      return requested && !needsChildren(row, isLeaf);
    },
  });

  return {
    configure(
      data: readonly T[],
      options: TableProps<T>['options'],
      loadMore: TableProps<T>['loadMore'],
      isLeaf: TableProps<T>['isLeaf'],
      hideOnEmpty: boolean | undefined,
      hasDetails: boolean,
      showEmpty: boolean | undefined,
    ): TableProps<T>['options'] {
      const enabled = !!loadMore;
      if (source !== data || loadingEnabled !== enabled) {
        if (loadingEnabled !== enabled) {
          loaded.clear();
          pending.clear();
        } else if (loaded.size || pending.size) {
          const reachable = new Set<T>();
          function visit(rows: readonly T[]) {
            rows.forEach((row, index) => {
              if (reachable.has(row)) return;
              reachable.add(row);
              const supplied = options?.getSubRows?.(row, index);
              if (supplied !== undefined) {
                loaded.delete(row);
                pending.delete(row);
              }
              const children = supplied ?? loaded.get(row);
              if (children?.length) visit(children);
            });
          }
          visit(data);
          for (const row of loaded.keys()) {
            if (!reachable.has(row)) loaded.delete(row);
          }
          for (const row of pending.keys()) {
            if (!reachable.has(row)) pending.delete(row);
          }
        }
        lazyData = undefined;
        source = data;
        loadingEnabled = enabled;
      }
      if (!loadMore && !hasDetails && !showEmpty) return options;
      return {
        ...(loadMore && { autoResetExpanded: false }),
        ...options,
        ...(loadMore && {
          getSubRows: (row: T, index: number) =>
            options?.getSubRows?.(row, index) ?? loaded.get(row),
          getIsRowExpanded: getLazyRowExpanded({ isLeaf, options }),
        }),
        getRowCanExpand: (row: Row<TableFeatures, T>) => {
          const raw = row.original;
          const children = getKnownSubRows(row);
          const empty = children?.length === 0;
          const canExpand =
            hasDetails ||
            !!row.subRows.length ||
            !!children?.length ||
            (!hideOnEmpty && showEmpty && empty) ||
            (!!loadMore && !isLeaf?.(raw) && !(hideOnEmpty && empty));
          return canExpand && (options?.getRowCanExpand?.(row) ?? true);
        },
      };
    },
    syncExpanded(table: Table<TableFeatures, T>, isLeaf: TableProps<T>['isLeaf']) {
      if (!loadingEnabled && !previousRows) return;
      const coreRows = table.getCoreRowModel().rowsById;
      const before = previousRows;
      previousRows = loadingEnabled ? coreRows : undefined;
      if (!loadingEnabled || !before || before === coreRows) return;
      const expanded = table.atoms.expanded?.get();
      if (!expanded || expanded === true) return;
      const ids = Object.keys(expanded).filter((id) => {
        const row = coreRows[id];
        return before[id]?.originalSubRows !== undefined && (!row || needsChildren(row, isLeaf));
      });
      if (!ids.length) return;
      table.setExpanded((previous) => {
        if (previous === true) return true;
        const next = Object.assign(makeObjectMap<boolean>(), previous);
        for (const id of ids) delete next[id];
        return next;
      });
    },
    getData(data: readonly T[], loadMore: TableProps<T>['loadMore']) {
      return source === data && loadingEnabled === !!loadMore ? (lazyData ?? data) : data;
    },
    isPending: (row: Row<TableFeatures, T>) => !row.getIsGrouped() && pending.has(row.original),
    isEmpty: (row: Row<TableFeatures, T>) =>
      !row.subRows.length && getKnownSubRows(row)?.length === 0,
    toggle(
      row: Row<TableFeatures, T>,
      loadMore: TableProps<T>['loadMore'],
      isLeaf: TableProps<T>['isLeaf'],
    ) {
      const raw = row.original;
      if (!loadMore || !needsChildren(row, isLeaf)) {
        row.toggleExpanded();
        return;
      }
      if (pending.has(raw)) return;
      const request = {};
      pending.set(raw, request);
      onChange(false);
      const done = (children?: T[]) => {
        if (pending.get(raw) !== request) return;
        pending.delete(raw);
        if (!children) {
          onChange(false);
          return;
        }
        const { table } = row;
        const { rowsById, flatRows } = table.getCoreRowModel();
        const current = rowsById[row.id];
        const parent =
          current?.original === raw ? current : flatRows.find((row) => row.original === raw);
        if (!parent) {
          onChange(false);
          return;
        }
        loaded.set(raw, children);
        lazyData = [...table.options.data];
        lazyPageResets.set(lazyData, pageResetInputs(table.atoms));
        parent.toggleExpanded(true);
        onChange(true);
      };
      try {
        loadMore(raw, done);
      } catch (error) {
        done();
        throw error;
      }
    },
  };
}
