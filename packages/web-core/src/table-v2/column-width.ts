/** Distribute space by weight and pass the excess from capped columns to the others. */
export function distributeColumnWidth(
  space: number,
  columns: readonly { weight: number; capacity: number }[],
) {
  const shares = columns.map(() => 0);
  let pool = columns.flatMap((column, index) =>
    column.capacity > 0 ? [{ ...column, index }] : [],
  );
  while (space > 0 && pool.length) {
    const weight = pool.reduce((sum, column) => sum + column.weight, 0);
    const share = (column: (typeof pool)[number]) =>
      space * (weight ? column.weight / weight : 1 / pool.length);
    const capped = pool.filter((column) => column.capacity < share(column));
    if (!capped.length) {
      for (const column of pool) shares[column.index] = share(column);
      break;
    }
    const cappedIndexes = new Set(capped.map((column) => column.index));
    for (const column of capped) {
      shares[column.index] = column.capacity;
      space -= column.capacity;
    }
    pool = pool.filter((column) => !cappedIndexes.has(column.index));
  }
  return shares;
}
