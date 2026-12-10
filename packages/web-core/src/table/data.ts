import { isNull, isNumber, isUndefined } from '../_utils/is.js';

export function summarizeTableValues<T>(rows: readonly T[], getValue: (row: T) => unknown) {
  let count = 0;
  for (const row of rows) {
    const value = getValue(row);
    if (isNumber(value)) count += value;
    else if (!isUndefined(value) && !isNull(value)) return '';
  }
  return count;
}
