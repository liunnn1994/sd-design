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

import type {
  TableV2ColumnMeta,
  TableV2PagePosition,
  TableV2Props,
  TableV2ScrollTarget,
} from './types.js';

import { OverlayScrollbars } from '../scrollbar/engine.js';
import { getScrollbarOptions } from '../scrollbar/options.js';
import { summarizeTableValues } from '../table/data.js';
import { computeTableSpans } from '../table/span.js';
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
      const table = instance as unknown as Table<TableV2Features, RowData>;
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
      const table = instance as unknown as Table<TableV2Features, RowData>;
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
        debugName: 'table-v2/linkedRowSelection',
      });
      table.getIsAllPageRowsSelected = () => getTableV2PageCheckboxState(table).modelValue;
      table.getIsSomePageRowsSelected = () => {
        const { modelValue, indeterminate } = getTableV2PageCheckboxState(table);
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

type TableV2HasDetail<T extends RowData> = (row: Row<TableV2Features, T>) => boolean;

function breakSpansAtDetails<T extends RowData>(
  spanRows: Exclude<ColumnDef<TableV2Features, T>['spanRows'], false | undefined>,
  hasDetail: TableV2HasDetail<T>,
) {
  return (context: RowSpanContext<TableV2Features, T>) =>
    !hasDetail(context.previousRow) &&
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
  hasDetail?: TableV2HasDetail<T>,
) {
  if (hasDetail) {
    const wrap = (column: TableV2Props<T>['columns'][number]): TableV2Props<T>['columns'][number] =>
      'columns' in column && column.columns
        ? { ...column, columns: column.columns.map(wrap) }
        : column.spanRows
          ? { ...column, spanRows: breakSpansAtDetails<T>(column.spanRows, hasDetail) }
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
}: Pick<TableV2Props<RowData>, 'rowSelection' | 'expandable' | 'draggable'>) {
  return [
    ...(typeof rowSelection === 'object' && rowSelection.fixed ? [selectionColumnId] : []),
    ...(typeof expandable === 'object' && expandable.fixed ? [expansionColumnId] : []),
    ...(typeof draggable === 'object' && draggable.fixed ? [dragColumnId] : []),
  ];
}

export function getTableV2Options<T extends RowData>(
  props: TableV2Props<T>,
  columns: TableV2Props<T>['columns'],
  hasDetail?: TableV2HasDetail<T>,
): TableOptions<TableV2Features, T> {
  const { rowKey, rowSelection } = props;
  const selection = typeof rowSelection === 'object' ? rowSelection : undefined;
  const radio = rowSelection === 'radio' || selection?.type === 'radio';
  const pin = (state: Partial<TableState<TableV2Features>> = {}) => {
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
      filterFn: tableV2Filter,
      sortDescFirst: false,
      ...defaultColumn,
      ...(hasDetail &&
        defaultColumn?.spanRows && {
          spanRows: breakSpansAtDetails<T>(defaultColumn.spanRows, hasDetail),
        }),
    },
  };
}

