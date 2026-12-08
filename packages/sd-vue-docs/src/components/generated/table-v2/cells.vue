<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Tag, TableV2 } from '@sdata/web-vue';

  const data = [
    { id: '1', team: '设计', name: '王芳', projects: 3 },
    { id: '2', team: '设计', name: '陈雨', projects: 2 },
    { id: '3', team: '研发', name: '周敏', projects: 4 },
    { id: 'total', team: '项目合计', name: '', projects: 9 },
  ];
  const columns: TableV2Column<(typeof data)[number]>[] = [
    {
      accessorKey: 'team',
      header: '团队',
      spanRows: true,
      spanColumns: ({ row }) => (row.original.id === 'total' ? 2 : 1),
    },
    { accessorKey: 'name', header: '姓名' },
    {
      accessorKey: 'projects',
      header: '项目',
      meta: { align: 'right' },
      cell: ({ getValue }) =>
        createVNode(Tag, { size: 'small', color: 'blue', ellipsis: false }, () =>
          String(getValue()),
        ),
    },
  ];
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="id"
    :pagination="false"
    :bordered="{ cell: true }"
    :options="{ enableCellSelection: true }"
    aria-label="成员项目选区"
  />
</template>
