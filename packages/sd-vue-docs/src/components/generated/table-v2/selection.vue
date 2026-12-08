<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Tag, TableV2, Button } from '@sdata/web-vue';

  const data = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
  ];
  type Row = (typeof data)[number];
  const columns: TableV2Column<Row>[] = [
    { accessorKey: 'name', header: '姓名' },
    {
      accessorKey: 'team',
      header: '团队',
      cell: ({ getValue }) =>
        createVNode(Tag, { size: 'small', color: 'gray' }, () => String(getValue())),
    },
  ];
  const options = { enableRowSelection: (row: { original: Row }) => row.original.team === '研发' };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    row-selection="radio"
    :pagination="false"
  >
    <template #toolbar="{ table }">
      <div class="sd:flex sd:flex-wrap sd:items-center sd:gap-3">
        <Button size="small" @click="table.resetRowSelection()">清空</Button>
        <span aria-live="polite"
          >当前选择：{{ table.getSelectedRowModel().flatRows[0]?.original.name ?? '未选择' }}</span
        >
      </div>
    </template>
  </TableV2>
</template>
