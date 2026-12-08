<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Avatar, TableV2 } from '@sdata/web-vue';

  interface Task {
    id: string;
    name: string;
    owner: string;
    children?: Task[];
  }
  const data: Task[] = [
    {
      id: 'site',
      name: '文档站',
      owner: '张晓',
      children: [
        { id: 'catalog', name: '整理示例目录', owner: '张晓' },
        { id: 'review', name: '核对示例截图', owner: '王芳' },
      ],
    },
    { id: 'tokens', name: '主题维护', owner: '李明' },
  ];
  const columns: TableV2Column<Task>[] = [
    { accessorKey: 'name', header: '任务' },
    {
      accessorKey: 'owner',
      header: '负责人',
      cell: ({ row }) =>
        createVNode('span', { class: 'sd:inline-flex sd:items-center sd:gap-2' }, [
          createVNode(Avatar, { 'size': 24, 'aria-hidden': true }, () =>
            row.original.owner.slice(0, 1),
          ),
          row.original.owner,
        ]),
    },
  ];
  const options = { getSubRows: (row: Task) => row.children };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    expandable
    :pagination="false"
  />
</template>
