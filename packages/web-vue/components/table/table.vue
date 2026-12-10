<script setup lang="ts" generic="T extends RowData">
  import type { TableDragState } from '@sdata/web-core/table/drag';
  import type { TableFeatures } from '@sdata/web-core/table/foundation';
  import type {
    TableColumnInstance,
    TableInstance,
    TableRowOrderChange,
    TableScrollTarget,
    TableSummaryRow,
  } from '@sdata/web-core/table/types';
  import type { Cell, Row, RowData } from '@tanstack/vue-table';

  import {
    computed,
    inject,
    mergeProps,
    nextTick,
    onScopeDispose,
    shallowRef,
    useTemplateRef,
    watch,
  } from 'vue';

  import {
    findTableCell,
    getTableTabStop,
    handleTableCellKeydown,
    startTableCellSelection,
  } from '@sdata/web-core/table/cell-selection';
  import { canDragTableColumn, connectTableColumnDrag } from '@sdata/web-core/table/column-drag';
  import {
    createTableColumnResize,
    resetTableHeaderSize,
    resizeTableHeaderByKey,
  } from '@sdata/web-core/table/column-resize';
  import { canReorderTableRows, connectTableDragSort } from '@sdata/web-core/table/drag';
  import {
    dragColumnId,
    expansionColumnId,
    getTableBodyCells,
    getTableClasses,
    getTableCheckboxState,
    getTablePageCheckboxState,
    toggleTableCheckbox,
    getTableColumns,
    getTableColumnStyle,
    getTableFooterGroups,
    getTableSummaryRows,
    getTableHeaderCells,
    getTableHeaderPosition,
    getTableHeaderSortAttrs,
    getTableHeaderText,
    createTableOptionsResolver,
    createTableLazyRows,
    connectTableScrollbar,
    scrollToTableRow,
    getTablePinClass,
    getTableRowSections,
    getTableDetailRowIndices,
    getTableBodySections,
    initialTableViewport,
    measureTableViewport,
    observeTableViewport,
    getTableRowWindow,
    getTableMeasuredOffsets,
    observeTableRowHeights,
    getTableLayout,
    getTablePaginationClasses,
    selectionColumnId,
  } from '@sdata/web-core/table/foundation';
  import { FlexRender, useTable } from '@tanstack/vue-table';
  import { createReusableTemplate } from '@vueuse/core';

  import type { TableProps } from './types';

  import { getPrefixCls } from '../_utils/global-config';
  import Checkbox from '../checkbox';
  import { configProviderInjectionKey } from '../config-provider/context';
  import { PerformantEllipsis } from '../ellipsis';
  import Empty from '../empty';
  import IconCaretDown from '../icon/icon-caret-down';
  import IconCaretUp from '../icon/icon-caret-up';
  import IconDragDotVertical from '../icon/icon-drag-dot-vertical';
  import IconMinus from '../icon/icon-minus';
  import IconPlus from '../icon/icon-plus';
  import IconRight from '../icon/icon-right';
  import { useI18n } from '../locale';
  import Pagination from '../pagination';
  import Radio from '../radio';
  import Spin from '../spin';
  import ColumnFilter from './column-filter.vue';

  defineOptions({ name: 'Table' });
  const props = withDefaults(defineProps<TableProps<T>>(), {
    bordered: undefined,
    hoverable: undefined,
    stripe: undefined,
    expandable: undefined,
    stickyHeader: undefined,
    columnResizable: undefined,
    pagination: undefined,
    showHeader: undefined,
    filterIconAlignLeft: undefined,
    hideExpandButtonOnEmpty: undefined,
    showEmptyTree: undefined,
    scrollbar: undefined,
  });
  const slots = defineSlots<{
    toolbar?: (scope: { table: TableInstance<T> }) => unknown;
    expandedRow?: (scope: { row: T }) => unknown;
    empty?: () => unknown;
    append?: () => unknown;
    footer?: () => unknown;
    paginationLeft?: () => unknown;
    paginationRight?: () => unknown;
    dragHandleIcon?: () => unknown;
    summaryCell?: (scope: {
      record: TableSummaryRow;
      column: TableColumnInstance<T>;
      rowIndex: number;
    }) => unknown;
    expandIcon?: (scope: { row: T; expanded: boolean }) => unknown;
    filterIcon?: (scope: { column: TableColumnInstance<T> }) => unknown;
    filter?: (scope: { column: TableColumnInstance<T> }) => unknown;
  }>();
  const emit = defineEmits<{ rowOrderChange: [change: TableRowOrderChange<T>] }>();

  const [DefinePagination, ReusePagination] = createReusableTemplate();
  const config = inject(configProviderInjectionKey, undefined);
  const pagination = computed(() => props.pagination ?? config?.table?.pagination ?? true);
  const pagePosition = computed(() => props.pagePosition ?? config?.table?.pagePosition ?? 'br');
  const indentSize = computed(() => props.indentSize ?? config?.table?.indentSize ?? 16);
  const showHeader = computed(() => props.showHeader ?? config?.table?.showHeader ?? true);
  const filterIconAlignLeft = computed(
    () => props.filterIconAlignLeft ?? config?.table?.filterIconAlignLeft ?? false,
  );
  const hideExpandButtonOnEmpty = computed(
    () => props.hideExpandButtonOnEmpty ?? config?.table?.hideExpandButtonOnEmpty ?? false,
  );
  const showEmptyTree = computed(
    () => props.showEmptyTree ?? config?.table?.showEmptyTree ?? false,
  );
  const summaryText = computed(() => props.summaryText ?? config?.table?.summaryText);
  const scrollbar = computed(() => props.scrollbar ?? config?.table?.scrollbar ?? false);
  const stickyHeader = computed(() => props.stickyHeader ?? config?.table?.stickyHeader);
  const stickyTop = computed(() => {
    const sticky =
      stickyHeader.value ??
      (props.scroll?.y !== undefined ||
        props.scroll?.maxHeight !== undefined ||
        props.virtualListProps?.height !== undefined);
    return typeof sticky === 'number' ? sticky : sticky ? 0 : undefined;
  });
  const hasStickyHeader = computed(() => showHeader.value && stickyTop.value !== undefined);
  const headerInset = computed(() =>
    hasStickyHeader.value ? Math.max(0, stickyTop.value ?? 0) : 0,
  );
  const isLoading = computed(() => !!props.loading);
  const loadingProps = computed(() => ({
    ...config?.tableSpinProps,
    ...(typeof props.loading === 'object' ? props.loading : undefined),
    ...props.spinProps,
  }));
  const paginationProps = computed(() =>
    typeof pagination.value === 'object' ? pagination.value : undefined,
  );
  const pageOnTop = computed(() => pagePosition.value.startsWith('t'));
  const { t } = useI18n();
  const prefix = getPrefixCls('table');
  const scrollbarPrefix = getPrefixCls('scrollbar');
  const classes = computed(() =>
    getTableClasses(prefix, {
      bordered: props.bordered ?? config?.table?.bordered,
      hoverable: props.hoverable ?? config?.table?.hoverable,
      stripe: props.stripe ?? config?.table?.stripe,
      size: props.size ?? config?.size,
      stickyHeader: hasStickyHeader.value,
    }),
  );
  const loadedVersion = shallowRef(0);
  const pendingVersion = shallowRef(0);
  const lazyRows = createTableLazyRows<T>((changedData) => {
    if (changedData) loadedVersion.value++;
    pendingVersion.value++;
  });
  const tableData = computed(() =>
    loadedVersion.value ? lazyRows.getData(props.data, props.loadMore) : props.data,
  );
  const hasDetails = computed(() => !!slots.expandedRow || !!showEmptyTree.value);
  const selection = computed(() =>
    typeof props.rowSelection === 'object' ? props.rowSelection : undefined,
  );
  const radioSelection = computed(
    () => props.rowSelection === 'radio' || selection.value?.type === 'radio',
  );
  const columns = computed(() =>
    getTableColumns(
      {
        columns: props.columns,
        rowSelection: props.rowSelection,
        expandable:
          props.expandable ?? (!!slots.expandedRow || !!props.loadMore || !!showEmptyTree.value),
        draggable: props.draggable,
      },
      hasDetails.value ? hasDetail : undefined,
    ),
  );
  const optionsResolver = createTableOptionsResolver<T>();
  const columnResize = createTableColumnResize<T>();
  onScopeDispose(columnResize.dispose);
  const options = computed(() =>
    optionsResolver.resolve(
      {
        data: tableData.value,
        columns: props.columns,
        rowKey: props.rowKey,
        rowSelection: props.rowSelection,
        draggable: props.draggable,
        expandable: props.expandable,
        pagination: pagination.value !== false,
        columnResizable: props.columnResizable ?? config?.table?.columnResizable,
        options: lazyRows.configure(
          props.data,
          props.options,
          props.loadMore,
          props.isLeaf,
          hideExpandButtonOnEmpty.value,
          !!slots.expandedRow,
          showEmptyTree.value,
        ),
      },
      columns.value,
      hasDetails.value ? hasDetail : undefined,
    ),
  );
  // The Vue adapter enumerates the current options and tracks reads of each value.
  const liveOptions = new Proxy({} as typeof options.value, {
    ownKeys: () => Reflect.ownKeys(options.value),
    get: (_, key) => Reflect.get(options.value, key),
    has: (_, key) => Reflect.has(options.value, key),
    getOwnPropertyDescriptor: (_, key) => Object.getOwnPropertyDescriptor(options.value, key),
  });
  const table = useTable(liveOptions);
  optionsResolver.connect(table);
  watch(
    options,
    () => {
      optionsResolver.syncOperationPinning();
      lazyRows.syncExpanded(table, props.isLeaf);
    },
    { flush: 'post', immediate: true },
  );
  defineExpose({ table, scrollIntoView });

  const viewportSize = shallowRef(initialTableViewport);
  const viewportWidth = computed(() => viewportSize.value.width);
  const layout = computed(() =>
    getTableLayout(table, props.scroll?.x, viewportWidth.value, props.scroll?.minWidth),
  );
  const leafColumns = computed(() => layout.value.tracks.map(({ column }) => column));
  const headerGroups = computed(() =>
    table.getHeaderGroups().map((group) => ({
      id: group.id,
      headers: getTableHeaderCells(
        group.headers.filter((header) => header.rowSpan > 0),
        layout.value.gap?.index,
      ).map((cell) =>
        cell
          ? {
              ...cell,
              position: getTableHeaderPosition(prefix, cell.header, layout.value.positions),
              canDrag: props.columnDraggable && canDragTableColumn(cell.header.column),
            }
          : { header: null, colSpan: 1, position: null, canDrag: false },
      ),
    })),
  );
  const footerGroups = computed(() =>
    getTableFooterGroups(table).map((group) => ({
      id: group.id,
      headers: getTableHeaderCells(group.headers, layout.value.gap?.index).map((cell) =>
        cell
          ? {
              ...cell,
              position: getTableHeaderPosition(prefix, cell.header, layout.value.positions),
            }
          : { header: null, colSpan: 1, position: null },
      ),
    })),
  );
  const sections = computed(() => getTableRowSections(table));
  const summaries = computed(() =>
    getTableSummaryRows(
      table,
      { ...props, summaryText: summaryText.value },
      layout.value.gap?.index,
    ),
  );
  const rowCount = computed(
    () => sections.value.top.length + sections.value.center.length + sections.value.bottom.length,
  );
  const viewport = useTemplateRef<HTMLDivElement>('viewport');
  const dragState = shallowRef<TableDragState | null>(null);
  const dragMessage = shallowRef('');
  const columnDragState = shallowRef<TableDragState | null>(null);
  watch(
    [viewport, scrollbar],
    ([element, settings], _, onCleanup) => {
      if (element && settings) {
        const dispose = connectTableScrollbar(element, settings, scrollbarPrefix);
        if (dispose) onCleanup(dispose);
      }
    },
    { flush: 'post' },
  );
  let columnDragDriver: ReturnType<typeof connectTableColumnDrag<T>> | undefined;
  watch(
    [viewport, showHeader, () => props.columnDraggable, () => props.components?.thead],
    ([element, showHeader, enabled], _, onCleanup) => {
      if (!element || !showHeader || !enabled) return;
      const head = element.querySelector<HTMLTableSectionElement>(':scope > table > thead');
      if (!head) return;
      const driver = connectTableColumnDrag(
        element,
        head,
        prefix,
        () => table,
        (state) => {
          columnDragState.value = state;
        },
        (label, position) => {
          dragMessage.value = t('table.columnMoved', label, position);
        },
      );
      columnDragDriver = driver;
      onCleanup(() => {
        driver.destroy();
        columnDragDriver = undefined;
      });
    },
    { flush: 'post' },
  );
  const canReorder = computed(() => !!props.draggable && canReorderTableRows(table));
  let dragDriver: ReturnType<typeof connectTableDragSort<T>> | undefined;
  watch(
    [viewport, () => !!props.draggable],
    ([element, enabled], _, onCleanup) => {
      if (!element || !enabled) return;
      const driver = connectTableDragSort(
        element,
        prefix,
        () => table,
        (state) => {
          dragState.value = state;
        },
        (change, id) => {
          emit('rowOrderChange', change);
          dragMessage.value = t('table.rowMoved', id, change.newIndex + 1);
        },
      );
      dragDriver = driver;
      onCleanup(() => {
        driver.destroy();
        dragDriver = undefined;
      });
    },
    { flush: 'post' },
  );
  function measureViewport() {
    if (viewport.value) {
      viewportSize.value = measureTableViewport(
        viewport.value,
        viewportSize.value,
        !!props.virtualListProps,
      );
    }
  }
  watch(
    [viewport, () => !!props.virtualListProps, showHeader],
    ([element], _, onCleanup) => {
      if (element) onCleanup(observeTableViewport(element, measureViewport));
    },
    { flush: 'post' },
  );
  const heights = shallowRef<ReadonlyMap<string, number>>(new Map());
  const measured = computed(
    () =>
      props.virtualListProps?.estimatedSize !== undefined ||
      props.virtualListProps?.minItemSize !== undefined,
  );
  const offsets = computed(() =>
    measured.value && props.virtualListProps
      ? getTableMeasuredOffsets(sections.value.center, props.virtualListProps, heights.value)
      : undefined,
  );
  watch(
    [viewport, measured, () => props.data],
    ([element, enabled], _, onCleanup) => {
      if (element && enabled)
        onCleanup(
          observeTableRowHeights(element, (next) => {
            heights.value = next;
          }),
        );
    },
    { flush: 'post' },
  );
  const maxHeight = computed(() => {
    const height = props.scroll?.maxHeight ?? props.scroll?.y ?? props.virtualListProps?.height;
    return typeof height === 'number' ? `${height}px` : height;
  });
  const rowWindow = computed(() =>
    getTableRowWindow(
      table,
      sections.value.center,
      maxHeight.value === undefined ? undefined : props.virtualListProps,
      { ...viewportSize.value, header: viewportSize.value.header + headerInset.value },
      hasDetails.value,
      hasStickyHeader.value,
      offsets.value,
    ),
  );
  function hasDetail(row: Row<TableFeatures, T>) {
    return (
      row.getIsExpanded() &&
      !row.getIsGrouped() &&
      (!!slots.expandedRow || (!!showEmptyTree.value && lazyRows.isEmpty(row)))
    );
  }
  const detailIndices = computed(() =>
    rowWindow.value && hasDetails.value
      ? getTableDetailRowIndices(sections.value, hasDetail)
      : undefined,
  );
  const indexedRowCount = computed(() => detailIndices.value?.count ?? rowCount.value);
  const bodySections = computed(() => getTableBodySections(sections.value, rowWindow.value));
  let pendingScroll: (TableScrollTarget & { key: string }) | undefined;
  let correctedHeights: ReadonlyMap<string, number> | undefined;
  const scrollHeaderHeight = () =>
    hasStickyHeader.value ? viewportSize.value.header + (stickyTop.value ?? 0) : 0;
  watch(
    [bodySections, heights],
    () => {
      const target = pendingScroll;
      if (!viewport.value || !target || !heights.value.has(target.key)) return;
      const windowMeasured = () => rowWindow.value?.rows.every((row) => heights.value.has(row.id));
      if (correctedHeights === heights.value) {
        if (windowMeasured()) pendingScroll = undefined;
        return;
      }
      const previousTop = viewport.value.scrollTop;
      if (
        scrollToTableRow(
          viewport.value,
          table,
          sections.value.center,
          target,
          undefined,
          scrollHeaderHeight(),
        )
      ) {
        correctedHeights = heights.value;
        if (viewport.value.scrollTop !== previousTop) measureViewport();
        else if (windowMeasured()) pendingScroll = undefined;
      }
    },
    { flush: 'post' },
  );
  const page = computed(() => table.atoms.pagination.get());
  watch([() => page.value.pageIndex, () => page.value.pageSize], () => {
    if (selection.value?.onlyCurrent) table.setRowSelection({});
  });
  const tabStop = computed(() =>
    getTableTabStop(
      table,
      bodySections.value.flatMap(({ rows }) => rows),
    ),
  );
  const columnCount = computed(() =>
    Math.max(1, leafColumns.value.length + Number(!!layout.value.gap)),
  );

  function cellSelectionAttrs(cell: Cell<TableFeatures, T>) {
    if (!cell.getCanSelect()) return;
    return {
      'aria-selected': cell.getIsSelected(),
      'data-sd-cell': cell.id,
      'tabindex': tabStop.value === cell.id ? 0 : -1,
      'onMousedown': (event: MouseEvent) =>
        !event.defaultPrevented &&
        startTableCellSelection(cell, event, event.currentTarget as HTMLTableCellElement),
      'onMouseenter': (event: MouseEvent) =>
        !event.defaultPrevented && cell.getSelectionExtendHandler()?.(event),
      'onKeydown': (event: KeyboardEvent) =>
        !event.defaultPrevented &&
        handleTableCellKeydown(
          cell,
          event,
          event.currentTarget as HTMLTableCellElement,
          focusVirtualRow,
        ),
    };
  }

  function scrollIntoView(target: TableScrollTarget) {
    pendingScroll = undefined;
    correctedHeights = undefined;
    if (
      viewport.value &&
      scrollToTableRow(
        viewport.value,
        table,
        sections.value.center,
        target,
        rowWindow.value?.offsetAt,
        scrollHeaderHeight(),
        offsets.value
          ? (key, align) => {
              pendingScroll = { key, align };
            }
          : undefined,
      )
    )
      measureViewport();
  }

  function pendingLoad(row: Row<TableFeatures, T>) {
    void pendingVersion.value;
    return lazyRows.isPending(row);
  }

  function focusVirtualRow(row: Row<TableFeatures, T>, cellId: string) {
    if (!viewport.value || !rowWindow.value) return;
    const index = sections.value.center.indexOf(row);
    if (index < 0) return;
    viewport.value.scrollTop =
      rowWindow.value.offsetAt(index) + (hasStickyHeader.value ? 0 : viewportSize.value.header);
    measureViewport();
    void nextTick(() =>
      findTableCell(viewport.value?.querySelector(':scope > table'), cellId)?.focus(),
    );
  }
