import type { RowData } from '@tanstack/table-core';

import type { TableColumnInstance } from './types.js';

import { tableFilter } from './foundation.js';

export function getTableFilterDraft<T extends RowData>(column: TableColumnInstance<T>) {
  const value = column.getFilterValue();
  return Array.isArray(value) ? value : value == null ? [] : [value];
}

export function usesTableFacets<T extends RowData>(column: TableColumnInstance<T>) {
  return (
    column.columnDef.meta?.filterOptions !== undefined || column.columnDef.filterFn === tableFilter
  );
}

export function getTableFilterOptions<T extends RowData>(
  column: TableColumnInstance<T>,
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
    ...getTableFilterDraft(column),
  ]);
  return Array.from(values, (value, id) => ({
    id,
    value,
    label: value == null || value === '' ? emptyLabel : String(value),
  })).filter(({ label }) => label.toLowerCase().includes(query));
}

export function toggleTableFilterValues(draft: unknown[], values: unknown[], checked: boolean) {
  const next = new Set(draft);
  for (const value of values) {
    if (checked) next.add(value);
    else next.delete(value);
  }
  return [...next];
}
