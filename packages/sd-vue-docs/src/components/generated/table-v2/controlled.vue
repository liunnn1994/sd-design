<script setup lang="tsx">
  import type { TableV2Column, TableV2Options } from '@sdata/web-vue';

  import { computed, shallowRef } from 'vue';

  import { NumberFlow, TableV2 } from '@sdata/web-vue';

  const data = [
    { id: 'a', name: '产品设计', members: 5, projects: 3 },
    { id: 'b', name: '前端开发', members: 8, projects: 4 },
    { id: 'c', name: '后端开发', members: 7, projects: 4 },
    { id: 'd', name: '数据平台', members: 9, projects: 5 },
    { id: 'e', name: '基础设施', members: 6, projects: 3 },
    { id: 'f', name: '质量保障', members: 8, projects: 6 },
    { id: 'g', name: '客户成功', members: 5, projects: 5 },
    { id: 'h', name: '安全合规', members: 4, projects: 2 },
    { id: 'i', name: '商业分析', members: 6, projects: 3 },
    { id: 'j', name: '交付服务', members: 7, projects: 4 },
    { id: 'k', name: '技术支持', members: 4, projects: 2 },
    { id: 'l', name: '用户研究', members: 4, projects: 3 },
    { id: 'm', name: '内容运营', members: 6, projects: 5 },
    { id: 'n', name: '开发者体验', members: 5, projects: 3 },
  ];
  type Row = (typeof data)[number];

  const columns: TableV2Column<Row>[] = [
    { accessorKey: 'name', header: '团队', size: 120, footer: '全部团队' },
    {
      id: 'details',
      header: '团队统计',
      columns: [
        {
          accessorKey: 'members',
          header: '成员数量',
          cell: ({ getValue }) => <NumberFlow value={Number(getValue())} />,
          size: 240,
          footer: () => String(data.reduce((total, row) => total + row.members, 0)),
        },
        {
          accessorKey: 'projects',
          header: '项目数量',
          size: 240,
          footer: () => String(data.reduce((total, row) => total + row.projects, 0)),
        },
      ],
    },
  ];
  const page = shallowRef({ pageIndex: 0, pageSize: 5 });
  const options = computed<TableV2Options<Row>>(() => ({
    initialState: { columnPinning: { start: ['name'], end: [] } },
    state: { pagination: page.value },
    onPaginationChange: (update) => {
      page.value = typeof update === 'function' ? update(page.value) : update;
    },
  }));
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    :scroll="{ y: 244 }"
    aria-label="团队统计"
  />
</template>
