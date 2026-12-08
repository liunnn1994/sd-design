<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { shallowRef } from 'vue';

  import { TableV2 } from '@sdata/web-vue';

  const data = shallowRef([
    { id: 'review', name: '审查设计稿', owner: '王芳' },
    { id: 'header', name: '实现表头筛选', owner: '张晓' },
    { id: 'docs', name: '更新组件文档', owner: '李明' },
    { id: 'test', name: '回归测试', owner: '陈雨' },
  ]);
  const columns: TableV2Column<(typeof data.value)[number]>[] = [
    { accessorKey: 'name', header: '任务' },
    { accessorKey: 'owner', header: '负责人' },
  ];
  const draggable = { title: '排序', width: 64 };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :draggable="draggable"
    :pagination="false"
    row-key="id"
    aria-label="任务排序"
    @row-order-change="({ rows }) => (data = rows)"
  />
</template>
