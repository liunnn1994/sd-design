<script setup lang="ts" generic="T extends RowData">
  import type { TableV2DragState } from '@sdata/web-core/table-v2/drag';
  import type { TableV2Features } from '@sdata/web-core/table-v2/foundation';
  import type {
    TableV2ColumnInstance,
    TableV2Instance,
    TableV2RowOrderChange,
    TableV2ScrollTarget,
    TableV2SummaryRow,
  } from '@sdata/web-core/table-v2/types';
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
    findTableV2Cell,
    getTableV2TabStop,
    handleTableV2CellKeydown,
    startTableV2CellSelection,
  } from '@sdata/web-core/table-v2/cell-selection';
  import {
    canDragTableV2Column,
    connectTableV2ColumnDrag,
  } from '@sdata/web-core/table-v2/column-drag';
  import {
    createTableV2ColumnResize,
    resetTableV2HeaderSize,
    resizeTableV2HeaderByKey,
  } from '@sdata/web-core/table-v2/column-resize';
  import { canReorderTableV2Rows, connectTableV2DragSort } from '@sdata/web-core/table-v2/drag';
  import {
    dragColumnId,
    expansionColumnId,
    getTableV2BodyCells,
    getTableV2Classes,
    getTableV2CheckboxState,
    getTableV2PageCheckboxState,
    toggleTableV2Checkbox,
    getTableV2Columns,
    getTableV2ColumnStyle,
    getTableV2FooterGroups,
    getTableV2SummaryRows,
    getTableV2HeaderCells,
    getTableV2HeaderPosition,
    getTableV2HeaderSortAttrs,
    getTableV2HeaderText,
    createTableV2OptionsResolver,
    createTableV2LazyRows,
    connectTableV2Scrollbar,
    scrollToTableV2Row,
    getTableV2PinClass,
    getTableV2RowSections,
    getTableV2DetailRowIndices,
    getTableV2BodySections,
    initialTableV2Viewport,
    measureTableV2Viewport,
    observeTableV2Viewport,
    getTableV2RowWindow,
    getTableV2MeasuredOffsets,
    observeTableV2RowHeights,
    getTableV2Layout,
    getTableV2PaginationClasses,
    selectionColumnId,
  } from '@sdata/web-core/table-v2/foundation';
  import { FlexRender, useTable } from '@tanstack/vue-table';
  import { createReusableTemplate } from '@vueuse/core';

  import type { TableV2Props } from './types';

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

  defineOptions({ name: 'TableV2' });
  const props = withDefaults(defineProps<TableV2Props<T>>(), {
    bordered: undefined,
    hoverable: undefined,
    stripe: undefined,
    expandable: undefined,
    stickyHeader: undefined,
    columnResizable: undefined,
    pagination: true,
    showHeader: true,
    indentSize: 16,
    pagePosition: 'br',
  });
  const slots = defineSlots<{
    toolbar?: (scope: { table: TableV2Instance<T> }) => unknown;
    expandedRow?: (scope: { row: T }) => unknown;
    empty?: () => unknown;
    append?: () => unknown;
    footer?: () => unknown;
    paginationLeft?: () => unknown;
    paginationRight?: () => unknown;
    dragHandleIcon?: () => unknown;
    summaryCell?: (scope: {
      record: TableV2SummaryRow;
      column: TableV2ColumnInstance<T>;
      rowIndex: number;
    }) => unknown;
    expandIcon?: (scope: { row: T; expanded: boolean }) => unknown;
    filterIcon?: (scope: { column: TableV2ColumnInstance<T> }) => unknown;
    filter?: (scope: { column: TableV2ColumnInstance<T> }) => unknown;
  }>();
  const emit = defineEmits<{ rowOrderChange: [change: TableV2RowOrderChange<T>] }>();

  const [DefinePagination, ReusePagination] = createReusableTemplate();
  const config = inject(configProviderInjectionKey, undefined);
  const stickyTop = computed(() => {
    const sticky =
      props.stickyHeader ??
      (props.scroll?.y !== undefined ||
        props.scroll?.maxHeight !== undefined ||
        props.virtualListProps?.height !== undefined);
    return typeof sticky === 'number' ? sticky : sticky ? 0 : undefined;
  });
  const hasStickyHeader = computed(() => props.showHeader && stickyTop.value !== undefined);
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
    typeof props.pagination === 'object' ? props.pagination : undefined,
  );
  const pageOnTop = computed(() => props.pagePosition.startsWith('t'));
  const { t } = useI18n();
  const prefix = getPrefixCls('table');
  const scrollbarPrefix = getPrefixCls('scrollbar');
  const classes = computed(() =>
    getTableV2Classes(prefix, {
      bordered: props.bordered ?? config?.table?.bordered,
      hoverable: props.hoverable ?? config?.table?.hoverable,
      stripe: props.stripe ?? config?.table?.stripe,
      size: props.size ?? config?.size,
      stickyHeader: hasStickyHeader.value,
    }),
  );
  const loadedVersion = shallowRef(0);
  const pendingVersion = shallowRef(0);
  const lazyRows = createTableV2LazyRows<T>((changedData) => {
    if (changedData) loadedVersion.value++;
    pendingVersion.value++;
  });
  const tableData = computed(() =>
    loadedVersion.value ? lazyRows.getData(props.data, props.loadMore) : props.data,
  );
  const hasDetails = computed(() => !!slots.expandedRow || !!props.showEmptyTree);
  const selection = computed(() =>
    typeof props.rowSelection === 'object' ? props.rowSelection : undefined,
  );
  const radioSelection = computed(
    () => props.rowSelection === 'radio' || selection.value?.type === 'radio',
  );
  const columns = computed(() =>
    getTableV2Columns(
      {
        columns: props.columns,
        rowSelection: props.rowSelection,
        expandable:
          props.expandable ?? (!!slots.expandedRow || !!props.loadMore || !!props.showEmptyTree),
        draggable: props.draggable,
      },
      hasDetails.value ? hasDetail : undefined,
    ),
  );
  const optionsResolver = createTableV2OptionsResolver<T>();
  const columnResize = createTableV2ColumnResize<T>();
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
        pagination: props.pagination !== false,
        columnResizable: props.columnResizable ?? config?.table?.columnResizable,
        options: lazyRows.configure(
          props.data,
          props.options,
          props.loadMore,
          props.isLeaf,
          props.hideExpandButtonOnEmpty,
          !!slots.expandedRow,
          props.showEmptyTree,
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

  const viewportSize = shallowRef(initialTableV2Viewport);
  const viewportWidth = computed(() => viewportSize.value.width);
  const layout = computed(() =>
    getTableV2Layout(table, props.scroll?.x, viewportWidth.value, props.scroll?.minWidth),
  );
  const leafColumns = computed(() => layout.value.tracks.map(({ column }) => column));
  const headerGroups = computed(() =>
    table.getHeaderGroups().map((group) => ({
      id: group.id,
      headers: getTableV2HeaderCells(
        group.headers.filter((header) => header.rowSpan > 0),
        layout.value.gap?.index,
      ).map((cell) =>
        cell
          ? {
              ...cell,
              position: getTableV2HeaderPosition(prefix, cell.header, layout.value.positions),
              canDrag: props.columnDraggable && canDragTableV2Column(cell.header.column),
            }
          : { header: null, colSpan: 1, position: null, canDrag: false },
      ),
    })),
  );
  const footerGroups = computed(() =>
    getTableV2FooterGroups(table).map((group) => ({
      id: group.id,
      headers: getTableV2HeaderCells(group.headers, layout.value.gap?.index).map((cell) =>
        cell
          ? {
              ...cell,
              position: getTableV2HeaderPosition(prefix, cell.header, layout.value.positions),
            }
          : { header: null, colSpan: 1, position: null },
      ),
    })),
  );
  const sections = computed(() => getTableV2RowSections(table));
  const summaries = computed(() => getTableV2SummaryRows(table, props, layout.value.gap?.index));
  const rowCount = computed(
    () => sections.value.top.length + sections.value.center.length + sections.value.bottom.length,
  );
  const viewport = useTemplateRef<HTMLDivElement>('viewport');
  const dragState = shallowRef<TableV2DragState | null>(null);
  const dragMessage = shallowRef('');
  const columnDragState = shallowRef<TableV2DragState | null>(null);
  watch(
    [viewport, () => props.scrollbar],
    ([element, settings], _, onCleanup) => {
      if (element && settings) {
        const dispose = connectTableV2Scrollbar(element, settings, scrollbarPrefix);
        if (dispose) onCleanup(dispose);
      }
    },
    { flush: 'post' },
  );
  let columnDragDriver: ReturnType<typeof connectTableV2ColumnDrag<T>> | undefined;
  watch(
    [viewport, () => props.showHeader, () => props.columnDraggable, () => props.components?.thead],
    ([element, showHeader, enabled], _, onCleanup) => {
      if (!element || !showHeader || !enabled) return;
      const head = element.querySelector<HTMLTableSectionElement>(':scope > table > thead');
      if (!head) return;
      const driver = connectTableV2ColumnDrag(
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
  const canReorder = computed(() => !!props.draggable && canReorderTableV2Rows(table));
  let dragDriver: ReturnType<typeof connectTableV2DragSort<T>> | undefined;
  watch(
    [viewport, () => !!props.draggable],
    ([element, enabled], _, onCleanup) => {
      if (!element || !enabled) return;
      const driver = connectTableV2DragSort(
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
      viewportSize.value = measureTableV2Viewport(
        viewport.value,
        viewportSize.value,
        !!props.virtualListProps,
      );
    }
  }
  watch(
    [viewport, () => !!props.virtualListProps, () => props.showHeader],
    ([element], _, onCleanup) => {
      if (element) onCleanup(observeTableV2Viewport(element, measureViewport));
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
      ? getTableV2MeasuredOffsets(sections.value.center, props.virtualListProps, heights.value)
      : undefined,
  );
  watch(
    [viewport, measured, () => props.data],
    ([element, enabled], _, onCleanup) => {
      if (element && enabled)
        onCleanup(
          observeTableV2RowHeights(element, (next) => {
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
    getTableV2RowWindow(
      table,
      sections.value.center,
      maxHeight.value === undefined ? undefined : props.virtualListProps,
      { ...viewportSize.value, header: viewportSize.value.header + headerInset.value },
      hasDetails.value,
      hasStickyHeader.value,
      offsets.value,
    ),
  );
  function hasDetail(row: Row<TableV2Features, T>) {
    return (
      row.getIsExpanded() &&
      !row.getIsGrouped() &&
      (!!slots.expandedRow || (!!props.showEmptyTree && lazyRows.isEmpty(row)))
    );
  }
  const detailIndices = computed(() =>
    rowWindow.value && hasDetails.value
      ? getTableV2DetailRowIndices(sections.value, hasDetail)
      : undefined,
  );
  const indexedRowCount = computed(() => detailIndices.value?.count ?? rowCount.value);
  const bodySections = computed(() => getTableV2BodySections(sections.value, rowWindow.value));
  let pendingScroll: (TableV2ScrollTarget & { key: string }) | undefined;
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
        scrollToTableV2Row(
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
    getTableV2TabStop(
      table,
      bodySections.value.flatMap(({ rows }) => rows),
    ),
  );
  const columnCount = computed(() =>
    Math.max(1, leafColumns.value.length + Number(!!layout.value.gap)),
  );

  function cellSelectionAttrs(cell: Cell<TableV2Features, T>) {
    if (!cell.getCanSelect()) return;
    return {
      'aria-selected': cell.getIsSelected(),
      'data-sd-cell': cell.id,
      'tabindex': tabStop.value === cell.id ? 0 : -1,
      'onMousedown': (event: MouseEvent) =>
        !event.defaultPrevented &&
        startTableV2CellSelection(cell, event, event.currentTarget as HTMLTableCellElement),
      'onMouseenter': (event: MouseEvent) =>
        !event.defaultPrevented && cell.getSelectionExtendHandler()?.(event),
      'onKeydown': (event: KeyboardEvent) =>
        !event.defaultPrevented &&
        handleTableV2CellKeydown(
          cell,
          event,
          event.currentTarget as HTMLTableCellElement,
          focusVirtualRow,
        ),
    };
  }

  function scrollIntoView(target: TableV2ScrollTarget) {
    pendingScroll = undefined;
    correctedHeights = undefined;
    if (
      viewport.value &&
      scrollToTableV2Row(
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

  function pendingLoad(row: Row<TableV2Features, T>) {
    void pendingVersion.value;
    return lazyRows.isPending(row);
  }

  function focusVirtualRow(row: Row<TableV2Features, T>, cellId: string) {
    if (!viewport.value || !rowWindow.value) return;
    const index = sections.value.center.indexOf(row);
    if (index < 0) return;
    viewport.value.scrollTop =
      rowWindow.value.offsetAt(index) + (hasStickyHeader.value ? 0 : viewportSize.value.header);
    measureViewport();
    void nextTick(() =>
      findTableV2Cell(viewport.value?.querySelector(':scope > table'), cellId)?.focus(),
    );
  }
</script>

<template>
  <div :class="[classes, dragState && `${prefix}-dragging`]" :aria-busy="isLoading">
    <span v-if="draggable || columnDraggable" :class="`${prefix}-v2-sr-only`" role="status">{{
      dragMessage
    }}</span>
    <div v-if="slots.toolbar" :class="`${prefix}-v2-toolbar`"
      ><slot name="toolbar" :table="table"
    /></div>
    <DefinePagination>
      <div
        v-if="pagination && table.getRowCount() > 0"
        :class="getTableV2PaginationClasses(prefix, pagePosition)"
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
    <Spin v-bind="loadingProps" :loading="isLoading">
      <div :class="[`${prefix}-container`, scrollbar && scrollbarPrefix]">
        <div
          ref="viewport"
          :class="`${prefix}-v2-viewport`"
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
            :class="`${prefix}-v2-element`"
            :aria-label="ariaLabel"
            :style="{
              ...layout.style,
              '--sd-table-v2-header-inset': headerInset ? `${headerInset}px` : undefined,
              '--sd-table-v2-item-size':
                rowWindow?.itemSize !== undefined ? `${rowWindow.itemSize}px` : undefined,
              '--sd-table-v2-min-item-size':
                typeof virtualListProps?.minItemSize === 'number'
                  ? `${virtualListProps.minItemSize}px`
                  : virtualListProps?.minItemSize,
              '--sd-table-v2-sticky-offset': hasStickyHeader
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
                      ...getTableV2HeaderSortAttrs(header.column),
                    }"
                    :colspan="colSpan"
                    :rowspan="header.rowSpan"
                    :scope="header.column.columns.length ? 'colgroup' : 'col'"
                    :data-table-v2-drag-column="canDrag ? header.column.id : undefined"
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
                        `${prefix}-v2-filter-start`,
                      header.column.getCanSort() && `${prefix}-v2-sortable`,
                      (header.column.id === selectionColumnId ||
                        header.column.id === dragColumnId) &&
                        `${prefix}-operation`,
                      header.column.getCanResize() && `${prefix}-v2-resizable`,
                      header.column.getIsSorted() && `${prefix}-col-sorted`,
                      header.column.getIsResizing() && `${prefix}-th-resizing`,
                    ]"
                    :style="position.style"
                  >
                    <button
                      v-if="canDrag"
                      type="button"
                      :class="`${prefix}-v2-column-drag-handle`"
                      :aria-label="t('table.columnDragHandle', getTableV2HeaderText(header.column))"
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
                          `${prefix}-cell-with-sorter ${prefix}-v2-sort-button`,
                        `${prefix}-cell-align-${position.style.textAlign ?? 'left'}`,
                        header.column.getCanFilter() &&
                          (filterIconAlignLeft
                            ? `${prefix}-v2-filter-left`
                            : `${prefix}-cell-with-end-filter`),
                      ]"
                    >
                      <template v-if="header.column.id === selectionColumnId">
                        <Checkbox
                          v-if="!radioSelection && (selection?.showCheckedAll ?? !selection)"
                          uninject-group-context
                          v-bind="getTableV2PageCheckboxState(table)"
                          @change="(value) => table.toggleAllPageRowsSelected(value === true)"
                        >
                          <span :class="`${prefix}-v2-sr-only`">Select page rows</span>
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
                              header.column.getIsSorted() === 'asc' && `${prefix}-v2-sort-active`
                            "
                          />
                          <IconCaretDown
                            :class="
                              header.column.getIsSorted() === 'desc' && `${prefix}-v2-sort-active`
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
                      @dblclick="resetTableV2HeaderSize(header)"
                      @keydown="
                        resizeTableV2HeaderByKey(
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
              :data-table-v2-section="section.kind"
              :class="[
                rowWindow?.itemSize !== undefined && `${prefix}-v2-window`,
                measured && `${prefix}-v2-measured`,
                section.kind !== 'center' && `${prefix}-v2-pinned-${section.kind}`,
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
                  :data-table-v2-row="row.id"
                  :data-table-v2-drag-row="canReorder && !row.getIsPinned() ? row.id : undefined"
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
                  <template v-for="cell in getTableV2BodyCells(row, !!layout.gap)" :key="cell?.id">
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
                        getTableV2PinClass(prefix, cell.column),
                        cell.getIsGrouped() && `${prefix}-v2-grouped`,
                        cell.column.id === dragColumnId && `${prefix}-v2-drag-cell`,
                        (cell.column.id === selectionColumnId ||
                          cell.column.id === expansionColumnId ||
                          cell.column.id === dragColumnId) &&
                          `${prefix}-operation`,
                      ]"
                      :style="getTableV2ColumnStyle(cell.column, layout.positions)"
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
                            <span :class="`${prefix}-v2-sr-only`">Select row {{ row.id }}</span>
                          </Radio>
                          <Checkbox
                            v-else
                            uninject-group-context
                            v-bind="getTableV2CheckboxState(row)"
                            :disabled="!row.getCanSelect()"
                            @change="(value) => toggleTableV2Checkbox(row, value === true)"
                          >
                            <span :class="`${prefix}-v2-sr-only`">Select row {{ row.id }}</span>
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
                            :class="`${prefix}-v2-group-toggle`"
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
                  data-table-v2-detail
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
            <tfoot v-if="footerGroups.length || summaries.length" :class="`${prefix}-v2-summary`">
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
                      getTableV2PinClass(
                        prefix,
                        cell.column,
                        cell.column.getIsPinned() === 'start' ? cell.lastColumn : cell.column,
                      ),
                    ]"
                    :style="getTableV2ColumnStyle(cell.column, layout.positions, cell.lastColumn)"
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
