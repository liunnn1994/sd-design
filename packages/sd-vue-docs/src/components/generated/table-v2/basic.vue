<script setup lang="ts">
  import { createVNode } from 'vue';

  import { Tag, TableV2, createTableV2ColumnHelper } from '@sdata/web-vue';

  const data = [
    { id: '1', name: '王芳', team: '产品设计' },
    { id: '2', name: '张晓', team: '前端开发' },
  ];
  const column = createTableV2ColumnHelper<(typeof data)[number]>();
  const columns = column.columns([
    column.accessor('name', { header: '成员姓名与公开显示名称', size: 112 }),
    column.accessor('team', {
      header: '所属团队',
      cell: ({ getValue }) =>
        createVNode(Tag, { size: 'small', color: 'gray' }, () => String(getValue())),
    }),
  ]);
</script>

<template>
  <TableV2 :data="data" :columns="columns" row-key="id" :pagination="false" aria-label="团队成员" />
</template>
