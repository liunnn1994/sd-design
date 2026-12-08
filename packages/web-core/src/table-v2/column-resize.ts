import type { ColumnResizeDirection, Header, RowData } from '@tanstack/table-core';

import { getDefaultColumnSizingColumnDef } from '@tanstack/table-core/static-functions';

import type { TableV2Features, TableV2ResizeLayout } from './foundation.js';

import { createPointerDrag } from '../_utils/pointer-drag.js';
import { distributeColumnWidth } from './column-width.js';

function leafIds<T extends RowData>(header: Header<TableV2Features, T>) {
  return header
    .getLeafHeaders()
    .filter((leaf) => !leaf.subHeaders.length)
    .map((leaf) => leaf.column.id);
}

function directionSign(handle: HTMLElement, direction?: ColumnResizeDirection) {
  return (direction ?? getComputedStyle(handle).direction) === 'rtl' ? -1 : 1;
}

export function resetTableV2HeaderSize<T extends RowData>(header: Header<TableV2Features, T>) {
  header.column.table.setColumnSizing((state) => {
    const next = { ...state };
    for (const id of leafIds(header)) delete next[id];
    return next;
  });
}

function getResizePlan<T extends RowData>(
  header: Header<TableV2Features, T>,
  { positions, availableWidth }: TableV2ResizeLayout,
) {
  const ids = leafIds(header);
  const columns = ids.map((id): [string, number] => [id, positions.get(id)!.width]);
  const size = columns.reduce((sum, [, width]) => sum + width, 0);
  const table = header.column.table;
  const initial = table.atoms.columnSizing.get();
  const defaults = getDefaultColumnSizingColumnDef();
  const getBounds = (id: string) => {
    const { minSize = defaults.minSize, maxSize = defaults.maxSize } =
      table.getColumn(id)!.columnDef;
    return { minSize, maxSize };
  };
  const bounds = ids.map(getBounds);
  const peers = [...positions].filter(([id]) => !ids.includes(id));
  // Only write peer widths when all columns would otherwise be explicit after this resize.
  const fillPeers = peers.length > 0 && peers.every(([id]) => initial[id] !== undefined);
  const peerTracks = fillPeers
    ? peers.map(([id, { width }]) => ({ id, width, ...getBounds(id) }))
    : [];
  const peersWidth = peerTracks.reduce((sum, track) => sum + track.width, 0);
  const alreadyOverflowing = size + peersWidth > availableWidth + 0.01;

  return {
    columns,
    size,
    apply(delta: number) {
      const requested = Math.max(0, size + delta);
      const widths = columns.map(([, width], index) => {
        const { minSize, maxSize } = bounds[index]!;
        const requestedWidth = size ? (requested * width) / size : requested / columns.length;
        return Math.min(maxSize, Math.max(minSize, requestedWidth));
      });
      const remaining = availableWidth - peersWidth - widths.reduce((sum, width) => sum + width, 0);
      // An overflowing table can grow instead of reclaiming width from its existing columns.
      const spare = alreadyOverflowing ? Math.max(0, remaining) : remaining;
      const grow = spare >= 0;
      const shares = distributeColumnWidth(
        Math.abs(spare),
        peerTracks.map((track) => {
          const capacity = grow ? track.maxSize - track.width : track.width - track.minSize;
          return { capacity, weight: grow ? track.width : Math.max(0, capacity) };
        }),
      );
      table.setColumnSizing((state) => {
        const next = { ...state };
        columns.forEach(([id], index) => {
          if (delta) next[id] = widths[index]!;
          else if (initial[id] !== undefined) next[id] = initial[id];
          else delete next[id];
        });
        peerTracks.forEach(({ id, width }, index) => {
          next[id] = delta ? width + shares[index]! * (grow ? 1 : -1) : initial[id]!;
        });
        return next;
      });
    },
  };
}

export function resizeTableV2HeaderByKey<T extends RowData>(
  event: Pick<KeyboardEvent, 'key' | 'currentTarget' | 'preventDefault'>,
  header: Header<TableV2Features, T>,
  layout: TableV2ResizeLayout,
  direction?: ColumnResizeDirection,
) {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  const delta =
    (event.key === 'ArrowRight' ? 10 : -10) *
    directionSign(event.currentTarget as HTMLElement, direction);
  getResizePlan(header, layout).apply(delta);
}

export function createTableV2ColumnResize<T extends RowData>() {
  let active:
    | { move: (x: number) => void; finish: (x?: number) => void; reset: () => void }
    | undefined;
  const drag = createPointerDrag(
    (event) => active?.move(event.clientX),
    (event) => {
      active?.finish(event.type === 'pointerup' ? event.clientX : undefined);
      active = undefined;
    },
  );

  return {
    start(
      event: PointerEvent,
      handle: HTMLElement,
      header: Header<TableV2Features, T>,
      layout: TableV2ResizeLayout,
      direction?: ColumnResizeDirection,
    ) {
      if (!drag.start(event, handle)) return;
      const { clientX: start } = event;
      const { columns, size, apply } = getResizePlan(header, layout);
      const table = header.column.table;
      const sign = directionSign(handle, direction);
      const onEnd = table.options.columnResizeMode === 'onEnd';
      const reset = () => table.resetHeaderSizeInfo(true);
      let delta = 0;
      active = {
        move(x) {
          const next = (x - start) * sign;
          if (next === delta) return;
          delta = next;
          table._reactivity.batch(() => {
            table.setColumnResizing((state) => ({
              ...state,
              deltaOffset: delta,
              deltaPercentage: size ? delta / size : 0,
            }));
            if (!onEnd) apply(delta);
          });
        },
        finish(x) {
          const final = x === undefined ? delta : (x - start) * sign;
          table._reactivity.batch(() => {
            if (onEnd ? final !== 0 : final !== delta) apply(final);
            reset();
          });
        },
        reset,
      };
      table.setColumnResizing({
        isResizingColumn: header.column.id,
        startOffset: start,
        startSize: size,
        deltaOffset: 0,
        deltaPercentage: 0,
        columnSizingStart: columns,
      });
    },
    dispose() {
      drag.stop();
      active?.reset();
      active = undefined;
    },
  };
}
