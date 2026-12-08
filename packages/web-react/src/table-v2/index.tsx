import type { TableV2DragState } from '@sdata/web-core/table-v2/drag';
import type { TableV2Features } from '@sdata/web-core/table-v2/foundation';
import type {
  TableV2ColumnInstance,
  TableV2Instance,
  TableV2Props as SharedProps,
  TableV2RowOrderChange,
} from '@sdata/web-core/table-v2/types';
import type { Row, RowData } from '@tanstack/react-table';
import type { CSSProperties, HTMLAttributes, ReactNode, Ref } from 'react';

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
  getTableV2BodySections,
  getTableV2RowSections,
  initialTableV2Viewport,
  measureTableV2Viewport,
  observeTableV2Viewport,
  getTableV2RowWindow,
  getTableV2Layout,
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
} from '@sdata/web-core/table-v2/types';

export interface TableV2Props<T extends RowData>
  extends SharedProps<T>, Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'draggable'> {
  ref?: Ref<TableV2Instance<T>>;
  renderToolbar?: (table: TableV2Instance<T>) => ReactNode;
  renderExpandedRow?: (row: T) => ReactNode;
  renderEmpty?: () => ReactNode;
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
  ariaLabel,
  renderToolbar,
  renderExpandedRow,
  renderEmpty,
  renderFilter,
  onRowOrderChange,
  ref,
  className,
  ...attrs
}: TableV2Props<T>) {
  const prefix = usePrefix('table');
  const config = useConfig();
  const { t } = useI18n();
  const showPagination = pagination ?? true;
  const hasDetails = !!renderExpandedRow;
  const showExpansion = expandable ?? hasDetails;
  const tableColumns = useMemo(
    () =>
      getTableV2Columns(
        { columns, rowSelection, expandable: showExpansion, draggable },
        hasDetails,
      ),
    [columns, rowSelection, showExpansion, draggable, hasDetails],
  );
  const [optionsResolver] = useState(createTableV2OptionsResolver<T>);
  const [columnResize] = useState(createTableV2ColumnResize<T>);
  useEffect(() => columnResize.dispose, [columnResize]);
  const table = useTable(
    optionsResolver.resolve(
      {
        data,
        columns,
        options,
        rowKey,
        rowSelection,
        columnResizable: columnResizable ?? config.table?.columnResizable,
        pagination: showPagination,
      },
      tableColumns,
      hasDetails,
    ),
  );
  optionsResolver.connect(table);
  useImperativeHandle(ref, () => table, [table]);
  const [viewportSize, setViewportSize] = useState(initialTableV2Viewport);
  const layout = getTableV2Layout(table, scroll?.x, viewportSize.width);
  const { tracks, positions, gap } = layout;
  const leafColumns = tracks.map(({ column }) => column);
  const sections = getTableV2RowSections(table);
  const rowCount = sections.top.length + sections.center.length + sections.bottom.length;
  const viewport = useRef<HTMLDivElement>(null);
  const [dragState, setDragState] = useState<TableV2DragState | null>(null);
  const [dragMessage, setDragMessage] = useState('');
  const dragDriver = useRef<ReturnType<typeof connectTableV2DragSort<T>>>(null);
  // The table adapter returns a new snapshot on each render, including during a drag.
  const liveDrag = useRef({ onRowOrderChange, t, table });
  liveDrag.current = { onRowOrderChange, t, table };
  const dragEnabled = !!draggable;
  const canReorder = dragEnabled && canReorderTableV2Rows(table);
  const heading = useRef<HTMLTableSectionElement>(null);
  const [columnDragState, setColumnDragState] = useState<TableV2DragState | null>(null);
  const columnDragDriver = useRef<ReturnType<typeof connectTableV2ColumnDrag<T>>>(null);
  useEffect(() => {
    if (!viewport.current || !heading.current || !columnDraggable) return;
    const driver = connectTableV2ColumnDrag(
      viewport.current,
      heading.current,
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
  }, [columnDraggable, prefix]);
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
  const virtual = virtualListProps !== undefined && scroll?.y !== undefined;
  const hasStickyHeader = stickyHeader ?? scroll?.y !== undefined;
  const measureViewport = useCallback(() => {
    const element = viewport.current;
    if (element) setViewportSize((current) => measureTableV2Viewport(element, current, virtual));
  }, [virtual]);
  useEffect(() => {
    if (viewport.current) return observeTableV2Viewport(viewport.current, measureViewport);
  }, [measureViewport]);
  const rowWindow = getTableV2RowWindow(
    table,
    sections.center,
    virtual ? virtualListProps : undefined,
    viewportSize,
    hasDetails,
    hasStickyHeader,
  );
  const bodySections = getTableV2BodySections(sections, rowWindow);
  function focusVirtualRow(row: Row<TableV2Features, T>, cellId: string) {
    const element = viewport.current;
    if (!element || !rowWindow) return;
    const index = sections.center.indexOf(row);
    if (index < 0) return;
    element.scrollTop = index * rowWindow.itemSize + (hasStickyHeader ? 0 : viewportSize.header);
    flushSync(measureViewport);
    element.querySelector<HTMLElement>(`[data-sd-cell="${CSS.escape(cellId)}"]`)?.focus();
  }
  const headerGroups = table.getHeaderGroups();
  const footerGroups = getTableV2FooterGroups(table);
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

  return (
    <div
      {...attrs}
      className={[classes, className, dragState && `${prefix}-dragging`].filter(Boolean).join(' ')}
      aria-busy={loading}
    >
      {(dragEnabled || columnDraggable) && (
        <span role="status" className={`${prefix}-v2-sr-only`}>
          {dragMessage}
        </span>
      )}
      {renderToolbar && <div className={`${prefix}-v2-toolbar`}>{renderToolbar(table)}</div>}
      <Spin loading={loading ?? false}>
        <div className={`${prefix}-container`}>
          <div
            ref={viewport}
            className={`${prefix}-v2-viewport`}
            role="region"
            aria-label={ariaLabel ?? t('table.scrollRegion')}
            tabIndex={0}
            style={{
              maxHeight: scroll?.y,
              scrollPaddingBlockStart: hasStickyHeader ? viewportSize.header : undefined,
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
                  '--sd-table-v2-sticky-offset': hasStickyHeader
                    ? `${viewportSize.header}px`
                    : undefined,
                  '--sd-table-v2-item-size': rowWindow && `${rowWindow.itemSize}px`,
                } as CSSProperties
              }
              aria-rowcount={
                indexRows ? headerGroups.length + rowCount + footerGroups.length : undefined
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
              <thead ref={heading}>
                {headerGroups.map((group, index) => (
                  <tr
                    key={group.id}
                    className={`${prefix}-tr`}
                    aria-rowindex={indexRows ? index + 1 : undefined}
                  >
                    {getTableV2HeaderCells(
                      group.headers.filter((header) => header.rowSpan > 0),
                      gap?.index,
                    ).map((cell) => {
                      if (!cell) return <td key={null} aria-hidden="true" />;
                      const { header, colSpan } = cell;
                      const { column } = header;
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
                        <th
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
                          style={position.style}
                          aria-sort={
                            sorted && column.getSortIndex() === 0
                              ? sorted === 'asc'
                                ? 'ascending'
                                : 'descending'
                              : undefined
                          }
                        >
                          {canDrag && (
                            <button
                              type="button"
                              className={`${prefix}-v2-column-drag-handle`}
                              aria-label={t('table.columnDragHandle', getTableV2HeaderText(column))}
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
                              column.getCanFilter() && `${prefix}-cell-with-end-filter`,
                            ]
                              .filter(Boolean)
                              .join(' ')}
                          >
                            {column.id === selectionColumnId ? (
                              rowSelection !== 'radio' && (
                                <Checkbox
                                  inputAttrs={{ 'aria-label': 'Select page rows' }}
                                  uninjectGroupContext
                                  modelValue={table.getIsAllPageRowsSelected()}
                                  indeterminate={table.getIsSomePageRowsSelected()}
                                  onChange={(value) =>
                                    table.toggleAllPageRowsSelected(value === true)
                                  }
                                />
                              )
                            ) : column.id === expansionColumnId ? null : canSort ? (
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
                        </th>
                      );
                    })}
                  </tr>
                ))}
              </thead>
              {bodySections.map((section) => (
                <tbody
                  key={section.kind}
                  className={[
                    rowWindow && `${prefix}-v2-window`,
                    section.kind !== 'center' && `${prefix}-v2-pinned-${section.kind}`,
                  ]
                    .filter(Boolean)
                    .join(' ')}
                >
                  {section.before.map((height, index) => (
                    <tr key={index} aria-hidden="true">
                      <td colSpan={columnCount} style={{ height }} />
                    </tr>
                  ))}
                  {!rowCount ? (
                    <tr className={`${prefix}-tr ${prefix}-tr-empty`}>
                      <td className={`${prefix}-td`} colSpan={columnCount}>
                        {renderEmpty ? renderEmpty() : <Empty />}
                      </td>
                    </tr>
                  ) : (
                    section.rows.map((row, index) => (
                      <Fragment key={row.id}>
                        <tr
                          className={[
                            `${prefix}-tr`,
                            row.getIsSelected() && `${prefix}-tr-checked`,
                            dragState?.source === row.id && `${prefix}-tr-drag`,
                            dragState?.target === row.id && `${prefix}-tr-drop-target`,
                          ]
                            .filter(Boolean)
                            .join(' ')}
                          data-table-v2-drag-row={
                            canReorder && !row.getIsPinned() ? row.id : undefined
                          }
                          data-drag-sort-key={dragEnabled ? JSON.stringify([row.id]) : undefined}
                          data-table-drop-after={
                            dragState?.target === row.id && dragState.after ? true : undefined
                          }
                          aria-rowindex={
                            rowWindow && headerGroups.length + section.first + index + 1
                          }
                        >
                          {getTableV2BodyCells(row, !!gap).map((cell) => {
                            if (!cell) return <td key={null} aria-hidden="true" />;
                            const { column } = cell;
                            const meta = column.columnDef.meta;
                            const CellContent = meta?.ellipsis ? PerformantEllipsis : 'span';
                            const label = `Select row ${row.id}`;
                            const operation =
                              column.id === selectionColumnId ||
                              column.id === expansionColumnId ||
                              column.id === dragColumnId;
                            const selectable = cell.getCanSelect();
                            return (
                              <td
                                key={`cell:${cell.id}`}
                                colSpan={cell.getColSpan()}
                                rowSpan={cell.getRowSpan()}
                                className={[
                                  `${prefix}-td`,
                                  operation && `${prefix}-operation`,
                                  column.id === dragColumnId && `${prefix}-v2-drag-cell`,
                                  cell.getIsGrouped() && `${prefix}-v2-grouped`,
                                  getTableV2PinClass(prefix, column),
                                ]
                                  .filter(Boolean)
                                  .join(' ')}
                                style={getTableV2ColumnStyle(column, positions)}
                                tabIndex={selectable ? (tabStop === cell.id ? 0 : -1) : undefined}
                                data-sd-cell={selectable ? cell.id : undefined}
                                aria-selected={selectable ? cell.getIsSelected() : undefined}
                                onMouseDown={
                                  selectable
                                    ? (event) =>
                                        startTableV2CellSelection(
                                          cell,
                                          event.nativeEvent,
                                          event.currentTarget,
                                        )
                                    : undefined
                                }
                                onMouseEnter={
                                  selectable ? cell.getSelectionExtendHandler() : undefined
                                }
                                onKeyDown={
                                  selectable
                                    ? (event) =>
                                        handleTableV2CellKeydown(
                                          cell,
                                          event.nativeEvent,
                                          event.currentTarget,
                                          focusVirtualRow,
                                        )
                                    : undefined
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
                                      <IconDragDotVertical aria-hidden="true" />
                                    </button>
                                  ) : column.id === selectionColumnId ? (
                                    rowSelection === 'radio' ? (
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
                                        modelValue={row.getIsSelected()}
                                        indeterminate={row.getIsSomeSelected()}
                                        disabled={!row.getCanSelect()}
                                        onChange={(value) => row.toggleSelected(value === true)}
                                      />
                                    )
                                  ) : column.id === expansionColumnId ? (
                                    <div style={{ marginInlineStart: row.depth * 16 }}>
                                      {row.getCanExpand() && (
                                        <button
                                          className={`${prefix}-expand-btn`}
                                          type="button"
                                          aria-label={
                                            row.getIsExpanded() ? 'Collapse row' : 'Expand row'
                                          }
                                          aria-expanded={row.getIsExpanded()}
                                          onClick={() => row.toggleExpanded()}
                                        >
                                          {row.getIsExpanded() ? <IconMinus /> : <IconPlus />}
                                        </button>
                                      )}
                                    </div>
                                  ) : (
                                    <CellContent className={`${prefix}-td-content`}>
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
                              </td>
                            );
                          })}
                        </tr>
                        {renderExpandedRow && row.getIsExpanded() && !row.getIsGrouped() && (
                          <tr
                            className={`${prefix}-tr ${prefix}-tr-expand`}
                            data-drag-sort-key={
                              dragEnabled ? JSON.stringify([row.id, 'detail']) : undefined
                            }
                          >
                            <td className={`${prefix}-td`} colSpan={columnCount}>
                              <div className={`${prefix}-cell`}>
                                {renderExpandedRow(row.original)}
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))
                  )}
                  {!!section.after && (
                    <tr aria-hidden="true">
                      <td colSpan={columnCount} style={{ height: section.after }} />
                    </tr>
                  )}
                </tbody>
              ))}
              {footerGroups.length > 0 && (
                <tfoot className={`${prefix}-v2-summary`}>
                  {footerGroups.map((group, index) => (
                    <tr
                      key={group.id}
                      className={`${prefix}-tr ${prefix}-tr-summary`}
                      aria-rowindex={
                        indexRows ? headerGroups.length + rowCount + index + 1 : undefined
                      }
                    >
                      {getTableV2HeaderCells(group.headers, gap?.index).map((cell) => {
                        if (!cell) return <td key={null} aria-hidden="true" />;
                        const { header: footer, colSpan } = cell;
                        const position = getTableV2HeaderPosition(prefix, footer, positions);
                        return (
                          <td
                            key={`footer:${footer.id}`}
                            colSpan={colSpan}
                            className={[`${prefix}-td`, position.className]
                              .filter(Boolean)
                              .join(' ')}
                            style={position.style}
                          >
                            <div className={`${prefix}-cell`}>
                              {!footer.isPlaceholder && <FlexRender footer={footer} />}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tfoot>
              )}
            </table>
          </div>
        </div>
      </Spin>
      {showPagination && table.getRowCount() > 0 && (
        <div className={`${prefix}-pagination`}>
          <Pagination
            total={table.getRowCount()}
            current={page.pageIndex + 1}
            pageSize={page.pageSize}
            showTotal
            showPageSize
            onChange={(current) => table.setPageIndex(current - 1)}
            onPageSizeChange={table.setPageSize}
          />
        </div>
      )}
    </div>
  );
}
