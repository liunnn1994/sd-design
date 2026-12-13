import type { Ref } from 'vue';
import { computed, reactive, shallowReactive, watch } from 'vue';

import { DEFAULT_FIELD_NAMES, syncOptionInfoMap } from '@sdata/web-core/select/options';

import type { FilterOption, SelectOption, SelectOptionInfo, SelectFieldNames } from '../interface';

import { getOptionInfos, getValidOptions, isValidOption } from '../utils';

export const useOptions = ({
  options,
  extraOptions,
  inputValue,
  filterOption,
  showExtraOptions,
  valueKey,
  fieldNames,
}: {
  options?: Ref<SelectOption[]> | undefined;
  extraOptions?: Ref<SelectOption[]> | undefined;
  inputValue?: Ref<string> | undefined;
  filterOption?: Ref<FilterOption> | undefined;
  showExtraOptions?: Ref<boolean> | undefined;
  valueKey?: Ref<string> | undefined;
  fieldNames?: Ref<SelectFieldNames | undefined> | undefined;
}) => {
  const mergedFieldNames = computed(() => ({
    ...DEFAULT_FIELD_NAMES,
    ...fieldNames?.value,
  }));

  const propOptionData = computed(() => {
    const optionInfoMap = new Map<string, SelectOptionInfo>();
    const optionInfos = getOptionInfos(options?.value ?? [], {
      valueKey: valueKey?.value ?? 'value',
      fieldNames: mergedFieldNames.value,
      origin: 'options',
      optionInfoMap,
    });

    return {
      optionInfos,
      optionInfoMap,
    };
  });

  const extraOptionData = computed(() => {
    const optionInfoMap = new Map<string, SelectOptionInfo>();

    const optionInfos = getOptionInfos(extraOptions?.value ?? [], {
      valueKey: valueKey?.value ?? 'value',
      fieldNames: mergedFieldNames.value,
      origin: 'extraOptions',
      optionInfoMap,
    });
    return {
      optionInfos,
      optionInfoMap,
    };
  });

  const optionInfoMap = shallowReactive(new Map<string, SelectOptionInfo>());

  watch(
    [propOptionData, extraOptionData],
    ([base, extra]) => {
      syncOptionInfoMap(optionInfoMap, base.optionInfoMap, extra.optionInfoMap);
      // Keep object values reactive for events without proxying every primitive option.
      for (const info of optionInfoMap.values()) {
        if (typeof info.value === 'object' || info.tagProps) {
          optionInfoMap.set(info.key, reactive(info));
        }
      }
    },
    { immediate: true },
  );

  const validOptions = computed(() => {
    const options = getValidOptions(propOptionData.value.optionInfos, {
      inputValue: inputValue?.value,
      filterOption: filterOption?.value,
    });
    if (showExtraOptions?.value ?? true) {
      const extra = getValidOptions(extraOptionData.value.optionInfos, {
        inputValue: inputValue?.value,
        filterOption: filterOption?.value,
      });
      for (const option of extra) options.push(option);
    }
    return options;
  });

  const validOptionInfos = computed(() =>
    Array.from(optionInfoMap.values()).filter((optionInfo) => {
      if (optionInfo.origin === 'extraOptions' && showExtraOptions?.value === false) {
        return false;
      }
      return isValidOption(optionInfo, {
        inputValue: inputValue?.value,
        filterOption: filterOption?.value,
      });
    }),
  );

  const enabledOptionKeys = computed(() =>
    validOptionInfos.value.filter((optionInfo) => !optionInfo.disabled).map((info) => info.key),
  );

  return {
    validOptions,
    optionInfoMap,
    validOptionInfos,
    enabledOptionKeys,
  };
};
