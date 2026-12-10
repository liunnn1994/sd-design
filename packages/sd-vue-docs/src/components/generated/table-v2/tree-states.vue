<script setup lang="ts">
  import type { TableV2Column, TableV2Options, TableV2Props } from '@sdata/web-vue';

  import { shallowRef } from 'vue';

  import { Button, TableV2 } from '@sdata/web-vue';
  import { IconDown, IconRight } from '@sdata/web-vue/es/icon/index.js';

  interface Task {
    id: string;
    name: string;
    leaf?: boolean;
    children?: Task[];
  }

  const data: Task[] = [
    { id: 'frontend', name: '前端交付', children: [{ id: 'docs', name: '组件文档', leaf: true }] },
    { id: 'backend', name: '后端交付' },
    {
      id: 'mobile',
      name: '移动端验收',
      children: [
        { id: 'android', name: 'Android 回归', leaf: true },
        { id: 'ios', name: 'iOS 回归', leaf: true },
      ],
    },
    { id: 'release', name: '发布清单', leaf: true },
    { id: 'support', name: '售后交接' },
  ];
  const columns: TableV2Column<Task>[] = [{ accessorKey: 'name', header: '任务' }];
  const options: TableV2Options<Task> = { getSubRows: (row) => row.children };
  const hideEmpty = shallowRef(false);
  const loadMore: NonNullable<TableV2Props<Task>['loadMore']> = (_row, done) => done([]);
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    :load-more="loadMore"
    :is-leaf="(row) => row.leaf === true"
    :indent-size="28"
    show-empty-tree
    :hide-expand-button-on-empty="hideEmpty"
    :pagination="false"
    aria-label="空子树示例"
  >
    <template #toolbar>
      <Button size="small" :aria-pressed="hideEmpty" @click="hideEmpty = !hideEmpty">
        隐藏空子树按钮
      </Button>
    </template>
    <template #expandIcon="{ expanded }">
      <IconDown v-if="expanded" aria-hidden="true" />
      <IconRight v-else aria-hidden="true" />
    </template>
    <template #empty>没有子任务</template>
  </TableV2>
</template>
