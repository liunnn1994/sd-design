import type { TableV2DragState } from '@sdata/web-core/table-v2/drag';
import type { TableV2Features } from '@sdata/web-core/table-v2/foundation';
import type {
  TableV2ColumnInstance,
  TableV2Instance,
  TableV2Props as SharedProps,
  TableV2RowOrderChange,
  TableV2ScrollTarget,
  TableV2SummaryRow,
} from '@sdata/web-core/table-v2/types';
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
  getTableV2BodySections,
  getTableV2RowSections,
  getTableV2DetailRowIndices,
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
import { FlexRender, useTable } from '@tanstack/react-table';
import {
  Fragment,
  useCallback,
  useEffect,
  useImperativeHandle,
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
import { TableV2ColumnFilter } from './column-filter.js';

export { createTableV2ColumnHelper } from '@sdata/web-core/table-v2/foundation';
export type {
  TableV2Column,
  TableV2ColumnInstance,
  TableV2ColumnMeta,
  TableV2Draggable,
  TableV2Instance,
  TableV2Options,
  TableV2RowOrderChange,
  TableV2OperationColumn,
  TableV2PagePosition,
  TableV2RowSelection,
  TableV2ScrollTarget,
  TableV2SummaryRow,
} from '@sdata/web-core/table-v2/types';

export interface TableV2Props<T extends RowData>
  extends
    Omit<SharedProps<T>, 'loading' | 'pagination'>,
    Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'draggable'> {
  ref?: Ref<TableV2Instance<T> & { scrollIntoView: (target: TableV2ScrollTarget) => void }>;
  loading?: boolean | SpinProps;
  spinProps?: SpinProps;
  pagination?:
    | boolean
    | Omit<PaginationProps, 'total' | 'current' | 'pageSize' | 'onChange' | 'onPageSizeChange'>;
  components?: Partial<Record<'thead' | 'tbody' | 'tr' | 'td' | 'th', ElementType>>;
  getRowProps?: (row: T, index: number) => HTMLAttributes<HTMLTableRowElement>;
  getCellProps?: (
    row: T,
    column: TableV2ColumnInstance<T>,
    index: number,
  ) => TdHTMLAttributes<HTMLTableCellElement>;
  getHeaderProps?: (column: TableV2ColumnInstance<T>) => ThHTMLAttributes<HTMLTableCellElement>;
  getFooterProps?: (column: TableV2ColumnInstance<T>) => TdHTMLAttributes<HTMLTableCellElement>;
  renderAppend?: () => ReactNode;
  renderFooter?: () => ReactNode;
  renderPaginationLeft?: () => ReactNode;
  renderPaginationRight?: () => ReactNode;
  renderDragHandleIcon?: () => ReactNode;
  renderSummaryCell?: (
    record: TableV2SummaryRow,
    column: TableV2ColumnInstance<T>,
    rowIndex: number,
  ) => ReactNode;
  renderExpandIcon?: (row: T, expanded: boolean) => ReactNode;
  renderToolbar?: (table: TableV2Instance<T>) => ReactNode;
  renderExpandedRow?: (row: T) => ReactNode;
  renderEmpty?: () => ReactNode;
  renderFilterIcon?: (column: TableV2ColumnInstance<T>) => ReactNode;
  renderFilter?: (column: TableV2ColumnInstance<T>) => ReactNode;
  onRowOrderChange?: (change: TableV2RowOrderChange<T>) => void;
}

export function TableV2<T extends RowData>({
  data,
  columns,
  options,
  rowKey,
  rowSelection,
  expandable,
  loadMore,
  isLeaf,
  hideExpandButtonOnEmpty,
  showEmptyTree,
  draggable,
  columnDraggable,
  columnResizable,
  pagination,
  bordered,
  hoverable,
  stripe,
  size,
  stickyHeader,
  scroll,
  virtualListProps,
  loading,
  spinProps,
  showHeader = true,
  pagePosition = 'br',
  indentSize = 16,
  filterIconAlignLeft,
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
  summaryText,
  summarySpanMethod,
  ariaLabel,
  scrollbar,
  renderToolbar,
  renderExpandedRow,
  renderEmpty,
  renderFilter,
  renderFilterIcon,
  onRowOrderChange,
  ref,
  className,
  ...attrs
}: TableV2Props<T>) {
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
  const { t } = useI18n();
  const selection = typeof rowSelection === 'object' ? rowSelection : undefined;
  const radioSelection = rowSelection === 'radio' || selection?.type === 'radio';
  const showPagination = pagination !== false;
  const [loadedVersion, setLoadedVersion] = useState(0);
  const [, setPendingVersion] = useState(0);
  const [lazyRows] = useState(() =>
    createTableV2LazyRows<T>((changedData) => {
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
    (row: Row<TableV2Features, T>) =>
      row.getIsExpanded() &&
      !row.getIsGrouped() &&
      (!!renderExpandedRow || (!!showEmptyTree && lazyRows.isEmpty(row))),
    [renderExpandedRow, showEmptyTree, lazyRows],
  );
  const showExpansion = expandable ?? (!!renderExpandedRow || !!loadMore || !!showEmptyTree);
  const tableColumns = useMemo(
    () =>
      getTableV2Columns(
        { columns, rowSelection, expandable: showExpansion, draggable },
        hasDetails ? hasDetail : undefined,
      ),
    [columns, rowSelection, showExpansion, draggable, hasDetails, hasDetail],
  );
  const [optionsResolver] = useState(createTableV2OptionsResolver<T>);
  const [columnResize] = useState(createTableV2ColumnResize<T>);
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
  const pendingScroll = useRef<(TableV2ScrollTarget & { key: string }) | null>(null);
  const correctedHeights = useRef<ReadonlyMap<string, number> | null>(null);
  useImperativeHandle(ref, () => ({
    ...table,
    scrollIntoView(target) {
      pendingScroll.current = null;
      correctedHeights.current = null;
      if (
        viewport.current &&
        scrollToTableV2Row(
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
  const [viewportSize, setViewportSize] = useState(initialTableV2Viewport);
  const layout = getTableV2Layout(table, scroll?.x, viewportSize.width, scroll?.minWidth);
  const { tracks, positions, gap } = layout;
  const leafColumns = tracks.map(({ column }) => column);
  const sections = getTableV2RowSections(table);
  const rowCount = sections.top.length + sections.center.length + sections.bottom.length;
  const viewport = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (viewport.current && scrollbar)
      return connectTableV2Scrollbar(viewport.current, scrollbar, scrollbarPrefix);
  }, [scrollbar, scrollbarPrefix]);
  const [dragState, setDragState] = useState<TableV2DragState | null>(null);
  const [dragMessage, setDragMessage] = useState('');
  const dragDriver = useRef<ReturnType<typeof connectTableV2DragSort<T>>>(null);
  // The table adapter returns a new snapshot on each render, including during a drag.
  const liveDrag = useRef({ onRowOrderChange, t, table });
  liveDrag.current = { onRowOrderChange, t, table };
  const dragEnabled = !!draggable;
  const canReorder = dragEnabled && canReorderTableV2Rows(table);
  const [columnDragState, setColumnDragState] = useState<TableV2DragState | null>(null);
  const columnDragDriver = useRef<ReturnType<typeof connectTableV2ColumnDrag<T>>>(null);
  useEffect(() => {
    if (!viewport.current || !showHeader || !columnDraggable) return;
    const head = viewport.current.querySelector<HTMLTableSectionElement>(':scope > table > thead');
    if (!head) return;
    const driver = connectTableV2ColumnDrag(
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
    const driver = connectTableV2DragSort(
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
    if (element) setViewportSize((current) => measureTableV2Viewport(element, current, virtual));
  }, [virtual]);
  useEffect(() => {
    if (viewport.current) return observeTableV2Viewport(viewport.current, measureViewport);
  }, [measureViewport, showHeader]);
  const [heights, setHeights] = useState<ReadonlyMap<string, number>>(() => new Map());
  const measured =
    virtualListProps?.estimatedSize !== undefined || virtualListProps?.minItemSize !== undefined;
  useEffect(() => {
    if (viewport.current && measured) return observeTableV2RowHeights(viewport.current, setHeights);
  }, [measured, data]);
  const offsets = useMemo(
    () =>
      measured && virtualListProps
        ? getTableV2MeasuredOffsets(sections.center, virtualListProps, heights)
        : undefined,
    [sections.center, virtualListProps, measured, heights],
  );
  const rowWindow = getTableV2RowWindow(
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
      scrollToTableV2Row(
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
    rowWindow && hasDetails ? getTableV2DetailRowIndices(sections, hasDetail) : undefined;
  const indexedRowCount = detailIndices?.count ?? rowCount;
  const bodySections = getTableV2BodySections(sections, rowWindow);
  function focusVirtualRow(row: Row<TableV2Features, T>, cellId: string) {
    const element = viewport.current;
    if (!element || !rowWindow) return;
    const index = sections.center.indexOf(row);
    if (index < 0) return;
    element.scrollTop = rowWindow.offsetAt(index) + (hasStickyHeader ? 0 : viewportSize.header);
    flushSync(measureViewport);
    findTableV2Cell(element.querySelector(':scope > table'), cellId)?.focus();
  }
  const headerGroups = table.getHeaderGroups();
  const footerGroups = getTableV2FooterGroups(table);
  const headerCount = showHeader ? headerGroups.length : 0;
  const summaries = getTableV2SummaryRows(
    table,
    { summary, summaryText, ...(summarySpanMethod && { summarySpanMethod }) },
    gap?.index,
  );
  const indexRows = !!rowWindow && rowCount > 0;
  const columnCount = Math.max(1, leafColumns.length + Number(!!gap));
  const page = table.atoms.pagination.get();
  const tabStop = table.options.enableCellSelection
    ? getTableV2TabStop(
        table,
        bodySections.flatMap(({ rows }) => rows),
      )
    : undefined;
  const classes = getTableV2Classes(prefix, {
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
    <div className={getTableV2PaginationClasses(prefix, pagePosition)}>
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
        <span role="status" className={`${prefix}-v2-sr-only`}>
          {dragMessage}
        </span>
      )}
      {renderToolbar && <div className={`${prefix}-v2-toolbar`}>{renderToolbar(table)}</div>}
      {pageOnTop && paginationView}
      <Spin
        {...config.tableSpinProps}
        {...(typeof loading === 'object' ? loading : undefined)}
        {...spinProps}
        loading={!!loading}
      >
        <div
          className={[`${prefix}-container`, scrollbar && scrollbarPrefix]
            .filter(Boolean)
            .join(' ')}
        >
          <div
            ref={viewport}
            className={`${prefix}-v2-viewport`}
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
              className={`${prefix}-v2-element`}
              aria-label={ariaLabel}
              role={table.options.enableCellSelection ? 'grid' : undefined}
              aria-multiselectable={table.options.enableCellSelection ? true : undefined}
              style={
                {
                  ...layout.style,
                  '--sd-table-v2-header-inset': headerInset ? `${headerInset}px` : undefined,
                  '--sd-table-v2-sticky-offset':
                    stickyOffset === undefined ? undefined : `${stickyOffset}px`,
                  '--sd-table-v2-item-size':
                    rowWindow?.itemSize !== undefined ? `${rowWindow.itemSize}px` : undefined,
                  '--sd-table-v2-min-item-size':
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
                      {getTableV2HeaderCells(
                        group.headers.filter((header) => header.rowSpan > 0),
                        gap?.index,
                      ).map((cell) => {
                        if (!cell) return <DataCell key={null} aria-hidden="true" />;
                        const { header, colSpan } = cell;
                        const { column } = header;
                        const headerProps = getHeaderProps?.(column);
                        const position = getTableV2HeaderPosition(prefix, header, positions);
                        const sorted = column.getIsSorted();
                        const canSort = column.getCanSort();
                        const canDrag = columnDraggable && canDragTableV2Column(column);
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
                            data-table-v2-drag-column={canDrag ? column.id : undefined}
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
                                `${prefix}-v2-filter-start`,
                              position.className,
                              canSort && `${prefix}-v2-sortable`,
                              sorted && `${prefix}-col-sorted`,
                              (column.id === selectionColumnId || column.id === dragColumnId) &&
                                `${prefix}-operation`,
                              column.getCanResize() && `${prefix}-v2-resizable`,
                              column.getIsResizing() && `${prefix}-th-resizing`,
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            style={{
                              ...headerProps?.style,
                              ...position.style,
                            }}
                            {...getTableV2HeaderSortAttrs(column)}
                          >
                            {canDrag && (
                              <button
                                type="button"
                                className={`${prefix}-v2-column-drag-handle`}
                                aria-label={t(
                                  'table.columnDragHandle',
                                  getTableV2HeaderText(column),
                                )}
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
                                canSort && `${prefix}-cell-with-sorter ${prefix}-v2-sort-button`,
                                `${prefix}-cell-align-${position.style.textAlign ?? 'left'}`,
                                column.getCanFilter() &&
                                  (filterIconAlignLeft
                                    ? `${prefix}-v2-filter-left`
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
                                      {...getTableV2PageCheckboxState(table)}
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
                                        sorted === 'asc' ? `${prefix}-v2-sort-active` : undefined
                                      }
                                    />
                                    <IconCaretDown
                                      className={
                                        sorted === 'desc' ? `${prefix}-v2-sort-active` : undefined
                                      }
                                    />
                                  </span>
                                </>
                              ) : (
                                title
                              )}
                            </HeaderCell>
                            {column.getCanFilter() && (
                              <TableV2ColumnFilter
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
                                onDoubleClick={() => resetTableV2HeaderSize(header)}
                                onKeyDown={(event) =>
                                  resizeTableV2HeaderByKey(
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
                  data-table-v2-section={section.kind}
                  className={[
                    rowWindow?.itemSize !== undefined && `${prefix}-v2-window`,
                    measured && `${prefix}-v2-measured`,
                    section.kind !== 'center' && `${prefix}-v2-pinned-${section.kind}`,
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
                            data-table-v2-row={row.id}
                            data-table-v2-drag-row={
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
                            {getTableV2BodyCells(row, !!gap).map((cell) => {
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
                                    column.id === dragColumnId && `${prefix}-v2-drag-cell`,
                                    cell.getIsGrouped() && `${prefix}-v2-grouped`,
                                    getTableV2PinClass(prefix, column),
                                  ]
                                    .filter(Boolean)
                                    .join(' ')}
                                  style={{
                                    ...cellProps?.style,
                                    ...getTableV2ColumnStyle(column, positions),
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
                                          startTableV2CellSelection(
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
                                          handleTableV2CellKeydown(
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
                                          {...getTableV2CheckboxState(row)}
                                          disabled={!row.getCanSelect()}
                                          onChange={(value) =>
                                            toggleTableV2Checkbox(row, value === true)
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
                                              className={`${prefix}-v2-group-toggle`}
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
                              data-table-v2-detail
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
                <tfoot className={`${prefix}-v2-summary`}>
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
                      {getTableV2HeaderCells(group.headers, gap?.index).map((cell) => {
                        if (!cell) return <DataCell key={null} aria-hidden="true" />;
                        const { header: footer, colSpan } = cell;
                        const position = getTableV2HeaderPosition(prefix, footer, positions);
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
                              getTableV2PinClass(
                                prefix,
                                column,
                                column.getIsPinned() === 'start' ? cell.lastColumn : column,
                              ),
                            ]
                              .filter(Boolean)
                              .join(' ')}
                            style={{
                              ...footerProps?.style,
                              ...getTableV2ColumnStyle(column, positions, cell.lastColumn),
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
