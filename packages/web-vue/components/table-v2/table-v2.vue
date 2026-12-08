<script setup lang="ts" generic="T extends RowData">
  import type { TableV2DragState } from '@sdata/web-core/table-v2/drag';
  import type { TableV2Features } from '@sdata/web-core/table-v2/foundation';
  import type {
    TableV2ColumnInstance,
    TableV2Instance,
    TableV2Props,
    TableV2RowOrderChange,
  } from '@sdata/web-core/table-v2/types';
  import type { Cell, Row, RowData } from '@tanstack/vue-table';

  import {
    computed,
    inject,
    nextTick,
    onScopeDispose,
    shallowRef,
    useTemplateRef,
    watch,
  } from 'vue';

  import {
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
    getTableV2Columns,
    getTableV2ColumnStyle,
    getTableV2FooterGroups,
    getTableV2HeaderCells,
    getTableV2HeaderPosition,
    getTableV2HeaderText,
    createTableV2OptionsResolver,
    getTableV2PinClass,
    getTableV2RowSections,
    getTableV2BodySections,
    initialTableV2Viewport,
    measureTableV2Viewport,
    observeTableV2Viewport,
    getTableV2RowWindow,
    getTableV2Layout,
    selectionColumnId,
  } from '@sdata/web-core/table-v2/foundation';
  import { FlexRender, useTable } from '@tanstack/vue-table';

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
  });
  const slots = defineSlots<{
    toolbar?: (scope: { table: TableV2Instance<T> }) => unknown;
    expandedRow?: (scope: { row: T }) => unknown;
    empty?: () => unknown;
    filter?: (scope: { column: TableV2ColumnInstance<T> }) => unknown;
  }>();
  const emit = defineEmits<{ rowOrderChange: [change: TableV2RowOrderChange<T>] }>();

  const config = inject(configProviderInjectionKey, undefined);
  const hasStickyHeader = computed(() => props.stickyHeader ?? props.scroll?.y !== undefined);
  const { t } = useI18n();
  const prefix = getPrefixCls('table');
  const classes = computed(() =>
    getTableV2Classes(prefix, {
      bordered: props.bordered ?? config?.table?.bordered,
      hoverable: props.hoverable ?? config?.table?.hoverable,
      stripe: props.stripe ?? config?.table?.stripe,
      size: props.size ?? config?.size,
      stickyHeader: hasStickyHeader.value,
    }),
  );
  const columns = computed(() =>
    getTableV2Columns(
      {
        columns: props.columns,
        rowSelection: props.rowSelection,
        expandable: props.expandable ?? !!slots.expandedRow,
        draggable: props.draggable,
      },
      !!slots.expandedRow,
    ),
  );
  const optionsResolver = createTableV2OptionsResolver<T>();
  const columnResize = createTableV2ColumnResize<T>();
  onScopeDispose(columnResize.dispose);
  const options = computed(() =>
    optionsResolver.resolve(
      {
        data: props.data,
        columns: props.columns,
        rowKey: props.rowKey,
        rowSelection: props.rowSelection,
        pagination: props.pagination,
        columnResizable: props.columnResizable ?? config?.table?.columnResizable,
        options: props.options,
      },
      columns.value,
      !!slots.expandedRow,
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
  defineExpose({ table });

  const viewportSize = shallowRef(initialTableV2Viewport);
  const viewportWidth = computed(() => viewportSize.value.width);
  const layout = computed(() => getTableV2Layout(table, props.scroll?.x, viewportWidth.value));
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
  const rowCount = computed(
    () => sections.value.top.length + sections.value.center.length + sections.value.bottom.length,
  );
  const viewport = useTemplateRef<HTMLDivElement>('viewport');
  const dragState = shallowRef<TableV2DragState | null>(null);
  const dragMessage = shallowRef('');
  const columnDragState = shallowRef<TableV2DragState | null>(null);
  const heading = useTemplateRef<HTMLTableSectionElement>('heading');
  let columnDragDriver: ReturnType<typeof connectTableV2ColumnDrag<T>> | undefined;
  watch(
    [viewport, heading, () => props.columnDraggable],
    ([element, head, enabled], _, onCleanup) => {
      if (!element || !head || !enabled) return;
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
    [viewport, () => !!props.virtualListProps],
    ([element], _, onCleanup) => {
      if (element) onCleanup(observeTableV2Viewport(element, measureViewport));
    },
    { flush: 'post' },
  );
  const rowWindow = computed(() =>
    getTableV2RowWindow(
      table,
      sections.value.center,
      props.scroll?.y === undefined ? undefined : props.virtualListProps,
      viewportSize.value,
      !!slots.expandedRow,
      hasStickyHeader.value,
    ),
  );
  const bodySections = computed(() => getTableV2BodySections(sections.value, rowWindow.value));
  const page = computed(() => table.atoms.pagination.get());
  const tabStop = computed(() =>
    getTableV2TabStop(
      table,
      bodySections.value.flatMap(({ rows }) => rows),
    ),
  );
  const columnCount = computed(() =>
    Math.max(1, leafColumns.value.length + Number(!!layout.value.gap)),
  );
  const maxHeight = computed(() =>
    typeof props.scroll?.y === 'number' ? `${props.scroll.y}px` : props.scroll?.y,
  );

  function cellSelectionAttrs(cell: Cell<TableV2Features, T>) {
    if (!cell.getCanSelect()) return;
    return {
      'aria-selected': cell.getIsSelected(),
      'data-sd-cell': cell.id,
      'tabindex': tabStop.value === cell.id ? 0 : -1,
      'onMousedown': (event: MouseEvent) =>
        startTableV2CellSelection(cell, event, event.currentTarget as HTMLTableCellElement),
      'onMouseenter': cell.getSelectionExtendHandler(),
      'onKeydown': (event: KeyboardEvent) =>
        handleTableV2CellKeydown(
          cell,
          event,
          event.currentTarget as HTMLTableCellElement,
          focusVirtualRow,
        ),
    };
  }

  function focusVirtualRow(row: Row<TableV2Features, T>, cellId: string) {
    if (!viewport.value || !rowWindow.value) return;
    const index = sections.value.center.indexOf(row);
    if (index < 0) return;
    viewport.value.scrollTop =
      index * rowWindow.value.itemSize + (hasStickyHeader.value ? 0 : viewportSize.value.header);
    measureViewport();
    void nextTick(() =>
      viewport.value?.querySelector<HTMLElement>(`[data-sd-cell="${CSS.escape(cellId)}"]`)?.focus(),
    );
  }
</script>

<template>
  <div :class="[classes, dragState && `${prefix}-dragging`]" :aria-busy="loading">
    <span v-if="draggable || columnDraggable" :class="`${prefix}-v2-sr-only`" role="status">{{
      dragMessage
    }}</span>
    <div v-if="slots.toolbar" :class="`${prefix}-v2-toolbar`"
      ><slot name="toolbar" :table="table"
    /></div>
    <Spin :loading="loading">
      <div :class="`${prefix}-container`">
        <div
          ref="viewport"
          :class="`${prefix}-v2-viewport`"
          role="region"
          :aria-label="ariaLabel ?? t('table.scrollRegion')"
          tabindex="0"
          :style="{
            maxHeight,
            scrollPaddingBlockStart: hasStickyHeader ? `${viewportSize.header}px` : undefined,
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
              '--sd-table-v2-item-size': rowWindow && `${rowWindow.itemSize}px`,
              '--sd-table-v2-sticky-offset':
                (stickyHeader ?? scroll?.y !== undefined) ? `${viewportSize.header}px` : undefined,
            }"
            :aria-rowcount="
              rowWindow && rowCount
                ? headerGroups.length + rowCount + footerGroups.length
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
            <thead ref="heading">
              <tr
                v-for="(group, index) in headerGroups"
                :key="group.id"
                :class="`${prefix}-tr`"
                :aria-rowindex="rowWindow && rowCount ? index + 1 : undefined"
              >
                <template
                  v-for="{ header, colSpan, position, canDrag } in group.headers"
                  :key="header?.id"
                >
                  <td v-if="!header" aria-hidden="true" />
                  <th
                    v-else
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
                      header.column.getCanSort() && `${prefix}-v2-sortable`,
                      (header.column.id === selectionColumnId ||
                        header.column.id === dragColumnId) &&
                        `${prefix}-operation`,
                      header.column.getCanResize() && `${prefix}-v2-resizable`,
                      header.column.getIsSorted() && `${prefix}-col-sorted`,
                      header.column.getIsResizing() && `${prefix}-th-resizing`,
                    ]"
                    :style="position.style"
                    :aria-sort="
                      header.column.getIsSorted() && header.column.getSortIndex() === 0
                        ? header.column.getIsSorted() === 'asc'
                          ? 'ascending'
                          : 'descending'
                        : undefined
                    "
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
                        header.column.getCanFilter() && `${prefix}-cell-with-end-filter`,
                      ]"
                    >
                      <template v-if="header.column.id === selectionColumnId">
                        <Checkbox
                          v-if="rowSelection !== 'radio'"
                          uninject-group-context
                          :model-value="table.getIsAllPageRowsSelected()"
                          :indeterminate="table.getIsSomePageRowsSelected()"
                          @change="(value) => table.toggleAllPageRowsSelected(value === true)"
                        >
                          <span :class="`${prefix}-v2-sr-only`">Select page rows</span>
                        </Checkbox>
                      </template>
                      <template v-else-if="header.column.id !== expansionColumnId">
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
                  </th>
                </template>
              </tr>
            </thead>
            <tbody
              v-for="section in bodySections"
              :key="section.kind"
              :class="[
                rowWindow && `${prefix}-v2-window`,
                section.kind !== 'center' && `${prefix}-v2-pinned-${section.kind}`,
              ]"
            >
              <tr v-if="!rowCount" :class="[`${prefix}-tr`, `${prefix}-tr-empty`]">
                <td :class="`${prefix}-td`" :colspan="columnCount">
                  <slot name="empty"><Empty /></slot>
                </td>
              </tr>
              <tr v-for="(height, index) in section.before" :key="index" aria-hidden="true"
                ><td :colspan="columnCount" :style="{ height: `${height}px` }"
              /></tr>
              <template v-for="(row, index) in section.rows" :key="row.id">
                <tr
                  :class="[
                    `${prefix}-tr`,
                    row.getIsSelected() && `${prefix}-tr-checked`,
                    dragState?.source === row.id && `${prefix}-tr-drag`,
                    dragState?.target === row.id && `${prefix}-tr-drop-target`,
                  ]"
                  :data-table-v2-drag-row="canReorder && !row.getIsPinned() ? row.id : undefined"
                  :data-drag-sort-key="draggable ? JSON.stringify([row.id]) : undefined"
                  :data-table-drop-after="
                    dragState?.target === row.id && dragState.after ? true : undefined
                  "
                  :aria-rowindex="rowWindow && headerGroups.length + section.first + index + 1"
                >
                  <template v-for="cell in getTableV2BodyCells(row, !!layout.gap)" :key="cell?.id">
                    <td v-if="!cell" aria-hidden="true" />
                    <td
                      v-else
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
                      v-bind="cellSelectionAttrs(cell)"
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
                          ><IconDragDotVertical aria-hidden="true"
                        /></button>
                        <template v-else-if="cell.column.id === selectionColumnId">
                          <Radio
                            v-if="rowSelection === 'radio'"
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
                            :model-value="row.getIsSelected()"
                            :indeterminate="row.getIsSomeSelected()"
                            :disabled="!row.getCanSelect()"
                            @change="(value) => row.toggleSelected(value === true)"
                          >
                            <span :class="`${prefix}-v2-sr-only`">Select row {{ row.id }}</span>
                          </Checkbox>
                        </template>
                        <div
                          v-else-if="cell.column.id === expansionColumnId"
                          :style="{ marginInlineStart: `${row.depth * 16}px` }"
                        >
                          <button
                            v-if="row.getCanExpand()"
                            :class="`${prefix}-expand-btn`"
                            type="button"
                            :aria-label="row.getIsExpanded() ? 'Collapse row' : 'Expand row'"
                            :aria-expanded="row.getIsExpanded()"
                            @click="row.toggleExpanded()"
                          >
                            <IconMinus v-if="row.getIsExpanded()" />
                            <IconPlus v-else />
                          </button>
                        </div>
                        <component
                          :is="cell.column.columnDef.meta?.ellipsis ? PerformantEllipsis : 'span'"
                          v-else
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
                    </td>
                  </template>
                </tr>
                <tr
                  v-if="$slots.expandedRow && row.getIsExpanded() && !row.getIsGrouped()"
                  :class="[`${prefix}-tr`, `${prefix}-tr-expand`]"
                  :data-drag-sort-key="draggable ? JSON.stringify([row.id, 'detail']) : undefined"
                >
                  <td :class="`${prefix}-td`" :colspan="columnCount">
                    <div :class="`${prefix}-cell`"
                      ><slot name="expandedRow" :row="row.original"
                    /></div>
                  </td>
                </tr>
              </template>
              <tr v-if="section.after" aria-hidden="true"
                ><td :colspan="columnCount" :style="{ height: `${section.after}px` }"
              /></tr>
            </tbody>
            <tfoot v-if="footerGroups.length" :class="`${prefix}-v2-summary`">
              <tr
                v-for="(group, index) in footerGroups"
                :key="group.id"
                :class="[`${prefix}-tr`, `${prefix}-tr-summary`]"
                :aria-rowindex="
                  rowWindow && rowCount ? headerGroups.length + rowCount + index + 1 : undefined
                "
              >
                <template
                  v-for="{ header: footer, colSpan, position } in group.headers"
                  :key="footer?.id"
                >
                  <td v-if="!footer" aria-hidden="true" />
                  <td
                    v-else
                    :colspan="colSpan"
                    :class="[`${prefix}-td`, position.className]"
                    :style="position.style"
                  >
                    <div :class="`${prefix}-cell`">
                      <FlexRender v-if="!footer.isPlaceholder" :footer="footer" />
                    </div>
                  </td>
                </template>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </Spin>
    <div v-if="pagination && table.getRowCount() > 0" :class="`${prefix}-pagination`">
      <Pagination
        show-total
        show-page-size
        :total="table.getRowCount()"
        :current="page.pageIndex + 1"
        :page-size="page.pageSize"
        @change="(current) => table.setPageIndex(current - 1)"
        @page-size-change="table.setPageSize"
      />
    </div>
  </div>
</template>
