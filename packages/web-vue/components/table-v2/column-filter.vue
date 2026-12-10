<script setup lang="ts" generic="T extends RowData">
  import type { TableV2ColumnInstance } from '@sdata/web-core/table-v2/types';
  import type { RowData } from '@tanstack/vue-table';

  import { computed, nextTick, shallowRef, useTemplateRef } from 'vue';

  import {
    getTableV2FilterDraft,
    getTableV2FilterOptions,
    toggleTableV2FilterValues,
    usesTableV2Facets,
  } from '@sdata/web-core/table-v2/filter';
  import { getTableV2HeaderText } from '@sdata/web-core/table-v2/foundation';

  import Button from '../button';
  import Checkbox from '../checkbox';
  import { PerformantEllipsis } from '../ellipsis';
  import IconFilter from '../icon/icon-filter';
  import IconSearch from '../icon/icon-search';
  import Input from '../input';
  import { useI18n } from '../locale';
  import Radio, { RadioGroup } from '../radio';
  import Trigger from '../trigger';

  const { column, prefix } = defineProps<{ column: TableV2ColumnInstance<T>; prefix: string }>();
  const slots = defineSlots<{ default?: () => unknown; icon?: () => unknown }>();
  const { t } = useI18n();
  const button = useTemplateRef('button');
  const input = useTemplateRef('input');
  const open = shallowRef(false);
  const search = shallowRef('');
  const draft = shallowRef<unknown[]>([]);
  const label = computed(() => `Filter ${getTableV2HeaderText(column)}`);
  const multiple = computed(() => column.columnDef.meta?.filterMultiple ?? true);
  const facets = computed(() => usesTableV2Facets(column));
  const choices = computed(() =>
    facets.value ? getTableV2FilterOptions(column, search.value, t('table.filterEmptyValue')) : [],
  );
  const values = computed(() => choices.value.map((option) => option.value));
  const tally = computed(() => values.value.filter((value) => draft.value.includes(value)).length);
  const searchLabel = computed(() =>
    facets.value ? t('table.filterSearch') : getTableV2HeaderText(column),
  );
  function toggle(items: unknown[], checked: boolean) {
    draft.value = toggleTableV2FilterValues(draft.value, items, checked);
  }
  function setOpen(visible: boolean) {
    if (visible && !slots.default) {
      search.value = facets.value ? '' : String(column.getFilterValue() ?? '');
      draft.value = getTableV2FilterDraft(column);
    }
    open.value = visible;
  }
  function focusInput() {
    if (open.value) void nextTick(() => input.value?.focus());
  }
  function commit(reset = false) {
    column.setFilterValue(reset ? undefined : facets.value ? draft.value : search.value);
    close();
  }
  function close() {
    setOpen(false);
    button.value?.focus();
  }
</script>

<template>
  <Trigger
    trigger="click"
    position="br"
    :popup-offset="6"
    esc-to-close
    aria-has-popup="dialog"
    :popup-visible="open"
    @popup-visible-change="setOpen"
    @show="focusInput"
  >
    <button
      ref="button"
      type="button"
      :aria-label="label"
      :class="[
        `${prefix}-filters`,
        `${prefix}-v2-filter-button`,
        column.getIsFiltered() && `${prefix}-filters-active`,
        open && `${prefix}-filters-open`,
      ]"
    >
      <slot name="icon"><IconFilter aria-hidden="true" /></slot>
    </button>
    <template #content>
      <div
        role="dialog"
        :aria-label="label"
        :class="`${prefix}-v2-filter-panel`"
        @keydown.esc.stop="close"
      >
        <slot>
          <div :class="`${prefix}-v2-filter-search`">
            <Input
              ref="input"
              v-model="search"
              size="small"
              allow-clear
              :placeholder="searchLabel"
              :input-attrs="{ 'aria-label': searchLabel }"
              @press-enter="!facets && commit()"
            >
              <template #prefix><IconSearch /></template>
            </Input>
          </div>
          <template v-if="facets">
            <div v-if="multiple" :class="`${prefix}-v2-filter-all`">
              <Checkbox
                uninject-group-context
                :disabled="!values.length"
                :model-value="tally > 0 && tally === values.length"
                :indeterminate="tally > 0 && tally < values.length"
                @change="(value) => toggle(values, value === true)"
              >
                {{ t('table.filterSelectAll') }}
              </Checkbox>
            </div>
            <ul v-if="multiple || !choices.length" :class="`${prefix}-v2-filter-options`">
              <li v-for="option in choices" :key="option.id">
                <Checkbox
                  uninject-group-context
                  :model-value="draft.includes(option.value)"
                  @change="(checked) => toggle([option.value], checked === true)"
                >
                  <PerformantEllipsis>{{ option.label }}</PerformantEllipsis>
                </Checkbox>
              </li>
              <li v-if="!choices.length" :class="`${prefix}-v2-filter-empty`">
                {{ t('table.filterNoMatches') }}
              </li>
            </ul>
            <RadioGroup
              v-else
              :aria-label="label"
              direction="vertical"
              :class="`${prefix}-v2-filter-options`"
              :model-value="choices.find((option) => draft.includes(option.value))?.id ?? -1"
              @change="
                (id) => {
                  const choice = choices.find((option) => option.id === id);
                  if (choice) draft = [choice.value];
                }
              "
            >
              <Radio v-for="option in choices" :key="option.id" :value="option.id">
                <PerformantEllipsis>{{ option.label }}</PerformantEllipsis>
              </Radio>
            </RadioGroup>
          </template>
          <div :class="`${prefix}-v2-filter-actions`">
            <Button
              size="mini"
              type="text"
              :disabled="!column.getIsFiltered() && !(facets ? draft.length : search)"
              @click="commit(true)"
              >{{ t('table.resetText') }}</Button
            >
            <Button size="mini" type="primary" @click="commit()">{{ t('table.okText') }}</Button>
          </div>
        </slot>
      </div>
    </template>
  </Trigger>
</template>
