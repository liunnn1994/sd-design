<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Badge, TableV2 } from '@sdata/web-vue';

  const data = Array.from({ length: 12 }, (_, index) => ({
    id: index + 1,
    name: `迭代任务 ${index + 1}`,
    owner: index % 2 === 0 ? '张晓' : '王芳',
    cycle: '2026 年 12 月',
    status: '进行中',
  }));
  const columns: TableV2Column<(typeof data)[number]>[] = [
    { accessorKey: 'id', header: '编号', size: 76 },
    { accessorKey: 'name', header: '任务', minSize: 240 },
    { accessorKey: 'owner', header: '负责人', minSize: 200 },
    { accessorKey: 'cycle', header: '迭代', minSize: 260 },
    {
      accessorKey: 'status',
      header: '状态',
      size: 96,
      cell: ({ getValue }) =>
        createVNode(Badge, { status: 'processing', text: String(getValue()) }),
    },
  ];
  const options = { initialState: { columnPinning: { start: ['id'], end: ['status'] } } };
  const scroll = { x: 960, y: 208 };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    stripe
    :scroll="scroll"
    :pagination="false"
    aria-label="迭代任务"
  />
</template>
