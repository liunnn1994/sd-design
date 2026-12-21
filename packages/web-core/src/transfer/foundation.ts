import type { DataInfo, TransferDirection, TransferItem } from './types.js';

import { union } from '../_utils/array.js';

export function getTransferDataInfo<T extends TransferItem>(
  data: T[],
  target: string[],
  selected: string[],
) {
  const sourceInfo: DataInfo<T> = { data: [], allValidValues: [], selected: [], validSelected: [] };
  const targetInfo: DataInfo<T> = { data: [], allValidValues: [], selected: [], validSelected: [] };
  const targetKeys = new Set(target);
  const selectedKeys = new Set(selected);
  for (const item of data) {
    const info = targetKeys.has(item.value) ? targetInfo : sourceInfo;
    info.data.push(item);
    if (!item.disabled) info.allValidValues.push(item.value);
    if (selectedKeys.has(item.value)) {
      info.selected.push(item.value);
      if (!item.disabled) info.validSelected.push(item.value);
    }
  }
  return { sourceInfo, targetInfo };
}

export interface TransferAdapter {
  getTarget(): string[];
  getDataInfo(): { sourceInfo: DataInfo; targetInfo: DataInfo };
  setTarget(value: string[]): void;
  setSelected(value: string[]): void;
  onUpdateTarget(value: string[]): void;
  onChange(value: string[]): void;
  onFormChange(): void;
  onUpdateSelected(value: string[]): void;
  onSelect(value: string[]): void;
  onSearch(value: string, type: TransferDirection): void;
}

export function createTransferFoundation(adapter: TransferAdapter) {
  function select(values: string[]) {
    adapter.setSelected(values);
    adapter.onUpdateSelected(values);
    adapter.onSelect(values);
  }
  function move(target: TransferDirection, requested?: string[]) {
    const { sourceInfo, targetInfo } = adapter.getDataInfo();
    const values = requested ?? (target === 'target' ? sourceInfo : targetInfo).validSelected;
    const newTarget =
      target === 'target'
        ? [...adapter.getTarget(), ...values]
        : union(adapter.getTarget(), values, true);
    select((target === 'target' ? targetInfo : sourceInfo).selected);
    adapter.setTarget(newTarget);
    adapter.onUpdateTarget(newTarget);
    adapter.onChange(newTarget);
    adapter.onFormChange();
  }
  function moveTo(values: string[], target: TransferDirection) {
    move(target, values);
  }
  function moveSelected(target: TransferDirection) {
    move(target);
  }
  const search = (value: string, type: TransferDirection) => adapter.onSearch(value, type);
  return { select, moveTo, moveSelected, search };
}

export function getTransferPage(data: TransferItem[], current: number, pageSize?: number) {
  if (!pageSize || !Number.isInteger(pageSize) || pageSize < 1)
    return { items: data, page: 1, pages: 1 };
  const pages = Math.max(1, Math.ceil(data.length / pageSize));
  const page = Math.min(current, pages);
  return { items: data.slice((page - 1) * pageSize, page * pageSize), page, pages };
}

export interface TransferViewAdapter {
  getDataInfo(): DataInfo;
  getSelected(): string[];
  getFilter(): string;
  isDisabled(): boolean;
  onSelect(value: string[]): void;
  moveTo(values: string[], target: TransferDirection): void;
}

export function createTransferViewFoundation(adapter: TransferViewAdapter) {
  const isChecked = () =>
    adapter.getDataInfo().validSelected.length > 0 &&
    adapter.getDataInfo().validSelected.length === adapter.getDataInfo().allValidValues.length;
  const isIndeterminate = () =>
    adapter.getDataInfo().validSelected.length > 0 &&
    adapter.getDataInfo().validSelected.length < adapter.getDataInfo().allValidValues.length;
  function getFilteredData(match?: (query: string, item: TransferItem) => boolean) {
    const { data } = adapter.getDataInfo();
    const filter = adapter.getFilter();
    return filter
      ? data.filter((item) => (match ? match(filter, item) : item.label.includes(filter)))
      : data.slice();
  }
  function selectAll(value: boolean | (string | number | boolean)[]) {
    if (adapter.isDisabled()) return;
    const selected = adapter.getSelected();
    const { allValidValues } = adapter.getDataInfo();
    adapter.onSelect(union(selected, allValidValues, !value));
  }
  function clear() {
    if (adapter.isDisabled()) return;
    adapter.moveTo(adapter.getDataInfo().allValidValues, 'source');
  }
  return { isChecked, isIndeterminate, getFilteredData, selectAll, clear };
}

export interface TransferItemAdapter {
  isSimple(): boolean;
  isDisabled(): boolean;
  getValue(): string;
  getType(): TransferDirection | undefined;
  moveTo(values: string[], target: TransferDirection): void;
  onSelect(values: string[]): void;
}

export function createTransferItemFoundation(adapter: TransferItemAdapter) {
  function click() {
    if (adapter.isSimple() && !adapter.isDisabled())
      adapter.moveTo([adapter.getValue()], adapter.getType() === 'target' ? 'source' : 'target');
  }
  const change = (value: unknown) => adapter.onSelect(value as string[]);
  const remove = () => adapter.moveTo([adapter.getValue()], 'source');
  return { click, change, remove };
}
