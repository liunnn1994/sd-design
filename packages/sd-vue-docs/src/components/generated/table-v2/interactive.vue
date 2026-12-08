<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Tag, Button, TableV2 } from '@sdata/web-vue';

  const data = [
    { id: '1', name: '王芳', team: '设计', projects: 3 },
    { id: '2', name: '张晓', team: '研发', projects: 1 },
    { id: '3', name: '李明', team: '研发', projects: 2 },
  ];
  const columns: TableV2Column<(typeof data)[number]>[] = [
    { accessorKey: 'name', header: '姓名', enableSorting: true },
    {
      accessorKey: 'team',
      header: '团队',
      enableColumnFilter: true,
      cell: ({ getValue }) =>
        createVNode(Tag, { size: 'small', color: 'blue' }, () => String(getValue())),
    },
    {
      accessorKey: 'projects',
      header: '项目数量',
      enableSorting: true,
      meta: { align: 'right' },
      cell: ({ getValue }) => createVNode('strong', null, `${getValue()} 个`),
    },
  ];
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="id"
    row-selection
    stripe
    column-resizable
    :pagination="false"
    aria-label="项目分配"
  >
    <template #toolbar="{ table }">
      <Button size="small" @click="table.getColumn('team')?.toggleVisibility()">
        切换团队列
      </Button>
    </template>
    <template #expandedRow="{ row }"> {{ row.name }}负责 {{ row.projects }} 个项目。 </template>
  </TableV2>
</template>
