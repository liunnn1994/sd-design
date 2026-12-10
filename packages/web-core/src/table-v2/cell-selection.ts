import type { Cell, CellSelectionDirection, Row, RowData } from '@tanstack/table-core';

import type { TableV2Features } from './foundation.js';
import type { TableV2Instance } from './types.js';

const directions: Record<string, CellSelectionDirection> = {
  ArrowUp: 'up',
  ArrowDown: 'down',
  ArrowLeft: 'left',
  ArrowRight: 'right',
};

export function findTableV2Cell(table: HTMLTableElement | null | undefined, cellId: string) {
  return table?.querySelector<HTMLElement>(
    `:scope > tbody[data-table-v2-section] > tr > [data-sd-cell="${CSS.escape(cellId)}"]`,
  );
}

function getTableV2RangeEnd<T extends RowData>(table: TableV2Instance<T>) {
  const range = table.atoms.cellSelection.get().at(-1);
  if (!range) return;
  const row = table.getRowModel().rowsById[range.focusRowId];
  return row?.getAllCellsByColumnId()[range.focusColumnId];
}

function isTabStop<T extends RowData>(cell: Cell<TableV2Features, T>) {
  return cell.column.getIsVisible() && cell.getCanSelect() && !cell.getIsCovered();
}

export function getTableV2TabStop<T extends RowData>(
  table: TableV2Instance<T>,
  rows: readonly Row<TableV2Features, T>[],
) {
  if (!table.options.enableCellSelection) return;
  for (const cell of [getTableV2RangeEnd(table), table.getFocusedCell()]) {
    if (cell && isTabStop(cell) && rows.some((row) => row.id === cell.row.id)) return cell.id;
  }
  for (const row of rows) {
    const cell = row.getVisibleCells().find(isTabStop);
    if (cell) return cell.id;
  }
}

export function startTableV2CellSelection<T extends RowData>(
  cell: Cell<TableV2Features, T>,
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

export function handleTableV2CellKeydown<T extends RowData>(
  cell: Cell<TableV2Features, T>,
  event: KeyboardEvent,
  element: HTMLTableCellElement,
  focusVirtualRow: (row: Row<TableV2Features, T>, cellId: string) => void,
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
      !(extend && getTableV2RangeEnd(table)?.id === cell.id)
    ) {
      table.setFocusedCell(cell.row.id, cell.column.id);
    }
    if (extend) {
      table.extendCellSelection(direction);
    } else {
      table.moveCellSelection(direction);
    }
    const focused = extend ? getTableV2RangeEnd(table) : table.getFocusedCell();
    if (focused) {
      const target = findTableV2Cell(grid, focused.id);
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
