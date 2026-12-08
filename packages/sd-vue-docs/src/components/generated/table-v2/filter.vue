<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { NumberFlow, Checkbox, Input, TableV2 } from '@sdata/web-vue';

  const data = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
  ];
  type Row = (typeof data)[number];
  const columns: TableV2Column<Row>[] = [
    { accessorKey: 'name', header: '姓名' },
    { accessorKey: 'team', header: '团队' },
    {
      accessorKey: 'projects',
      header: '项目数量',
      enableColumnFilter: true,
      filterFn: 'inNumberRange',
      cell: ({ getValue }) => createVNode(NumberFlow, { value: Number(getValue()) }),
    },
  ];
</script>

<template>
  <TableV2 :data="data" :columns="columns" :pagination="false">
    <template #toolbar="{ table }">
      <div class="sd:w-full sd:max-w-72">
        <Input
          :input-attrs="{ 'aria-label': '全表搜索' }"
          placeholder="搜索姓名或团队"
          allow-clear
          :model-value="table.atoms.globalFilter.get() ?? ''"
          @update:model-value="table.setGlobalFilter"
        />
      </div>
    </template>
    <template #filter="{ column }">
      <div class="sd:p-3">
        <Checkbox
          :model-value="column.getIsFiltered()"
          @change="(checked) => column.setFilterValue(checked ? [3, undefined] : undefined)"
        >
          至少 3 个项目
        </Checkbox>
      </div>
    </template>
    <template #empty>没有匹配的成员</template>
  </TableV2>
</template>