export function createTableV2OptionsResolver<T extends RowData>(): {
  resolve: (
    props: TableV2Props<T>,
    columns: TableV2Props<T>['columns'],
    hasDetail?: TableV2HasDetail<T>,
  ) => TableOptions<TableV2Features, T>;
  connect: (instance: Table<TableV2Features, T>) => void;
  syncOperationPinning: () => void;
} {
  type Options = TableOptions<TableV2Features, T>;
  let current: Options;
  let appliedKeys: string[] = [];
  let operationPins: string[] = [];
  let appliedPins: string[] = [];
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
    resolve(
      props: TableV2Props<T>,
      columns: TableV2Props<T>['columns'],
      hasDetail?: TableV2HasDetail<T>,
    ) {
      operationPins = getFixedOperations(props);
      current = getTableV2Options(props, columns, hasDetail);
      const onRowSelectionChange = current.onRowSelectionChange;
      if (onRowSelectionChange) {
        current.onRowSelectionChange = (updater) =>
          onRowSelectionChange((previous) =>
            normalizeLinkedSelection(table!, functionalUpdate(updater, previous)),
          );
      }
      return { ...current, mergeOptions: merge };
    },
    connect(instance: Table<TableV2Features, T>) {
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

function canLinkSelection<T extends RowData>(row: Row<TableV2Features, T>) {
  return row.getCanSelectSubRows() && row.getCanMultiSelect();
}

function getLinkedSelection<T extends RowData>(
  row: Row<TableV2Features, T>,
  selection: RowSelectionState,
  rowsById: Record<string, Row<TableV2Features, T>>,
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
  table: Table<TableV2Features, T>,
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

export function getTableV2CheckboxState<T extends RowData>(row: Row<TableV2Features, T>) {
  const { atoms, getCoreRowModel } = row.table;
  const selection = atoms.rowSelection.get();
  return {
    modelValue: isRowSelected(row, selection),
    indeterminate: getLinkedSelection(row, selection, getCoreRowModel().rowsById) === 'mixed',
  };
}

export function toggleTableV2Checkbox<T extends RowData>(
  row: Row<TableV2Features, T>,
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
  table: Table<TableV2Features, T>,
  roots: Row<TableV2Features, T>[],
  visit: (row: Row<TableV2Features, T>) => void,
) {
  const { rowsById } = table.getCoreRowModel();
  const visited = new Set<string>();
  function walk(row: Row<TableV2Features, T>) {
    if (visited.has(row.id)) return;
    visited.add(row.id);
    const node = rowsById[row.id] ?? row;
    visit(node);
    if (canLinkSelection(node)) node.subRows.forEach(walk);
  }
  roots.forEach(walk);
}

function setSelectionRows<T extends RowData>(
  table: Table<TableV2Features, T>,
  roots: Row<TableV2Features, T>[],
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

export function getTableV2PageCheckboxState<T extends RowData>(table: Table<TableV2Features, T>) {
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
    (stickyHeader === 0 || stickyHeader) && `${prefix}-v2-sticky`,
  ]
    .filter(Boolean)
    .join(' ');
}

export function getTableV2PaginationClasses(prefix: string, position: TableV2PagePosition) {
  const align = position.endsWith('l') ? 'left' : position.endsWith('r') ? 'right' : 'center';
  return [
    `${prefix}-pagination`,
    `${prefix}-pagination-${align}`,
    position.startsWith('t') && `${prefix}-pagination-top`,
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
  minWidth?: number | string,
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

export function getTableV2SummaryRows<T extends RowData>(
  table: Table<TableV2Features, T>,
  {
    summary,
    summaryText = 'Summary',
    summarySpanMethod,
  }: Pick<TableV2Props<T>, 'summary' | 'summaryText' | 'summarySpanMethod'>,
  gapIndex?: number,
) {
  if (!summary) return [];
  const columns = getTableV2VisibleColumns(table);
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

export function getTableV2HeaderSortAttrs<T extends RowData>(column: Column<TableV2Features, T>) {
  const sorted = column.getIsSorted();
  return sorted && column.getSortIndex() === 0
    ? ({ 'aria-sort': sorted === 'asc' ? 'ascending' : 'descending' } as const)
    : {};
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
  const textAlign = column.columnDef.meta?.align ?? (column.columns.length ? 'center' : undefined);
  return {
    className:
      edge && getTableV2PinClass(prefix, edge, pinned === 'start' ? leaves.at(-1)!.column : first),
    style: {
      ...(edge && getTableV2ColumnStyle(edge, positions)),
      ...(textAlign !== undefined && { textAlign }),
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

export function getTableV2DetailRowIndices<T extends RowData>(
  sections: ReturnType<typeof getTableV2RowSections<T>>,
  hasDetail: (row: Row<TableV2Features, T>) => boolean,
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

export const initialTableV2Viewport = {
  top: 0,
  height: 1,
  width: 0,
  header: 0,
  left: false,
  right: false,
  rtl: false,
};

export function connectTableV2Scrollbar(
  viewport: HTMLElement,
  scrollbar: NonNullable<TableV2Props<RowData>['scrollbar']>,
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

export function getTableV2RowWindow<T extends RowData>(
  table: Table<TableV2Features, T>,
  rows: ReturnType<typeof getTableV2RowSections<T>>['center'],
  settings: TableV2Props<T>['virtualListProps'],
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
    ? (offset: number) => tableV2IndexAtOffset(offsets, offset)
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

const tableV2CenterBody = ':scope > tbody[data-table-v2-section="center"]';

function getTableV2RowHeight(row: HTMLTableRowElement) {
  const detail = row.nextElementSibling as HTMLTableRowElement | null;
  return (
    row.offsetHeight + (detail?.hasAttribute('data-table-v2-detail') ? detail.offsetHeight : 0)
  );
}

export function scrollToTableV2Row<T extends RowData>(
  viewport: HTMLElement,
  tableInstance: Table<TableV2Features, T>,
  centerRows: readonly Row<TableV2Features, T>[],
  { index, key, align = 'nearest' }: TableV2ScrollTarget,
  offsetAt: ((index: number) => number) | undefined,
  stickyHeight: number,
  onEstimated?: (id: string, align: NonNullable<TableV2ScrollTarget['align']>) => void,
) {
  const id = key === undefined ? tableInstance.getRowModel().rows[index ?? -1]?.id : String(key);
  if (id === undefined) return false;
  const rowIndex = centerRows.findIndex((row) => row.id === id);
  if (rowIndex < 0) return false;

  const table = viewport.querySelector<HTMLTableElement>(':scope > table')!;
  const pinnedTop = table.querySelector(':scope > tbody[data-table-v2-section="top"]');
  const pinnedTopHeight = pinnedTop?.getBoundingClientRect().height ?? 0;
  const topInset = stickyHeight + pinnedTopHeight;
  const pinnedBottom = table.querySelector(':scope > tbody[data-table-v2-section="bottom"]');
  const bottomInset = pinnedBottom?.getBoundingClientRect().height ?? 0;
  const element = table.querySelector<HTMLTableRowElement>(
    `${tableV2CenterBody} > [data-table-v2-row="${CSS.escape(id)}"]`,
  );
  let top: number;
  let height: number;
  if (element) {
    top =
      viewport.scrollTop +
      element.getBoundingClientRect().top -
      viewport.getBoundingClientRect().top -
      viewport.clientTop;
    height = getTableV2RowHeight(element);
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

function tableV2IndexAtOffset(offsets: Float64Array, offset: number) {
  let first = 0;
  let last = offsets.length - 1;
  while (first < last) {
    const middle = Math.ceil((first + last) / 2);
    if (offsets[middle]! <= offset) first = middle;
    else last = middle - 1;
  }
  return first;
}

export function getTableV2MeasuredOffsets<T extends RowData>(
  rows: readonly Row<TableV2Features, T>[],
  settings: NonNullable<TableV2Props<T>['virtualListProps']>,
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

export function observeTableV2RowHeights(
  viewport: HTMLElement,
  update: (heights: ReadonlyMap<string, number>) => void,
) {
  const table = viewport.querySelector(':scope > table')!;
  const heights = new Map<string, number>();
  const observed = new Set<Element>();
  function measure() {
    let changed = false;
    for (const row of table.querySelectorAll<HTMLTableRowElement>(
      `${tableV2CenterBody} > [data-table-v2-row]`,
    )) {
      const id = row.dataset.tableV2Row!;
      const height = getTableV2RowHeight(row);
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
      table.querySelectorAll(
        `${tableV2CenterBody} > :is([data-table-v2-row], [data-table-v2-detail])`,
      ),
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

export function createTableV2LazyRows<T extends RowData>(onChange: (changedData: boolean) => void) {
  const loaded = new Map<T, T[]>();
  const pending = new Map<T, object>();
  let previousRows: Record<string, Row<TableV2Features, T>> | undefined;
  let source: readonly T[] | undefined;
  let loadingEnabled = false;
  let lazyData: readonly T[] | undefined;

  function getKnownSubRows(row: Row<TableV2Features, T>) {
    if (row.getIsGrouped()) return;
    return (
      (row.table.getCoreRowModel().rowsById[row.id] ?? row).originalSubRows ??
      loaded.get(row.original)
    );
  }

  function needsChildren(row: Row<TableV2Features, T>, isLeaf: TableV2Props<T>['isLeaf']) {
    return (
      !row.getIsGrouped() &&
      !isLeaf?.(row.original) &&
      !row.subRows.length &&
      getKnownSubRows(row) === undefined
    );
  }

  const getLazyRowExpanded = memo({
    memoDeps: (input?: {
      isLeaf: TableV2Props<T>['isLeaf'];
      options: TableV2Props<T>['options'];
    }) => [input?.isLeaf, input?.options?.getIsRowExpanded] as const,
    fn: (isLeaf, getIsRowExpanded) => (row: Row<TableV2Features, T>) => {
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
      options: TableV2Props<T>['options'],
      loadMore: TableV2Props<T>['loadMore'],
      isLeaf: TableV2Props<T>['isLeaf'],
      hideOnEmpty: boolean | undefined,
      hasDetails: boolean,
      showEmpty: boolean | undefined,
    ): TableV2Props<T>['options'] {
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
        getRowCanExpand: (row: Row<TableV2Features, T>) => {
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
    syncExpanded(table: Table<TableV2Features, T>, isLeaf: TableV2Props<T>['isLeaf']) {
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
    getData(data: readonly T[], loadMore: TableV2Props<T>['loadMore']) {
      return source === data && loadingEnabled === !!loadMore ? (lazyData ?? data) : data;
    },
    isPending: (row: Row<TableV2Features, T>) => !row.getIsGrouped() && pending.has(row.original),
    isEmpty: (row: Row<TableV2Features, T>) =>
      !row.subRows.length && getKnownSubRows(row)?.length === 0,
    toggle(
      row: Row<TableV2Features, T>,
      loadMore: TableV2Props<T>['loadMore'],
      isLeaf: TableV2Props<T>['isLeaf'],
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
