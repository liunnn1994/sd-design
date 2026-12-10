<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { Tag, TableV2 } from '@sdata/web-vue';

  const data = [
    { id: '1', team: '设计', name: '王芳', projects: 3 },
    { id: '2', team: '设计', name: '陈雨', projects: 2 },
    { id: '3', team: '研发', name: '周敏', projects: 4 },
    { id: '4', team: '研发', name: '张晓', projects: 3 },
    { id: '5', team: '测试', name: '李明', projects: 2 },
    { id: '6', team: '测试', name: '许晴', projects: 4 },
    { id: 'total', team: '项目合计', name: '', projects: 18 },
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
      cell: ({ getValue }) => (
        <Tag size="small" color="blue" ellipsis={false}>
          {{ default: () => String(getValue()) }}
        </Tag>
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
