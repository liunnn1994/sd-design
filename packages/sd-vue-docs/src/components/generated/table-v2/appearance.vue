<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { shallowRef } from 'vue';

  import { Tag, TableV2, Button } from '@sdata/web-vue';

  const loading = shallowRef(false);
  const data = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
    { id: 'd', name: '陈雨', team: '设计', projects: 2 },
    { id: 'e', name: '周敏', team: '测试', projects: 3 },
    { id: 'f', name: '赵宁', team: '研发', projects: 4 },
    { id: 'g', name: '许晴', team: '测试', projects: 6 },
  ];
  type Row = (typeof data)[number];
  const columns: TableV2Column<Row>[] = [
    {
      accessorKey: 'name',
      header: '姓名',
      size: 96,
      meta: { align: 'center' },
      cell: ({ getValue }) => (
        <Tag size="small" color="gray">
          {{ default: () => String(getValue()) }}
        </Tag>
      ),
    },
    { accessorKey: 'team', header: '项目成员的所属团队', size: 110, meta: { headerWrap: true } },
    {
      accessorFn: (row) =>
        `${row.name}负责 ${row.projects} 个项目，${row.team === '设计' ? '交付前需与研发确认交互细节及全部设计稿的审核状态。' : row.team === '研发' ? '每次上线前复查接口兼容性与自动化回归结果。' : '发布前执行冒烟测试、复核已知问题并记录验收结论。'}`,
      id: 'summary',
      header: '说明',
      meta: { ellipsis: true, tooltip: true },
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
    :loading="loading ? { tip: '正在加载' } : false"
    :spin-props="{ size: 20, tip: '正在读取项目成员' }"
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
