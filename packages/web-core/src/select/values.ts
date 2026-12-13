import type { SelectModelValue, SelectOptionValue, OptionValueWithKey } from './types.js';

import { isArray, isBoolean, isNumber, isString } from '../_utils/is.js';
import { getKeyFromValue } from './options.js';
export function getValueObjects(
  mergedValue: SelectModelValue,
  valueKey: string,
): OptionValueWithKey[] {
  const result: OptionValueWithKey[] = [];
  const append = (value: SelectOptionValue) => {
    result.push({ value, key: getKeyFromValue(value, valueKey) });
  };

  if (isArray(mergedValue)) {
    for (const value of mergedValue) append(value);
  } else if (
    mergedValue ||
    isNumber(mergedValue) ||
    isString(mergedValue) ||
    isBoolean(mergedValue)
  ) {
    append(mergedValue);
  }

  return result;
}
export function hasExtraValueChanges(
  next: OptionValueWithKey[],
  current: OptionValueWithKey[],
  unwrap: (value: unknown) => unknown,
) {
  if (next.length !== current.length) return true;
  for (let index = 0; index < next.length; index++) {
    if (
      next[index].key !== current[index]?.key ||
      unwrap(next[index].value) !== unwrap(current[index]?.value)
    )
      return true;
  }
  return false;
}
