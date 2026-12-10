<script setup lang="tsx">
  import type { TableV2Column, TableV2Props } from '@sdata/web-vue';

  import { TableV2 } from '@sdata/web-vue';

  interface Row {
    id: number;
    name: string;
    hours?: number;
  }

  const data: Row[] = [
    { id: 1, name: '网站改版' },
    { id: 2, name: '内容巡检', hours: 2 },
    { id: 6, name: '素材归档', hours: 1 },
    { id: 3, name: '发布复盘', hours: 4 },
    { id: 7, name: '埋点校验', hours: 2 },
    { id: 8, name: '文案核对', hours: 3 },
    { id: 9, name: '反馈整理', hours: 1 },
  ];
  const subtasks: Row[] = [
    { id: 4, name: '页面设计', hours: 3 },
    { id: 5, name: '上线验收', hours: 2 },
  ];
  const columns: TableV2Column<Row>[] = [
    {
      accessorKey: 'name',
      header: '任务',
      minSize: 110,
      cell: ({ row }) => (
        <span style={{ paddingInlineStart: `${row.depth * 16}px` }}>{row.original.name}</span>
      ),
      enableColumnFilter: true,
      meta: {
        filterMultiple: false,
        filterOptions: data.map(({ name }) => ({ label: name, value: name })),
      },
    },
    { accessorKey: 'hours', header: '工时（h）', size: 100, meta: { align: 'right' } },
  ];
  const loadMore: NonNullable<TableV2Props<Row>['loadMore']> = (_row, done) => {
    setTimeout(() => done(subtasks), 300);
  };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="id"
    :options="{
      initialState: { pagination: { pageIndex: 0, pageSize: 3 } },
      paginateExpandedRows: false,
    }"
    :pagination="{ showPageSize: false, showTotal: false }"
    :expandable="{ title: '子任务', width: 76 }"
    filter-icon-align-left
    :load-more="loadMore"
    :is-leaf="(row) => row.id !== 1"
    :get-footer-props="() => ({ style: { fontWeight: 600 } })"
    summary
    summary-text="总工时"
    aria-label="项目工时"
  >
    <template #summaryCell="{ record, column }">
      <span :style="{ marginInlineStart: column.id === 'hours' ? 'auto' : undefined }">
        {{ record[column.id] }}
      </span>
    </template>
  </TableV2>
</template>
