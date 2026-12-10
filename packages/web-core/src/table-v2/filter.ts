import type { RowData } from '@tanstack/table-core';

import type { TableV2ColumnInstance } from './types.js';

import { tableV2Filter } from './foundation.js';

export function getTableV2FilterDraft<T extends RowData>(column: TableV2ColumnInstance<T>) {
  const value = column.getFilterValue();
  return Array.isArray(value) ? value : value == null ? [] : [value];
}

export function usesTableV2Facets<T extends RowData>(column: TableV2ColumnInstance<T>) {
  return (
    column.columnDef.meta?.filterOptions !== undefined ||
    column.columnDef.filterFn === tableV2Filter
  );
}

export function getTableV2FilterOptions<T extends RowData>(
  column: TableV2ColumnInstance<T>,
  search: string,
  emptyLabel: string,
) {
  const query = search.trim().toLowerCase();
  const configured = column.columnDef.meta?.filterOptions;
  if (configured)
    return configured
      .map((option, id) => ({ ...option, id }))
      .filter(({ label }) => label.toLowerCase().includes(query));
  const values = new Set([
    ...column.getFacetedUniqueValues().keys(),
    ...getTableV2FilterDraft(column),
  ]);
  return Array.from(values, (value, id) => ({
    id,
    value,
    label: value == null || value === '' ? emptyLabel : String(value),
  })).filter(({ label }) => label.toLowerCase().includes(query));
}

export function toggleTableV2FilterValues(draft: unknown[], values: unknown[], checked: boolean) {
  const next = new Set(draft);
  for (const value of values) {
    if (checked) next.add(value);
    else next.delete(value);
  }
  return [...next];
}
