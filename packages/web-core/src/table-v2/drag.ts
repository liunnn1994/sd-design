import type { RowData } from '@tanstack/table-core';

import type { TableV2Instance, TableV2RowOrderChange } from './types.js';

import { createDragSort, getDragRowRect } from '../drag-sort/index.js';

export interface TableV2DragState {
  source: string;
  target?: string;
  after?: boolean;
}

export function canReorderTableV2Rows<T extends RowData>(table: TableV2Instance<T>) {
  return !table.atoms.sorting.get().length && !table.atoms.grouping.get().length;
}

export function connectTableV2DragSort<T extends RowData>(
  root: HTMLElement,
  prefix: string,
  getTable: () => TableV2Instance<T>,
  update: (state: TableV2DragState | null) => void,
  commit: (change: TableV2RowOrderChange<T>, id: string) => void,
) {
  let state: TableV2DragState | null = null;
  let focusFrame = 0;

  function setState(next: TableV2DragState | null) {
    if (
      state?.source === next?.source &&
      state?.target === next?.target &&
      state?.after === next?.after
    )
      return;
    state = next;
    update(next);
  }

  function resolveMove(source: string, target: string, after: boolean) {
    const table = getTable();
    if (!canReorderTableV2Rows(table)) return;
    const model = table.getCoreRowModel();
    const from = model.rowsById[source];
    const to = model.rowsById[target];
    if (
      !from ||
      !to ||
      from === to ||
      from.parentId !== to.parentId ||
      from.getIsPinned() ||
      to.getIsPinned()
    )
      return;
    const newIndex = to.index + Number(after) - Number(from.index < to.index);
    if (newIndex !== from.index) return { from, newIndex };
  }

  function move(source: string, target: string, after: boolean) {
    const plan = resolveMove(source, target, after);
    if (!plan) return;
    const { from, newIndex } = plan;
    const model = getTable().getCoreRowModel();
    const parent = from.parentId == null ? undefined : model.rowsById[from.parentId];
    const rows = (parent?.subRows ?? model.rows).map((row) => row.original);
    rows.splice(from.index, 1);
    rows.splice(newIndex, 0, from.original);
    commit(
      { rows, parent: parent?.original, row: from.original, oldIndex: from.index, newIndex },
      source,
    );
  }

  const driver = createDragSort(root, {
    draggable: '[data-table-v2-drag-row]',
    handle: `.${prefix}-drag-handle`,
    scroll: root,
    onStart(item) {
      setState({ source: item.dataset.tableV2DragRow! });
    },
    onOver(item, event) {
      if (!state) return;
      const target = item?.dataset.tableV2DragRow;
      if (item && target !== undefined) {
        const rect = getDragRowRect(item);
        const after = event.clientY >= rect.top + rect.height / 2;
        if (resolveMove(state.source, target, after)) {
          setState({ source: state.source, target, after });
          return;
        }
      }
      setState({ source: state.source });
    },
    onEnd(_, cancelled) {
      if (!cancelled && state?.target !== undefined)
        move(state.source, state.target, !!state.after);
      setState(null);
    },
  });

  return {
    keydown(event: KeyboardEvent, source: string) {
      const direction = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0;
      const table = getTable();
      if (!event.altKey || !direction || state || !canReorderTableV2Rows(table)) return;
      event.preventDefault();
      const visible = table.getRowModel().rows;
      const row = table.getCoreRowModel().rowsById[source];
      if (!row) return;
      const siblings = visible.filter(
        (candidate) => candidate.parentId === row.parentId && !candidate.getIsPinned(),
      );
      const target =
        siblings[siblings.findIndex((candidate) => candidate.id === source) + direction];
      if (!target || !resolveMove(source, target.id, direction > 0)) return;
      driver.animate();
      move(source, target.id, direction > 0);
      cancelAnimationFrame(focusFrame);
      focusFrame = requestAnimationFrame(() => {
        const handle = root.querySelector<HTMLElement>(
          `[data-table-v2-drag-row="${CSS.escape(source)}"] .${prefix}-drag-handle`,
        );
        handle?.focus();
      });
    },
    destroy() {
      driver.destroy();
      cancelAnimationFrame(focusFrame);
      setState(null);
    },
  };
}
