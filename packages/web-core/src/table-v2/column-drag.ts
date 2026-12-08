import type { RowData } from '@tanstack/table-core';

import type { TableV2DragState } from './drag.js';
import type { TableV2ColumnInstance, TableV2Instance } from './types.js';

import { createDragSort } from '../drag-sort/index.js';
import {
  dragColumnId,
  expansionColumnId,
  getTableV2HeaderText,
  getTableV2VisibleColumns,
  selectionColumnId,
} from './foundation.js';

const columnSelector = '[data-table-v2-drag-column]';

export function canDragTableV2Column<T extends RowData>(column: TableV2ColumnInstance<T>) {
  return (
    !column.columns.length &&
    ![dragColumnId, expansionColumnId, selectionColumnId].includes(column.id) &&
    !(column.table.options.groupedColumnMode && column.getIsGrouped())
  );
}

export function connectTableV2ColumnDrag<T extends RowData>(
  viewport: HTMLElement,
  heading: HTMLTableSectionElement,
  prefix: string,
  getTable: () => TableV2Instance<T>,
  update: (state: TableV2DragState | null) => void,
  announce: (label: string, position: number) => void,
) {
  const handle = `.${prefix}-v2-column-drag-handle`;
  const element = heading.parentElement as HTMLTableElement;
  const rtl = () => getComputedStyle(heading).direction === 'rtl';
  let state: TableV2DragState | null = null;
  let frame = 0;
  let scrollFrame = 0;
  let scrollSpeed = 0;
  const animations = new Set<Animation>();

  function resolveMove(source: string, target: string, after: boolean) {
    const table = getTable();
    const columns = table.getAllLeafColumnsById();
    const from = columns[source];
    const to = columns[target];
    if (
      !from ||
      !to ||
      from === to ||
      from.parent !== to.parent ||
      !canDragTableV2Column(from) ||
      !canDragTableV2Column(to)
    )
      return;
    const pin = from.getIsPinned();
    if (pin !== to.getIsPinned()) return;
    const order = pin
      ? [...(table.atoms.columnPinning.get()[pin] ?? [])]
      : [
          ...new Set([
            ...table.atoms.columnOrder.get(),
            ...table
              .getAllFlatColumns()
              .filter((column) => !column.columns.length)
              .map(({ id }) => id),
          ]),
        ];
    const sourceIndex = order.indexOf(source);
    const targetIndex = order.indexOf(target);
    const index = targetIndex + Number(after) - Number(sourceIndex < targetIndex);
    if (sourceIndex !== index) return { table, pin, order, sourceIndex, index };
  }

  function stopMotion() {
    cancelAnimationFrame(frame);
    for (const animation of animations) animation.cancel();
  }

  function move(source: string, target: string, after: boolean, focus = false) {
    const plan = resolveMove(source, target, after);
    if (!plan) return;
    const { table, pin, order, sourceIndex, index } = plan;
    stopMotion();
    const before = new Map<HTMLTableCellElement, number>();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      for (const row of element.rows) {
        for (const cell of row.cells) before.set(cell, cell.getBoundingClientRect().left);
      }
    }
    order.splice(sourceIndex, 1);
    order.splice(index, 0, source);
    if (pin) table.setColumnPinning((old) => ({ ...old, [pin]: order }));
    else table.setColumnOrder(order);
    frame = requestAnimationFrame(() => {
      const moves = [...before].flatMap(([cell, left]) => {
        if (!cell.isConnected) return [];
        const delta = left - cell.getBoundingClientRect().left;
        return delta ? [{ cell, delta }] : [];
      });
      for (const { cell, delta } of moves) {
        const animation = cell.animate([{ translate: `${delta}px 0` }, { translate: 'none' }], {
          duration: 150,
          easing: 'ease-out',
        });
        animations.add(animation);
        animation.oncancel = animation.onfinish = () => animations.delete(animation);
      }
      const columns = getTableV2VisibleColumns(getTable());
      const position = columns.findIndex((column) => column.id === source);
      const column = columns[position];
      if (!column) return;
      if (focus)
        heading
          .querySelector<HTMLElement>(
            `[data-table-v2-drag-column="${CSS.escape(source)}"] ${handle}`,
          )
          ?.focus();
      announce(getTableV2HeaderText(column), position + 1);
    });
  }

  function setTarget(item: HTMLElement | undefined, x: number) {
    if (!state) return;
    const { source } = state;
    const rect = item?.getBoundingClientRect();
    const after = rect && x >= rect.left + rect.width / 2 !== rtl();
    const id = item?.dataset.tableV2DragColumn;
    const target = id !== undefined && resolveMove(source, id, !!after) ? id : undefined;
    const side = target === undefined ? undefined : after;
    if (target === state.target && side === state.after) return;
    state = { source, ...(target !== undefined && { target, after: !!side }) };
    update(state);
  }

  let pointer: DragEvent;
  function scrollColumns() {
    scrollFrame = 0;
    if (!scrollSpeed) return;
    const left = viewport.scrollLeft;
    viewport.scrollLeft += scrollSpeed;
    if (viewport.scrollLeft === left) return;
    const item = document
      .elementFromPoint(pointer.clientX, pointer.clientY)
      ?.closest<HTMLElement>(columnSelector);
    setTarget(item && heading.contains(item) ? item : undefined, pointer.clientX);
    scrollFrame = requestAnimationFrame(scrollColumns);
  }

  const driver = createDragSort(heading, {
    draggable: columnSelector,
    handle,
    scroll: false,
    onStart(item) {
      stopMotion();
      const ghost = document.querySelector<HTMLElement>(`.sortable-fallback${columnSelector}`);
      if (ghost) {
        ghost.inert = true;
        ghost.setAttribute('aria-hidden', 'true');
        // Keep the insertion line visible above the drag preview.
        ghost.style.marginTop = '28px';
      }
      state = { source: item.dataset.tableV2DragColumn! };
      update(state);
    },
    onOver(item, event) {
      setTarget(item, event.clientX);
      pointer = event;
      const bounds = viewport.getBoundingClientRect();
      const header = heading.getBoundingClientRect();
      const { clientX: x, clientY: y } = event;
      scrollSpeed =
        y >= header.top && y <= header.bottom && x >= bounds.left && x <= bounds.right
          ? x < bounds.left + 24
            ? -6
            : x > bounds.right - 24
              ? 6
              : 0
          : 0;
      if (scrollSpeed && !scrollFrame) scrollFrame = requestAnimationFrame(scrollColumns);
    },
    onEnd(_, cancelled) {
      scrollSpeed = 0;
      if (!cancelled && state?.target !== undefined)
        move(state.source, state.target, !!state.after);
      state = null;
      update(null);
    },
  });

  return {
    keydown(event: KeyboardEvent, source: string) {
      if (state || !event.altKey || (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight'))
        return;
      event.preventDefault();
      event.stopPropagation();
      const after = (event.key === 'ArrowRight') !== rtl();
      const columns = getTableV2VisibleColumns(getTable());
      const index = columns.findIndex((column) => column.id === source);
      if (index < 0) return;
      const step = after ? 1 : -1;
      for (let i = index + step; i >= 0 && i < columns.length; i += step) {
        const target = columns[i]!.id;
        if (resolveMove(source, target, after)) {
          move(source, target, after, true);
          break;
        }
      }
    },
    destroy() {
      driver.destroy();
      stopMotion();
      cancelAnimationFrame(scrollFrame);
      update(null);
    },
  };
}
