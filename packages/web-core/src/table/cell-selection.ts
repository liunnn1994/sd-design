import type { Cell, CellSelectionDirection, Row, RowData } from '@tanstack/table-core';

import type { TableFeatures } from './foundation.js';
import type { TableInstance } from './types.js';

const directions: Record<string, CellSelectionDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export function findTableCell(table: HTMLTableElement | null | undefined, cellId: string) {
  return table?.querySelector<HTMLElement>(
    `:scope > tbody[data-table-section] > tr > [data-sd-cell="${CSS.escape(cellId)}"]`,
  );
}

function getTableRangeEnd<T extends RowData>(table: TableInstance<T>) {
  const range = table.atoms.cellSelection.get().at(-1);
  if (!range) return;
  const row = table.getRowModel().rowsById[range.focusRowId];
  return row?.getAllCellsByColumnId()[range.focusColumnId];
}

function isTabStop<T extends RowData>(cell: Cell<TableFeatures, T>) {
  return cell.column.getIsVisible() && cell.getCanSelect() && !cell.getIsCovered();
}

export function getTableTabStop<T extends RowData>(
  table: TableInstance<T>,
  rows: readonly Row<TableFeatures, T>[],
) {
  if (!table.options.enableCellSelection) return;
  for (const cell of [getTableRangeEnd(table), table.getFocusedCell()]) {
    if (cell && isTabStop(cell) && rows.some((row) => row.id === cell.row.id)) return cell.id;
  }
  for (const row of rows) {
    const cell = row.getVisibleCells().find(isTabStop);
    if (cell) return cell.id;
  }
}

export function startTableCellSelection<T extends RowData>(
  cell: Cell<TableFeatures, T>,
  event: MouseEvent,
  element: HTMLTableCellElement,
) {
  if (
    event.button !== 0 ||
    (event.target as Element).closest(
      'a, button, input, textarea, select, label, [contenteditable]',
    )
  )
    return;
  event.preventDefault();
  cell.getSelectionStartHandler(element.ownerDocument)(event);
  element.focus({ preventScroll: true });
}

export function handleTableCellKeydown<T extends RowData>(
  cell: Cell<TableFeatures, T>,
  event: KeyboardEvent,
  element: HTMLTableCellElement,
  focusVirtualRow: (row: Row<TableFeatures, T>, cellId: string) => void,
) {
  if (event.target !== element) return;
  const table = cell.table;
  let direction = directions[event.key];
  if (direction) {
    const grid = element.closest('table')!;
    if (
      (direction === 'left' || direction === 'right') &&
      getComputedStyle(grid).direction === 'rtl'
    ) {
      direction = direction === 'left' ? 'right' : 'left';
    }
    event.preventDefault();
    const extend = event.shiftKey && table.options.enableCellRangeSelection !== false;
    if (
      table.getFocusedCell()?.id !== cell.id &&
      !(extend && getTableRangeEnd(table)?.id === cell.id)
    ) {
      table.setFocusedCell(cell.row.id, cell.column.id);
    }
    if (extend) {
      table.extendCellSelection(direction);
    } else {
      table.moveCellSelection(direction);
    }
    const focused = extend ? getTableRangeEnd(table) : table.getFocusedCell();
    if (focused) {
      const target = findTableCell(grid, focused.id);
      if (target) target.focus();
      else focusVirtualRow(focused.row, focused.id);
    }
  } else if (event.key === ' ' || event.key === 'Enter') {
    event.preventDefault();
    table.setFocusedCell(cell.row.id, cell.column.id);
  } else if (event.key === 'Escape') {
    table.resetCellSelection(true);
  }
}
