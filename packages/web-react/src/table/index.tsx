import type { TableDragState } from '@sdata/web-core/table/drag';
import type { TableFeatures } from '@sdata/web-core/table/foundation';
import type {
  TableColumnInstance,
  TableInstance,
  TableProps as SharedProps,
  TableRowOrderChange,
  TableScrollTarget,
  TableSummaryRow,
} from '@sdata/web-core/table/types';
import type { Row, RowData } from '@tanstack/react-table';
import type {
  CSSProperties,
  ElementType,
  HTMLAttributes,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  Ref,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';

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
  downloadTableCsv,
  getTableHeaderText,
  createTableOptionsResolver,
  createTableLazyRows,
  connectTableScrollbar,
  scrollToTableRow,
  getTablePinClass,
  getTableBodySections,
  getTableRowSections,
  getTableDetailRowIndices,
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
import { FlexRender, useTable } from '@tanstack/react-table';
import {
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';

import type { PaginationProps } from '../pagination/index.js';
import type { SpinProps } from '../spin/index.js';

import { Checkbox } from '../checkbox/index.js';
import { useConfig, usePrefix } from '../config-provider/index.js';
import { PerformantEllipsis } from '../ellipsis/index.js';
import { Empty } from '../empty/index.js';
import IconCaretDown from '../icon/icon-caret-down.js';
import IconCaretUp from '../icon/icon-caret-up.js';
import IconDragDotVertical from '../icon/icon-drag-dot-vertical.js';
import IconMinus from '../icon/icon-minus.js';
import IconPlus from '../icon/icon-plus.js';
import IconRight from '../icon/icon-right.js';
import { useI18n } from '../locale/index.js';
import { Pagination } from '../pagination/index.js';
import { Radio } from '../radio/index.js';
import { Spin } from '../spin/index.js';
import { TableColumnFilter } from './column-filter.js';

export { createTableColumnHelper } from '@sdata/web-core/table/foundation';
export type { UnknownRecord as TableData } from 'type-fest';
export type {
  TableColumn,
  TableColumnInstance,
  TableColumnMeta,
  TableDraggable,
  TableInstance,
  TableOptions,
  TableRowOrderChange,
  TableOperationColumn,
  TablePagePosition,
  TableRowSelection,
  TableScrollTarget,
  TableSummaryRow,
} from '@sdata/web-core/table/types';

export interface TableProps<T extends RowData>
  extends
    Omit<SharedProps<T>, 'loading' | 'pagination'>,
    Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'draggable'> {
  ref?: Ref<
    TableInstance<T> & {
      downloadCsv: (filename?: string) => void;
      scrollIntoView: (target: TableScrollTarget) => void;
    }
  >;
  loading?: boolean | SpinProps;
  spinProps?: SpinProps;
  pagination?:
    | boolean
    | Omit<PaginationProps, 'total' | 'current' | 'pageSize' | 'onChange' | 'onPageSizeChange'>;
  components?: Partial<Record<'thead' | 'tbody' | 'tr' | 'td' | 'th', ElementType>>;
  getRowProps?: (row: T, index: number) => HTMLAttributes<HTMLTableRowElement>;
  getCellProps?: (
    row: T,
    column: TableColumnInstance<T>,
    index: number,
  ) => TdHTMLAttributes<HTMLTableCellElement>;
  getHeaderProps?: (column: TableColumnInstance<T>) => ThHTMLAttributes<HTMLTableCellElement>;
  getFooterProps?: (column: TableColumnInstance<T>) => TdHTMLAttributes<HTMLTableCellElement>;
  renderAppend?: () => ReactNode;
  renderFooter?: () => ReactNode;
  renderPaginationLeft?: () => ReactNode;
  renderPaginationRight?: () => ReactNode;
  renderDragHandleIcon?: () => ReactNode;
  renderSummaryCell?: (
    record: TableSummaryRow,
    column: TableColumnInstance<T>,
    rowIndex: number,
  ) => ReactNode;
  renderExpandIcon?: (row: T, expanded: boolean) => ReactNode;
  renderToolbar?: (table: TableInstance<T>) => ReactNode;
  renderExpandedRow?: (row: T) => ReactNode;
  renderEmpty?: () => ReactNode;
  renderFilterIcon?: (column: TableColumnInstance<T>) => ReactNode;
  renderFilter?: (column: TableColumnInstance<T>) => ReactNode;
  onRowOrderChange?: (change: TableRowOrderChange<T>) => void;
}

export function Table<T extends RowData>({
  data,
  columns,
  options,
  rowKey,
  rowSelection,
  expandable,
  loadMore,
  isLeaf,
  hideExpandButtonOnEmpty: hideExpandButtonOnEmptyProp,
  showEmptyTree: showEmptyTreeProp,
  draggable,
  columnDraggable,
  columnResizable,
  pagination: paginationProp,
  bordered,
  hoverable,
  stripe,
  size,
  stickyHeader: stickyHeaderProp,
  scroll,
  virtualListProps,
  loading,
  spinProps,
  showHeader: showHeaderProp,
  pagePosition: pagePositionProp,
  indentSize: indentSizeProp,
  filterIconAlignLeft: filterIconAlignLeftProp,
  components,
  getRowProps,
  getCellProps,
  getHeaderProps,
  getFooterProps,
  renderAppend,
  renderFooter,
  renderPaginationLeft,
  renderPaginationRight,
  renderDragHandleIcon,
  renderExpandIcon,
  renderSummaryCell,
  summary,
  summaryText: summaryTextProp,
  summarySpanMethod,
  ariaLabel,
  scrollbar: scrollbarProp,
  renderToolbar,
  renderExpandedRow,
  renderEmpty,
  renderFilter,
  renderFilterIcon,
  onRowOrderChange,
  ref,
  className,
  ...attrs
}: TableProps<T>) {
  const {
    thead: Head = 'thead',
    tbody: Body = 'tbody',
    tr: TableRow = 'tr',
    td: DataCell = 'td',
    th: HeadingCell = 'th',
  } = components ?? {};
  const prefix = usePrefix('table');
  const scrollbarPrefix = usePrefix('scrollbar');
  const config = useConfig();
  const pagination = paginationProp ?? config.table?.pagination ?? true;
  const pagePosition = pagePositionProp ?? config.table?.pagePosition ?? 'br';
  const indentSize = indentSizeProp ?? config.table?.indentSize ?? 16;
  const showHeader = showHeaderProp ?? config.table?.showHeader ?? true;
  const filterIconAlignLeft = filterIconAlignLeftProp ?? config.table?.filterIconAlignLeft ?? false;
  const hideExpandButtonOnEmpty =
    hideExpandButtonOnEmptyProp ?? config.table?.hideExpandButtonOnEmpty ?? false;
  const showEmptyTree = showEmptyTreeProp ?? config.table?.showEmptyTree ?? false;
  const summaryText = summaryTextProp ?? config.table?.summaryText;
  const scrollbar = scrollbarProp ?? config.table?.scrollbar ?? false;
  const stickyHeader = stickyHeaderProp ?? config.table?.stickyHeader;
  const { t } = useI18n();
  const selection = typeof rowSelection === 'object' ? rowSelection : undefined;
  const radioSelection = rowSelection === 'radio' || selection?.type === 'radio';
  const showPagination = pagination !== false;
  const [loadedVersion, setLoadedVersion] = useState(0);
  const [, setPendingVersion] = useState(0);
  const [lazyRows] = useState(() =>
    createTableLazyRows<T>((changedData) => {
      if (changedData) setLoadedVersion((version) => version + 1);
      setPendingVersion((version) => version + 1);
    }),
  );
  const tableData = useMemo(
    () => (loadedVersion ? lazyRows.getData(data, loadMore) : data),
    [data, loadMore, loadedVersion, lazyRows],
  );
  const hasDetails = !!renderExpandedRow || !!showEmptyTree;
  const hasDetail = useCallback(
    (row: Row<TableFeatures, T>) =>
      row.getIsExpanded() &&
      !row.getIsGrouped() &&
      (!!renderExpandedRow || (!!showEmptyTree && lazyRows.isEmpty(row))),
    [renderExpandedRow, showEmptyTree, lazyRows],
  );
  const showExpansion = expandable ?? (!!renderExpandedRow || !!loadMore || !!showEmptyTree);
  const tableColumns = useMemo(
    () =>
      getTableColumns(
        { columns, rowSelection, expandable: showExpansion, draggable },
        hasDetails ? hasDetail : undefined,
      ),
    [columns, rowSelection, showExpansion, draggable, hasDetails, hasDetail],
  );
  const [optionsResolver] = useState(createTableOptionsResolver<T>);
  const [columnResize] = useState(createTableColumnResize<T>);
  useEffect(() => columnResize.dispose, [columnResize]);
  const table = useTable(
    optionsResolver.resolve(
      {
        data: tableData,
        columns,
        options: lazyRows.configure(
          data,
          options,
          loadMore,
          isLeaf,
          hideExpandButtonOnEmpty,
          !!renderExpandedRow,
          showEmptyTree,
        ),
        rowKey,
        rowSelection,
        expandable,
        draggable,
        columnResizable: columnResizable ?? config.table?.columnResizable,
        pagination: showPagination,
      },
      tableColumns,
      hasDetails ? hasDetail : undefined,
    ),
  );
  optionsResolver.connect(table);
  useEffect(() => {
    optionsResolver.syncOperationPinning();
    lazyRows.syncExpanded(table, isLeaf);
  });
  const pendingScroll = useRef<(TableScrollTarget & { key: string }) | null>(null);
  const correctedHeights = useRef<ReadonlyMap<string, number> | null>(null);
  useImperativeHandle(ref, () => ({
    ...table,
    downloadCsv: (filename) => downloadTableCsv(table, filename),
    scrollIntoView(target) {
      pendingScroll.current = null;
      correctedHeights.current = null;
      if (
        viewport.current &&
        scrollToTableRow(
          viewport.current,
          table,
          sections.center,
          target,
          rowWindow?.offsetAt,
          stickyOffset ?? 0,
          offsets
            ? (key, align) => {
                pendingScroll.current = { key, align };
              }
            : undefined,
        )
      )
        measureViewport();
    },
  }));
  const [viewportSize, setViewportSize] = useState(initialTableViewport);
  const layout = getTableLayout(table, scroll?.x, viewportSize.width, scroll?.minWidth);
  const { tracks, positions, gap } = layout;
  const leafColumns = tracks.map(({ column }) => column);
  const sections = getTableRowSections(table);
  const rowCount = sections.top.length + sections.center.length + sections.bottom.length;
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (viewport.current && scrollbar)
      return connectTableScrollbar(viewport.current, scrollbar, scrollbarPrefix);
  }, [scrollbar, scrollbarPrefix]);
  const [dragState, setDragState] = useState<TableDragState | null>(null);
  const [dragMessage, setDragMessage] = useState('');
  const dragDriver = useRef<ReturnType<typeof connectTableDragSort<T>>>(null);
  // The table adapter returns a new snapshot on each render, including during a drag.
  const liveDrag = useRef({ onRowOrderChange, t, table });
  liveDrag.current = { onRowOrderChange, t, table };
  const dragEnabled = !!draggable;
  const canReorder = dragEnabled && canReorderTableRows(table);
  const [columnDragState, setColumnDragState] = useState<TableDragState | null>(null);
  const columnDragDriver = useRef<ReturnType<typeof connectTableColumnDrag<T>>>(null);
  useEffect(() => {
    if (!viewport.current || !showHeader || !columnDraggable) return;
    const head = viewport.current.querySelector<HTMLTableSectionElement>(':scope > table > thead');
    if (!head) return;
    const driver = connectTableColumnDrag(
      viewport.current,
      head,
      prefix,
      () => liveDrag.current.table,
      setColumnDragState,
      (label, position) => setDragMessage(liveDrag.current.t('table.columnMoved', label, position)),
    );
    columnDragDriver.current = driver;
    return () => {
      driver.destroy();
      columnDragDriver.current = null;
    };
  }, [columnDraggable, prefix, showHeader, Head]);
  useEffect(() => {
    if (!viewport.current || !dragEnabled) return;
    const driver = connectTableDragSort(
      viewport.current,
      prefix,
      () => liveDrag.current.table,
      setDragState,
      (change, id) => {
        liveDrag.current.onRowOrderChange?.(change);
        setDragMessage(liveDrag.current.t('table.rowMoved', id, change.newIndex + 1));
      },
    );
    dragDriver.current = driver;
    return () => {
      driver.destroy();
      dragDriver.current = null;
    };
  }, [dragEnabled, prefix]);
  const maxHeight = scroll?.maxHeight ?? scroll?.y ?? virtualListProps?.height;
  const virtual = virtualListProps !== undefined && maxHeight !== undefined;
  const sticky = stickyHeader ?? maxHeight !== undefined;
  const stickyTop = typeof sticky === 'number' ? sticky : sticky ? 0 : undefined;
  const hasStickyHeader = showHeader && stickyTop !== undefined;
  const headerInset = hasStickyHeader ? Math.max(0, stickyTop) : 0;
  const stickyOffset = hasStickyHeader ? viewportSize.header + stickyTop! : undefined;
  const measureViewport = useCallback(() => {
    const element = viewport.current;
    if (element) setViewportSize((current) => measureTableViewport(element, current, virtual));
  }, [virtual]);
  // The first keyboard or pointer action must see measured tracks and virtual rows.
  useLayoutEffect(() => {
    if (viewport.current) return observeTableViewport(viewport.current, measureViewport);
  }, [measureViewport, showHeader]);
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(() => new Map());
  const measured =
    virtualListProps?.estimatedSize !== undefined || virtualListProps?.minItemSize !== undefined;
  useEffect(() => {
    if (viewport.current && measured) return observeTableRowHeights(viewport.current, setHeights);
  }, [measured, data]);
  const offsets = useMemo(
    () =>
      measured && virtualListProps
        ? getTableMeasuredOffsets(sections.center, virtualListProps, heights)
        : undefined,
    [sections.center, virtualListProps, measured, heights],
  );
  const rowWindow = getTableRowWindow(
    table,
    sections.center,
    virtual ? virtualListProps : undefined,
    { ...viewportSize, header: viewportSize.header + headerInset },
    hasDetails,
    hasStickyHeader,
    offsets,
  );
  useEffect(() => {
    const target = pendingScroll.current;
    if (!viewport.current || !target || !heights.has(target.key)) return;
    const windowMeasured = () => rowWindow?.rows.every((row) => heights.has(row.id));
    if (correctedHeights.current === heights) {
      if (windowMeasured()) pendingScroll.current = null;
      return;
    }
    const previousTop = viewport.current.scrollTop;
    if (
      scrollToTableRow(
        viewport.current,
        table,
        sections.center,
        target,
        undefined,
        stickyOffset ?? 0,
      )
    ) {
      correctedHeights.current = heights;
      if (viewport.current.scrollTop !== previousTop) measureViewport();
      else if (windowMeasured()) pendingScroll.current = null;
    }
  });
  const detailIndices =
    rowWindow && hasDetails ? getTableDetailRowIndices(sections, hasDetail) : undefined;
  const indexedRowCount = detailIndices?.count ?? rowCount;
  const bodySections = getTableBodySections(sections, rowWindow);
  function focusVirtualRow(row: Row<TableFeatures, T>, cellId: string) {
    const element = viewport.current;
    if (!element || !rowWindow) return;
    const index = sections.center.indexOf(row);
    if (index < 0) return;
    element.scrollTop = rowWindow.offsetAt(index) + (hasStickyHeader ? 0 : viewportSize.header);
    flushSync(measureViewport);
    findTableCell(element.querySelector(':scope > table'), cellId)?.focus();
  }
  const headerGroups = table.getHeaderGroups();
  const footerGroups = getTableFooterGroups(table);
  const headerCount = showHeader ? headerGroups.length : 0;
  const summaries = getTableSummaryRows(
    table,
    { summary, summaryText, ...(summarySpanMethod && { summarySpanMethod }) },
    gap?.index,
  );
  const indexRows = !!rowWindow && rowCount > 0;
  const columnCount = Math.max(1, leafColumns.length + Number(!!gap));
  const page = table.atoms.pagination.get();
  const tabStop = table.options.enableCellSelection
    ? getTableTabStop(
        table,
        bodySections.flatMap(({ rows }) => rows),
      )
    : undefined;
  const classes = getTableClasses(prefix, {
    bordered: bordered ?? config.table?.bordered,
    hoverable: hoverable ?? config.table?.hoverable,
    stripe: stripe ?? config.table?.stripe,
    size: size ?? config.size,
    stickyHeader: hasStickyHeader,
  });

  const lastPage = useRef(page);
  useEffect(() => {
    const previous = lastPage.current;
    lastPage.current = page;
    if (
      selection?.onlyCurrent &&
      (previous.pageIndex !== page.pageIndex || previous.pageSize !== page.pageSize)
    ) {
      table.setRowSelection({});
    }
  }, [page, selection?.onlyCurrent, table]);
  const pageOnTop = pagePosition.startsWith('t');
  const paginationView = showPagination && table.getRowCount() > 0 && (
    <div className={getTablePaginationClasses(prefix, pagePosition)}>
      {renderPaginationLeft?.()}
      <Pagination
        showTotal
        showPageSize
        {...(typeof pagination === 'object' ? pagination : undefined)}
        total={table.getRowCount()}
        current={page.pageIndex + 1}
        pageSize={page.pageSize}
        onChange={(current) => table.setPageIndex(current - 1)}
        onPageSizeChange={table.setPageSize}
      />
      {renderPaginationRight?.()}
    </div>
  );
  return (
    <div
      {...attrs}
      className={[classes, className, dragState && `${prefix}-dragging`].filter(Boolean).join(' ')}
      aria-busy={!!loading}
    >
      {(dragEnabled || columnDraggable) && (
        <span role="status" className={`${prefix}-grid-sr-only`}>
          {dragMessage}
        </span>
      )}
      {renderToolbar && <div className={`${prefix}-grid-toolbar`}>{renderToolbar(table)}</div>}
      {pageOnTop && paginationView}
      <Spin
        {...config.tableSpinProps}
        {...(typeof loading === 'object' ? loading : undefined)}
        {...spinProps}
        loading={!!loading}
        className={[
          `${prefix}-grid-content`,
          spinProps?.className ??
            (typeof loading === 'object' ? loading.className : undefined) ??
            config.tableSpinProps?.className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <div
          className={[`${prefix}-container`, scrollbar && scrollbarPrefix]
            .filter(Boolean)
            .join(' ')}
        >
          <div
            ref={viewport}
            className={`${prefix}-grid-viewport`}
            role="region"
            aria-label={
              ariaLabel ??
              (typeof scrollbar === 'object' ? scrollbar.scrollRegionLabel : undefined) ??
              t('table.scrollRegion')
            }
            tabIndex={0}
            style={{
              maxHeight,
              scrollPaddingBlockStart: stickyOffset,
            }}
            data-scroll-left={viewportSize.left}
            data-scroll-right={viewportSize.right}
            data-direction={viewportSize.rtl ? 'rtl' : 'ltr'}
            onScroll={measureViewport}
          >
            <div aria-hidden="true" style={{ overflow: 'hidden' }}>
              <div style={layout.probeStyle} />
            </div>
            <table
              className={`${prefix}-grid-element`}
              aria-label={ariaLabel}
              role={table.options.enableCellSelection ? 'grid' : undefined}
              aria-multiselectable={table.options.enableCellSelection ? true : undefined}
              style={
                {
                  ...layout.style,
                  '--sd-table-grid-header-inset': headerInset ? `${headerInset}px` : undefined,
                  '--sd-table-grid-sticky-offset':
                    stickyOffset === undefined ? undefined : `${stickyOffset}px`,
                  '--sd-table-grid-item-size':
                    rowWindow?.itemSize !== undefined ? `${rowWindow.itemSize}px` : undefined,
                  '--sd-table-grid-min-item-size':
                    typeof virtualListProps?.minItemSize === 'number'
                      ? `${virtualListProps.minItemSize}px`
                      : virtualListProps?.minItemSize,
                } as CSSProperties
              }
              aria-rowcount={
                indexRows
                  ? headerCount +
                    indexedRowCount +
                    footerGroups.length +
                    summaries.length +
                    Number(!!renderAppend)
                  : undefined
              }
            >
              <colgroup>
                {tracks.map(({ column, width }, index) => (
                  <Fragment key={column.id}>
                    {gap?.index === index && <col style={{ width: gap.width }} />}
                    <col style={{ width }} />
                  </Fragment>
                ))}
              </colgroup>
              {showHeader && (
                <Head style={{ top: stickyTop }}>
                  {headerGroups.map((group, index) => (
                    <TableRow
                      key={group.id}
                      className={`${prefix}-tr`}
                      aria-rowindex={indexRows ? index + 1 : undefined}
                    >
                      {getTableHeaderCells(
                        group.headers.filter((header) => header.rowSpan > 0),
                        gap?.index,
                      ).map((cell) => {
                        if (!cell) return <DataCell key={null} aria-hidden="true" />;
                        const { header, colSpan } = cell;
                        const { column } = header;
                        const headerProps = getHeaderProps?.(column);
                        const position = getTableHeaderPosition(prefix, header, positions);
                        const sorted = column.getIsSorted();
                        const canSort = column.getCanSort();
                        const canDrag = columnDraggable && canDragTableColumn(column);
                        const HeaderCell = canSort ? 'button' : 'div';
                        const HeaderTitle = column.columnDef.meta?.headerWrap
                          ? 'span'
                          : PerformantEllipsis;
                        const title = (
                          <HeaderTitle
                            className={`${prefix}-th-title${column.columnDef.meta?.headerWrap ? ` ${prefix}-th-title-wrap` : ''}`}
                          >
                            <FlexRender header={header} />
                          </HeaderTitle>
                        );
                        return (
                          <HeadingCell
                            {...headerProps}
                            key={`header:${header.id}`}
                            colSpan={colSpan}
                            rowSpan={header.rowSpan}
                            scope={column.columns.length ? 'colgroup' : 'col'}
                            data-table-drag-column={canDrag ? column.id : undefined}
                            data-column-drag-source={
                              columnDragState?.source === column.id || undefined
                            }
                            data-column-drop={
                              columnDragState?.target === column.id
                                ? columnDragState.after
                                  ? 'after'
                                  : 'before'
                                : undefined
                            }
                            className={[
                              `${prefix}-th`,
                              headerProps?.className,
                              filterIconAlignLeft &&
                                column.getCanFilter() &&
                                `${prefix}-grid-filter-start`,
                              position.className,
                              canSort && `${prefix}-grid-sortable`,
                              sorted && `${prefix}-col-sorted`,
                              (column.id === selectionColumnId || column.id === dragColumnId) &&
                                `${prefix}-operation`,
                              column.getCanResize() && `${prefix}-grid-resizable`,
                              column.getIsResizing() && `${prefix}-th-resizing`,
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            style={{
                              ...headerProps?.style,
                              ...position.style,
                            }}
                            {...getTableHeaderSortAttrs(column)}
                          >
                            {canDrag && (
                              <button
                                type="button"
                                className={`${prefix}-grid-column-drag-handle`}
                                aria-label={t('table.columnDragHandle', getTableHeaderText(column))}
                                aria-keyshortcuts="Alt+ArrowLeft Alt+ArrowRight"
                                onKeyDown={(event) =>
                                  columnDragDriver.current?.keydown(event.nativeEvent, column.id)
                                }
                              >
                                <IconDragDotVertical aria-hidden="true" />
                              </button>
                            )}
                            <HeaderCell
                              type={canSort ? 'button' : undefined}
                              onClick={column.getToggleSortingHandler()}
                              className={[
                                `${prefix}-cell`,
                                canSort && `${prefix}-cell-with-sorter ${prefix}-grid-sort-button`,
                                `${prefix}-cell-align-${position.style.textAlign ?? 'left'}`,
                                column.getCanFilter() &&
                                  (filterIconAlignLeft
                                    ? `${prefix}-grid-filter-left`
                                    : `${prefix}-cell-with-end-filter`),
                              ]
                                .filter(Boolean)
                                .join(' ')}
                            >
                              {column.id === selectionColumnId ? (
                                <>
                                  {!radioSelection && (selection?.showCheckedAll ?? !selection) && (
                                    <Checkbox
                                      inputAttrs={{ 'aria-label': 'Select page rows' }}
                                      uninjectGroupContext
                                      {...getTablePageCheckboxState(table)}
                                      onChange={(value) =>
                                        table.toggleAllPageRowsSelected(value === true)
                                      }
                                    />
                                  )}
                                  <FlexRender header={header} />
                                </>
                              ) : canSort ? (
                                <>
                                  {title}
                                  <span
                                    className={`${prefix}-sorter ${prefix}-sorter-icon`}
                                    aria-hidden="true"
                                  >
                                    <IconCaretUp
                                      className={
                                        sorted === 'asc' ? `${prefix}-grid-sort-active` : undefined
                                      }
                                    />
                                    <IconCaretDown
                                      className={
                                        sorted === 'desc' ? `${prefix}-grid-sort-active` : undefined
                                      }
                                    />
                                  </span>
                                </>
                              ) : (
                                title
                              )}
                            </HeaderCell>
                            {column.getCanFilter() && (
                              <TableColumnFilter
                                column={column}
                                prefix={prefix}
                                renderFilter={renderFilter}
                                renderFilterIcon={renderFilterIcon}
                              />
                            )}
                            {column.getCanResize() && (
                              <button
                                type="button"
                                className={`${prefix}-column-handle`}
                                aria-label="Resize column"
                                onPointerDown={(event) =>
                                  columnResize.start(
                                    event.nativeEvent,
                                    event.currentTarget,
                                    header,
                                    layout,
                                    options?.columnResizeDirection,
                                  )
                                }
                                onDoubleClick={() => resetTableHeaderSize(header)}
                                onKeyDown={(event) =>
                                  resizeTableHeaderByKey(
                                    event,
                                    header,
                                    layout,
                                    options?.columnResizeDirection,
                                  )
                                }
                              />
                            )}
                          </HeadingCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </Head>
              )}
              {bodySections.map((section) => (
                <Body
                  key={section.kind}
                  data-table-section={section.kind}
                  className={[
                    rowWindow?.itemSize !== undefined && `${prefix}-grid-window`,
                    measured && `${prefix}-grid-measured`,
                    section.kind !== 'center' && `${prefix}-grid-pinned-${section.kind}`,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {section.before.map((height, index) => (
                    <TableRow key={index} aria-hidden="true">
                      <DataCell colSpan={columnCount} style={{ height }} />
                    </TableRow>
                  ))}
                  {!rowCount ? (
                    <TableRow className={`${prefix}-tr ${prefix}-tr-empty`}>
                      <DataCell className={`${prefix}-td`} colSpan={columnCount}>
                        {renderEmpty ? renderEmpty() : <Empty />}
                      </DataCell>
                    </TableRow>
                  ) : (
                    section.rows.map((row, index) => {
                      const rowIndex = section.first + index;
                      const rowProps = getRowProps?.(row.original, rowIndex);
                      return (
                        <Fragment key={row.id}>
                          <TableRow
                            {...rowProps}
                            className={[
                              `${prefix}-tr`,
                              rowProps?.className,
                              row.getIsSelected() && `${prefix}-tr-checked`,
                              dragState?.source === row.id && `${prefix}-tr-drag`,
                              dragState?.target === row.id && `${prefix}-tr-drop-target`,
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            data-table-row={row.id}
                            data-table-drag-row={
                              canReorder && !row.getIsPinned() ? row.id : undefined
                            }
                            data-drag-sort-key={dragEnabled ? JSON.stringify([row.id]) : undefined}
                            data-table-drop-after={
                              dragState?.target === row.id && dragState.after ? true : undefined
                            }
                            aria-rowindex={
                              rowWindow &&
                              headerCount +
                                (detailIndices?.indices.get(row.id) ?? section.first + index) +
                                1
                            }
                          >
                            {getTableBodyCells(row, !!gap).map((cell) => {
                              if (!cell) return <DataCell key={null} aria-hidden="true" />;
                              const { column } = cell;
                              const meta = column.columnDef.meta;
                              const cellProps = getCellProps?.(row.original, column, rowIndex);
                              const CellContent =
                                meta?.ellipsis || meta?.tooltip ? PerformantEllipsis : 'span';
                              const label = `Select row ${row.id}`;
                              const operation =
                                column.id === selectionColumnId ||
                                column.id === expansionColumnId ||
                                column.id === dragColumnId;
                              const selectable = cell.getCanSelect();
                              return (
                                <DataCell
                                  {...cellProps}
                                  key={`cell:${cell.id}`}
                                  colSpan={cell.getColSpan()}
                                  rowSpan={cell.getRowSpan()}
                                  className={[
                                    `${prefix}-td`,
                                    cellProps?.className,
                                    operation && `${prefix}-operation`,
                                    column.id === dragColumnId && `${prefix}-grid-drag-cell`,
                                    cell.getIsGrouped() && `${prefix}-grid-grouped`,
                                    getTablePinClass(prefix, column),
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                                  style={{
                                    ...cellProps?.style,
                                    ...getTableColumnStyle(column, positions),
                                  }}
                                  tabIndex={
                                    selectable
                                      ? tabStop === cell.id
                                        ? 0
                                        : -1
                                      : cellProps?.tabIndex
                                  }
                                  data-sd-cell={selectable ? cell.id : undefined}
                                  aria-selected={selectable ? cell.getIsSelected() : undefined}
                                  onMouseDown={
                                    selectable
                                      ? (event: ReactMouseEvent<HTMLTableCellElement>) => {
                                          cellProps?.onMouseDown?.(event);
                                          if (event.defaultPrevented) return;
                                          startTableCellSelection(
                                            cell,
                                            event.nativeEvent,
                                            event.currentTarget,
                                          );
                                        }
                                      : cellProps?.onMouseDown
                                  }
                                  onMouseEnter={
                                    selectable
                                      ? (event: ReactMouseEvent<HTMLTableCellElement>) => {
                                          cellProps?.onMouseEnter?.(event);
                                          if (!event.defaultPrevented)
                                            cell.getSelectionExtendHandler()?.(event);
                                        }
                                      : cellProps?.onMouseEnter
                                  }
                                  onKeyDown={
                                    selectable
                                      ? (event: ReactKeyboardEvent<HTMLTableCellElement>) => {
                                          cellProps?.onKeyDown?.(event);
                                          if (event.defaultPrevented) return;
                                          handleTableCellKeydown(
                                            cell,
                                            event.nativeEvent,
                                            event.currentTarget,
                                            focusVirtualRow,
                                          );
                                        }
                                      : cellProps?.onKeyDown
                                  }
                                >
                                  <div
                                    className={`${prefix}-cell ${prefix}-cell-align-${meta?.align ?? 'left'}`}
                                  >
                                    {column.id === dragColumnId ? (
                                      <button
                                        type="button"
                                        className={`${prefix}-drag-handle`}
                                        aria-label={t('table.dragHandle', row.id)}
                                        aria-keyshortcuts="Alt+ArrowUp Alt+ArrowDown"
                                        disabled={!canReorder || !!row.getIsPinned()}
                                        onKeyDown={(event) =>
                                          dragDriver.current?.keydown(event.nativeEvent, row.id)
                                        }
                                      >
                                        {renderDragHandleIcon ? (
                                          renderDragHandleIcon()
                                        ) : (
                                          <IconDragDotVertical aria-hidden="true" />
                                        )}
                                      </button>
                                    ) : column.id === selectionColumnId ? (
                                      radioSelection ? (
                                        <Radio
                                          inputAttrs={{ 'aria-label': label }}
                                          uninjectGroupContext
                                          modelValue={row.getIsSelected() ? row.id : ''}
                                          value={row.id}
                                          disabled={!row.getCanSelect()}
                                          onChange={() => row.toggleSelected(true)}
                                        />
                                      ) : (
                                        <Checkbox
                                          inputAttrs={{ 'aria-label': label }}
                                          uninjectGroupContext
                                          {...getTableCheckboxState(row)}
                                          disabled={!row.getCanSelect()}
                                          onChange={(value) =>
                                            toggleTableCheckbox(row, value === true)
                                          }
                                        />
                                      )
                                    ) : column.id === expansionColumnId ? (
                                      <div style={{ marginInlineStart: row.depth * indentSize }}>
                                        {row.getCanExpand() && (
                                          <button
                                            className={`${prefix}-expand-btn`}
                                            type="button"
                                            aria-label={
                                              row.getIsExpanded() ? 'Collapse row' : 'Expand row'
                                            }
                                            aria-expanded={row.getIsExpanded()}
                                            aria-busy={lazyRows.isPending(row) || undefined}
                                            aria-disabled={lazyRows.isPending(row) || undefined}
                                            onClick={() => lazyRows.toggle(row, loadMore, isLeaf)}
                                          >
                                            {renderExpandIcon ? (
                                              renderExpandIcon(row.original, row.getIsExpanded())
                                            ) : row.getIsExpanded() ? (
                                              <IconMinus />
                                            ) : (
                                              <IconPlus />
                                            )}
                                          </button>
                                        )}
                                      </div>
                                    ) : (
                                      <CellContent
                                        {...(meta?.tooltip !== undefined
                                          ? { tooltip: meta.tooltip }
                                          : undefined)}
                                        className={`${prefix}-td-content`}
                                      >
                                        {!cell.getIsPlaceholder() &&
                                          (cell.getIsGrouped() ? (
                                            <button
                                              type="button"
                                              className={`${prefix}-grid-group-toggle`}
                                              aria-expanded={row.getIsExpanded()}
                                              onClick={() => row.toggleExpanded()}
                                            >
                                              <IconRight aria-hidden="true" />
                                              <span>
                                                <FlexRender cell={cell} /> ({row.subRows.length})
                                              </span>
                                            </button>
                                          ) : (
                                            <FlexRender cell={cell} />
                                          ))}
                                      </CellContent>
                                    )}
                                  </div>
                                </DataCell>
                              );
                            })}
                          </TableRow>
                          {hasDetail(row) && (
                            <TableRow
                              data-table-detail
                              aria-rowindex={
                                detailIndices &&
                                headerCount + detailIndices.indices.get(row.id)! + 2
                              }
                              className={`${prefix}-tr ${prefix}-tr-expand`}
                              data-drag-sort-key={
                                dragEnabled ? JSON.stringify([row.id, 'detail']) : undefined
                              }
                            >
                              <DataCell className={`${prefix}-td`} colSpan={columnCount}>
                                <div className={`${prefix}-cell`}>
                                  {renderExpandedRow ? (
                                    renderExpandedRow(row.original)
                                  ) : renderEmpty ? (
                                    renderEmpty()
                                  ) : (
                                    <Empty />
                                  )}
                                </div>
                              </DataCell>
                            </TableRow>
                          )}
                        </Fragment>
                      );
                    })
                  )}
                  {!!section.after && (
                    <TableRow aria-hidden="true">
                      <DataCell colSpan={columnCount} style={{ height: section.after }} />
                    </TableRow>
                  )}
                </Body>
              ))}
              {renderAppend && (
                <Body>
                  <TableRow
                    className={`${prefix}-tr`}
                    aria-rowindex={indexRows ? headerCount + indexedRowCount + 1 : undefined}
                  >
                    <DataCell colSpan={columnCount} className={`${prefix}-td`}>
                      {renderAppend()}
                    </DataCell>
                  </TableRow>
                </Body>
              )}
              {(footerGroups.length > 0 || summaries.length > 0) && (
                <tfoot className={`${prefix}-grid-summary`}>
                  {footerGroups.map((group, index) => (
                    <TableRow
                      key={group.id}
                      className={`${prefix}-tr ${prefix}-tr-summary`}
                      aria-rowindex={
                        indexRows
                          ? headerCount + indexedRowCount + Number(!!renderAppend) + index + 1
                          : undefined
                      }
                    >
                      {getTableHeaderCells(group.headers, gap?.index).map((cell) => {
                        if (!cell) return <DataCell key={null} aria-hidden="true" />;
                        const { header: footer, colSpan } = cell;
                        const position = getTableHeaderPosition(prefix, footer, positions);
                        const footerProps = getFooterProps?.(footer.column);
                        return (
                          <DataCell
                            {...footerProps}
                            key={`footer:${footer.id}`}
                            colSpan={colSpan}
                            className={[`${prefix}-td`, footerProps?.className, position.className]
                              .filter(Boolean)
                              .join(' ')}
                            style={{
                              ...footerProps?.style,
                              ...position.style,
                            }}
                          >
                            <div className={`${prefix}-cell`}>
                              {!footer.isPlaceholder && <FlexRender footer={footer} />}
                            </div>
                          </DataCell>
                        );
                      })}
                    </TableRow>
                  ))}
                  {summaries.map(({ record, cells }, index) => (
                    <TableRow
                      key={index}
                      className={`${prefix}-tr ${prefix}-tr-summary`}
                      aria-rowindex={
                        indexRows
                          ? headerCount +
                            indexedRowCount +
                            Number(!!renderAppend) +
                            footerGroups.length +
                            index +
                            1
                          : undefined
                      }
                    >
                      {cells.map((cell) => {
                        if (!cell) return <DataCell key="gap" aria-hidden="true" />;
                        const { column } = cell;
                        const footerProps = getFooterProps?.(column);
                        return (
                          <DataCell
                            {...footerProps}
                            key={column.id}
                            rowSpan={cell.rowSpan}
                            colSpan={cell.colSpan}
                            className={[
                              `${prefix}-td`,
                              footerProps?.className,
                              getTablePinClass(
                                prefix,
                                column,
                                column.getIsPinned() === 'start' ? cell.lastColumn : column,
                              ),
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            style={{
                              ...footerProps?.style,
                              ...getTableColumnStyle(column, positions, cell.lastColumn),
                            }}
                          >
                            <div className={`${prefix}-cell`}>
                              {renderSummaryCell
                                ? renderSummaryCell(record, column, index)
                                : cell.value}
                            </div>
                          </DataCell>
                        );
                      })}
                    </TableRow>
                  ))}
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </Spin>
      {renderFooter && <div className={`${prefix}-footer`}>{renderFooter()}</div>}
      {!pageOnTop && paginationView}
    </div>
  );
}
