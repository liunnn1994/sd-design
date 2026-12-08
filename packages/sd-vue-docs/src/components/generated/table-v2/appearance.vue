<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { shallowRef } from 'vue';
  const loading = shallowRef(false);
  import { createVNode } from 'vue';

  import { Tag, TableV2, Button } from '@sdata/web-vue';

  const data = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
  ];
  type Row = (typeof data)[number];
  const columns: TableV2Column<Row>[] = [
    {
      accessorKey: 'name',
      header: '姓名',
      size: 96,
      meta: { align: 'center' },
      cell: ({ getValue }) =>
        createVNode(Tag, { size: 'small', color: 'gray' }, () => String(getValue())),
    },
    { accessorKey: 'team', header: '项目成员的所属团队', size: 110, meta: { headerWrap: true } },
    {
      accessorFn: (row) =>
        `${row.name}参与了 ${row.projects} 个项目。本季度的项目进度以项目看板为准。`,
      id: 'summary',
      header: '说明',
      meta: { ellipsis: true },
    },
  ];
  const bordered = { wrapper: true, cell: true };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    size="small"
    stripe
    column-resizable
    :bordered="bordered"
    :loading="loading"
    :hoverable="false"
    :pagination="false"
  >
    <template #toolbar>
      <Button size="small" @click="loading = !loading">{{
        loading ? '结束加载' : '显示加载'
      }}</Button>
    </template>
  </TableV2>
</template>