</script>

<template>
  <div :class="[classes, dragState && `${prefix}-dragging`]" :aria-busy="isLoading">
    <span v-if="draggable || columnDraggable" :class="`${prefix}-grid-sr-only`" role="status">{{
      dragMessage
    }}</span>
    <div v-if="slots.toolbar" :class="`${prefix}-grid-toolbar`"
      ><slot name="toolbar" :table="table"
    /></div>
    <DefinePagination>
      <div
        v-if="pagination && table.getRowCount() > 0"
        :class="getTablePaginationClasses(prefix, pagePosition)"
      >
        <slot name="paginationLeft" />
        <Pagination
          show-total
          show-page-size
          v-bind="paginationProps"
          :total="table.getRowCount()"
          :current="page.pageIndex + 1"
          :page-size="page.pageSize"
          @change="(current) => table.setPageIndex(current - 1)"
          @page-size-change="table.setPageSize"
        />
        <slot name="paginationRight" />
      </div>
    </DefinePagination>
    <ReusePagination v-if="pageOnTop" />
    <Spin v-bind="loadingProps" :loading="isLoading" :class="`${prefix}-grid-content`">
      <div :class="[`${prefix}-container`, scrollbar && scrollbarPrefix]">
        <div
          ref="viewport"
          :class="`${prefix}-grid-viewport`"
          role="region"
          :aria-label="
            ariaLabel ??
            (typeof scrollbar === 'object' ? scrollbar.scrollRegionLabel : undefined) ??
            t('table.scrollRegion')
          "
          tabindex="0"
          :style="{
            maxHeight,
            scrollPaddingBlockStart: hasStickyHeader
              ? `${viewportSize.header + (stickyTop ?? 0)}px`
              : undefined,
          }"
          :data-scroll-left="viewportSize.left"
          :data-scroll-right="viewportSize.right"
          :data-direction="viewportSize.rtl ? 'rtl' : 'ltr'"
          @scroll.passive="measureViewport"
        >
          <div aria-hidden="true" style="overflow: hidden">
            <div :style="layout.probeStyle" />
          </div>
          <table
            :class="`${prefix}-grid-element`"
            :aria-label="ariaLabel"
            :style="{
              ...layout.style,
              '--sd-table-grid-header-inset': headerInset ? `${headerInset}px` : undefined,
              '--sd-table-grid-item-size':
                rowWindow?.itemSize !== undefined ? `${rowWindow.itemSize}px` : undefined,
              '--sd-table-grid-min-item-size':
                typeof virtualListProps?.minItemSize === 'number'
                  ? `${virtualListProps.minItemSize}px`
                  : virtualListProps?.minItemSize,
              '--sd-table-grid-sticky-offset': hasStickyHeader
                ? `${viewportSize.header + (stickyTop ?? 0)}px`
                : undefined,
            }"
            :aria-rowcount="
              rowWindow && rowCount
                ? (showHeader ? headerGroups.length : 0) +
                  indexedRowCount +
                  footerGroups.length +
                  summaries.length +
                  Number(!!slots.append)
                : undefined
            "
            :role="table.options.enableCellSelection ? 'grid' : undefined"
            :aria-multiselectable="table.options.enableCellSelection ? true : undefined"
          >
            <colgroup>
              <template v-for="({ column, width }, index) in layout.tracks" :key="column.id">
                <col
                  v-if="layout.gap?.index === index"
                  :style="{ width: `${layout.gap.width}px` }"
                />
                <col :style="{ width: `${width}px` }" />
              </template>
            </colgroup>
            <component
              :is="components?.thead ?? 'thead'"
              v-if="showHeader"
              :style="{ top: typeof stickyHeader === 'number' ? `${stickyHeader}px` : undefined }"
            >
              <component
                :is="components?.tr ?? 'tr'"
                v-for="(group, index) in headerGroups"
                :key="group.id"
                :class="`${prefix}-tr`"
                :aria-rowindex="rowWindow && rowCount ? index + 1 : undefined"
              >
                <template
                  v-for="{ header, colSpan, position, canDrag } in group.headers"
                  :key="header?.id"
                >
                  <component :is="components?.td ?? 'td'" v-if="!header" aria-hidden="true" />
                  <component
                    :is="components?.th ?? 'th'"
                    v-else
                    v-bind="{
                      ...getHeaderProps?.(header.column),
                      ...getTableHeaderSortAttrs(header.column),
                    }"
                    :colspan="colSpan"
                    :rowspan="header.rowSpan"
                    :scope="header.column.columns.length ? 'colgroup' : 'col'"
                    :data-table-drag-column="canDrag ? header.column.id : undefined"
                    :data-column-drag-source="
                      columnDragState?.source === header.column.id || undefined
                    "
                    :data-column-drop="
                      columnDragState?.target === header.column.id
                        ? columnDragState.after
                          ? 'after'
                          : 'before'
                        : undefined
                    "
                    :class="[
                      `${prefix}-th`,
                      position.className,
                      filterIconAlignLeft &&
                        header.column.getCanFilter() &&
                        `${prefix}-grid-filter-start`,
                      header.column.getCanSort() && `${prefix}-grid-sortable`,
                      (header.column.id === selectionColumnId ||
                        header.column.id === dragColumnId) &&
                        `${prefix}-operation`,
                      header.column.getCanResize() && `${prefix}-grid-resizable`,
                      header.column.getIsSorted() && `${prefix}-col-sorted`,
                      header.column.getIsResizing() && `${prefix}-th-resizing`,
                    ]"
                    :style="position.style"
                  >
                    <button
                      v-if="canDrag"
                      type="button"
                      :class="`${prefix}-grid-column-drag-handle`"
                      :aria-label="t('table.columnDragHandle', getTableHeaderText(header.column))"
                      aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
                      @keydown="columnDragDriver?.keydown($event, header.column.id)"
                    >
                      <IconDragDotVertical aria-hidden="true" />
                    </button>
                    <component
                      :is="header.column.getCanSort() ? 'button' : 'div'"
                      :type="header.column.getCanSort() ? 'button' : undefined"
                      @click="header.column.getToggleSortingHandler()?.($event)"
                      :class="[
                        `${prefix}-cell`,
                        header.column.getCanSort() &&
                          `${prefix}-cell-with-sorter ${prefix}-grid-sort-button`,
                        `${prefix}-cell-align-${position.style.textAlign ?? 'left'}`,
                        header.column.getCanFilter() &&
                          (filterIconAlignLeft
                            ? `${prefix}-grid-filter-left`
                            : `${prefix}-cell-with-end-filter`),
                      ]"
                    >
                      <template v-if="header.column.id === selectionColumnId">
                        <Checkbox
                          v-if="!radioSelection && (selection?.showCheckedAll ?? !selection)"
                          uninject-group-context
                          v-bind="getTablePageCheckboxState(table)"
                          @change="(value) => table.toggleAllPageRowsSelected(value === true)"
                        >
                          <span :class="`${prefix}-grid-sr-only`">Select page rows</span>
                        </Checkbox>
                        <FlexRender :header="header" />
                      </template>
                      <template v-else>
                        <component
                          :is="
                            header.column.columnDef.meta?.headerWrap ? 'span' : PerformantEllipsis
                          "
                          :class="[
                            `${prefix}-th-title`,
                            header.column.columnDef.meta?.headerWrap && `${prefix}-th-title-wrap`,
                          ]"
                        >
                          <FlexRender :header="header" />
                        </component>
                        <span
                          v-if="header.column.getCanSort()"
                          :class="[`${prefix}-sorter`, `${prefix}-sorter-icon`]"
                          aria-hidden="true"
                        >
                          <IconCaretUp
                            :class="
                              header.column.getIsSorted() === 'asc' && `${prefix}-grid-sort-active`
                            "
                          />
                          <IconCaretDown
                            :class="
                              header.column.getIsSorted() === 'desc' && `${prefix}-grid-sort-active`
                            "
                          />
                        </span>
                      </template>
                    </component>
                    <ColumnFilter
                      v-if="header.column.getCanFilter()"
                      :column="header.column"
                      :prefix="prefix"
                    >
                      <template v-if="slots.filterIcon" #icon
                        ><slot name="filterIcon" :column="header.column"
                      /></template>
                      <template v-if="slots.filter" #default
                        ><slot name="filter" :column="header.column"
                      /></template>
                    </ColumnFilter>
                    <button
                      v-if="header.column.getCanResize()"
                      type="button"
                      :class="`${prefix}-column-handle`"
                      aria-label="Resize column"
                      @pointerdown="
                        columnResize.start(
                          $event,
                          $event.currentTarget as HTMLElement,
                          header,
                          layout,
                          props.options?.columnResizeDirection,
                        )
                      "
                      @dblclick="resetTableHeaderSize(header)"
                      @keydown="
                        resizeTableHeaderByKey(
                          $event,
                          header,
                          layout,
                          props.options?.columnResizeDirection,
                        )
                      "
                    />
                  </component>
                </template>
              </component>
            </component>
            <component
              :is="components?.tbody ?? 'tbody'"
              v-for="section in bodySections"
              :key="section.kind"
              :data-table-section="section.kind"
              :class="[
                rowWindow?.itemSize !== undefined && `${prefix}-grid-window`,
                measured && `${prefix}-grid-measured`,
                section.kind !== 'center' && `${prefix}-grid-pinned-${section.kind}`,
              ]"
            >
              <component
                :is="components?.tr ?? 'tr'"
                v-if="!rowCount"
                :class="[`${prefix}-tr`, `${prefix}-tr-empty`]"
              >
                <component
                  :is="components?.td ?? 'td'"
                  :class="`${prefix}-td`"
                  :colspan="columnCount"
                >
                  <slot name="empty"><Empty /></slot>
                </component>
              </component>
              <component
                :is="components?.tr ?? 'tr'"
                v-for="(height, index) in section.before"
                :key="index"
                aria-hidden="true"
                ><component
                  :is="components?.td ?? 'td'"
                  :colspan="columnCount"
                  :style="{ height: `${height}px` }"
              /></component>
              <template v-for="(row, index) in section.rows" :key="row.id">
                <component
                  :is="components?.tr ?? 'tr'"
                  v-bind="getRowProps?.(row.original, section.first + index)"
                  :class="[
                    `${prefix}-tr`,
                    row.getIsSelected() && `${prefix}-tr-checked`,
                    dragState?.source === row.id && `${prefix}-tr-drag`,
                    dragState?.target === row.id && `${prefix}-tr-drop-target`,
                  ]"
                  :data-table-row="row.id"
                  :data-table-drag-row="canReorder && !row.getIsPinned() ? row.id : undefined"
                  :data-drag-sort-key="draggable ? JSON.stringify([row.id]) : undefined"
                  :data-table-drop-after="
                    dragState?.target === row.id && dragState.after ? true : undefined
                  "
                  :aria-rowindex="
                    rowWindow &&
                    (showHeader ? headerGroups.length : 0) +
                      (detailIndices?.indices.get(row.id) ?? section.first + index) +
                      1
                  "
                >
                  <template v-for="cell in getTableBodyCells(row, !!layout.gap)" :key="cell?.id">
                    <component :is="components?.td ?? 'td'" v-if="!cell" aria-hidden="true" />
                    <component
                      :is="components?.td ?? 'td'"
                      v-else
                      v-bind="
                        mergeProps(
                          { ...getCellProps?.(row.original, cell.column, section.first + index) },
                          cellSelectionAttrs(cell) ?? {},
                        )
                      "
                      :colspan="cell.getColSpan()"
                      :rowspan="cell.getRowSpan()"
                      :class="[
                        `${prefix}-td`,
                        getTablePinClass(prefix, cell.column),
                        cell.getIsGrouped() && `${prefix}-grid-grouped`,
                        cell.column.id === dragColumnId && `${prefix}-grid-drag-cell`,
                        (cell.column.id === selectionColumnId ||
                          cell.column.id === expansionColumnId ||
                          cell.column.id === dragColumnId) &&
                          `${prefix}-operation`,
                      ]"
                      :style="getTableColumnStyle(cell.column, layout.positions)"
                    >
                      <div
                        :class="[
                          `${prefix}-cell`,
                          `${prefix}-cell-align-${cell.column.columnDef.meta?.align ?? 'left'}`,
                        ]"
                      >
                        <button
                          v-if="cell.column.id === dragColumnId"
                          type="button"
                          :class="`${prefix}-drag-handle`"
                          :aria-label="t('table.dragHandle', row.id)"
                          aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                          :disabled="!canReorder || !!row.getIsPinned()"
                          @keydown="dragDriver?.keydown($event, row.id)"
                          ><slot name="dragHandleIcon"
                            ><IconDragDotVertical aria-hidden="true" /></slot
                        ></button>
                        <template v-else-if="cell.column.id === selectionColumnId">
                          <Radio
                            v-if="radioSelection"
                            uninject-group-context
                            :model-value="row.getIsSelected() ? row.id : ''"
                            :value="row.id"
                            :disabled="!row.getCanSelect()"
                            @change="row.toggleSelected(true)"
                          >
                            <span :class="`${prefix}-grid-sr-only`">Select row {{ row.id }}</span>
                          </Radio>
                          <Checkbox
                            v-else
                            uninject-group-context
                            v-bind="getTableCheckboxState(row)"
                            :disabled="!row.getCanSelect()"
                            @change="(value) => toggleTableCheckbox(row, value === true)"
                          >
                            <span :class="`${prefix}-grid-sr-only`">Select row {{ row.id }}</span>
                          </Checkbox>
                        </template>
                        <div
                          v-else-if="cell.column.id === expansionColumnId"
                          :style="{ marginInlineStart: `${row.depth * indentSize}px` }"
                        >
                          <button
                            v-if="row.getCanExpand()"
                            :class="`${prefix}-expand-btn`"
                            type="button"
                            :aria-label="row.getIsExpanded() ? 'Collapse row' : 'Expand row'"
                            :aria-expanded="row.getIsExpanded()"
                            :aria-busy="pendingLoad(row) || undefined"
                            :aria-disabled="pendingLoad(row) || undefined"
                            @click="lazyRows.toggle(row, loadMore, isLeaf)"
                          >
                            <slot
                              name="expandIcon"
                              :row="row.original"
                              :expanded="row.getIsExpanded()"
                            >
                              <IconMinus v-if="row.getIsExpanded()" />
                              <IconPlus v-else />
                            </slot>
                          </button>
                        </div>
                        <component
                          :is="
                            cell.column.columnDef.meta?.ellipsis ||
                            cell.column.columnDef.meta?.tooltip
                              ? PerformantEllipsis
                              : 'span'
                          "
                          v-else
                          v-bind="
                            cell.column.columnDef.meta?.tooltip !== undefined
                              ? { tooltip: cell.column.columnDef.meta.tooltip }
                              : undefined
                          "
                          :class="[`${prefix}-td-content`]"
                        >
                          <button
                            v-if="cell.getIsGrouped()"
                            type="button"
                            :class="`${prefix}-grid-group-toggle`"
                            :aria-expanded="row.getIsExpanded()"
                            @click="row.toggleExpanded()"
                          >
                            <IconRight aria-hidden="true" />
                            <span><FlexRender :cell="cell" /> ({{ row.subRows.length }})</span>
                          </button>
                          <FlexRender v-else :cell="cell" />
                        </component>
                      </div>
                    </component>
                  </template>
                </component>
                <component
                  :is="components?.tr ?? 'tr'"
                  v-if="hasDetail(row)"
                  :aria-rowindex="
                    detailIndices &&
                    (showHeader ? headerGroups.length : 0) + detailIndices.indices.get(row.id)! + 2
                  "
                  :class="[`${prefix}-tr`, `${prefix}-tr-expand`]"
                  data-table-detail
                  :data-drag-sort-key="draggable ? JSON.stringify([row.id, 'detail']) : undefined"
                >
                  <component
                    :is="components?.td ?? 'td'"
                    :class="`${prefix}-td`"
                    :colspan="columnCount"
                  >
                    <div :class="`${prefix}-cell`">
                      <slot v-if="slots.expandedRow" name="expandedRow" :row="row.original" />
                      <slot v-else name="empty"><Empty /></slot>
                    </div>
                  </component>
                </component>
              </template>
              <component :is="components?.tr ?? 'tr'" v-if="section.after" aria-hidden="true"
                ><component
                  :is="components?.td ?? 'td'"
                  :colspan="columnCount"
                  :style="{ height: `${section.after}px` }"
              /></component>
            </component>
            <component :is="components?.tbody ?? 'tbody'" v-if="slots.append">
              <component
                :is="components?.tr ?? 'tr'"
                :class="`${prefix}-tr`"
                :aria-rowindex="
                  rowWindow && rowCount
                    ? (showHeader ? headerGroups.length : 0) + indexedRowCount + 1
                    : undefined
                "
                ><component
                  :is="components?.td ?? 'td'"
                  :colspan="columnCount"
                  :class="`${prefix}-td`"
                  ><slot name="append" /></component
              ></component>
            </component>
            <tfoot v-if="footerGroups.length || summaries.length" :class="`${prefix}-grid-summary`">
              <component
                :is="components?.tr ?? 'tr'"
                v-for="(group, index) in footerGroups"
                :key="group.id"
                :class="[`${prefix}-tr`, `${prefix}-tr-summary`]"
                :aria-rowindex="
                  rowWindow && rowCount
                    ? (showHeader ? headerGroups.length : 0) +
                      indexedRowCount +
                      Number(!!slots.append) +
                      index +
                      1
                    : undefined
                "
              >
                <template
                  v-for="{ header: footer, colSpan, position } in group.headers"
                  :key="footer?.id"
                >
                  <component :is="components?.td ?? 'td'" v-if="!footer" aria-hidden="true" />
                  <component
                    :is="components?.td ?? 'td'"
                    v-else
                    v-bind="getFooterProps?.(footer.column)"
                    :colspan="colSpan"
                    :class="[`${prefix}-td`, position.className]"
                    :style="position.style"
                  >
                    <div :class="`${prefix}-cell`">
                      <FlexRender v-if="!footer.isPlaceholder" :footer="footer" />
                    </div>
                  </component>
                </template>
              </component>
              <component
                :is="components?.tr ?? 'tr'"
                v-for="({ record, cells }, index) in summaries"
                :key="index"
                :class="[`${prefix}-tr`, `${prefix}-tr-summary`]"
                :aria-rowindex="
                  rowWindow && rowCount
                    ? (showHeader ? headerGroups.length : 0) +
                      indexedRowCount +
                      Number(!!slots.append) +
                      footerGroups.length +
                      index +
                      1
                    : undefined
                "
              >
                <template v-for="cell in cells" :key="cell?.column.id">
                  <component :is="components?.td ?? 'td'" v-if="!cell" aria-hidden="true" />
                  <component
                    :is="components?.td ?? 'td'"
                    v-else
                    v-bind="getFooterProps?.(cell.column)"
                    :rowspan="cell.rowSpan"
                    :colspan="cell.colSpan"
                    :class="[
                      `${prefix}-td`,
                      getTablePinClass(
                        prefix,
                        cell.column,
                        cell.column.getIsPinned() === 'start' ? cell.lastColumn : cell.column,
                      ),
                    ]"
                    :style="getTableColumnStyle(cell.column, layout.positions, cell.lastColumn)"
                  >
                    <div :class="`${prefix}-cell`">
                      <slot
                        name="summaryCell"
                        :record="record"
                        :column="cell.column"
                        :row-index="index"
                        >{{ cell.value }}</slot
                      >
                    </div>
                  </component>
                </template>
              </component>
            </tfoot>
          </table>
        </div>
      </div>
    </Spin>
    <div v-if="slots.footer" :class="`${prefix}-footer`"><slot name="footer" /></div>
    <ReusePagination v-if="!pageOnTop" />
  </div>
</template>
