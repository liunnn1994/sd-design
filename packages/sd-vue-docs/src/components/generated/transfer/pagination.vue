<script setup lang="ts">
  import type { TableOptions } from '@sdata/web-vue';
  const data = Array.from({ length: 24 }, (_, index) => ({
    value: `option${index + 1}`,
    label: `选项 ${index + 1}`,
  }));
  const columns = [{ header: '选项', accessorKey: 'label' }];
  function tableOptions(
    selectedKeys: readonly string[],
    onSelect: ((keys: string[]) => void) | undefined,
  ): TableOptions<(typeof data)[number]> {
    const rowSelection = Object.fromEntries(selectedKeys.map((key) => [key, true as const]));
    return {
      initialState: { pagination: { pageIndex: 0, pageSize: 5 } },
      autoResetPageIndex: false,
      state: { rowSelection },
      onRowSelectionChange(updater) {
        const next = typeof updater === 'function' ? updater(rowSelection) : updater;
        onSelect?.(Object.keys(next).filter((key) => next[key]));
      },
    };
  }
</script>

<template>
  <sd-transfer :data="data" :default-value="['option1', 'option3', 'option5']">
    <template #source="{ data: items, selectedKeys, onSelect }">
      <sd-table
        row-key="value"
        :columns="columns"
        :data="items"
        :pagination="{ simple: true }"
        :row-selection="{ type: 'checkbox', showCheckedAll: true }"
        :options="tableOptions(selectedKeys ?? [], onSelect)"
      />
    </template>
    <template #target="{ data: items, selectedKeys, onSelect }">
      <sd-table
        row-key="value"
        :columns="columns"
        :data="items"
        :pagination="{ simple: true }"
        :row-selection="{ type: 'checkbox', showCheckedAll: true }"
        :options="tableOptions(selectedKeys ?? [], onSelect)"
      />
    </template>
  </sd-transfer>
</template>
