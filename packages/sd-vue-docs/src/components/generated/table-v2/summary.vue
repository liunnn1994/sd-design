<script setup lang="ts">
  import type { TableV2Column, TableV2Props } from '@sdata/web-vue';

  import { shallowRef } from 'vue';

  import { Button, TableV2 } from '@sdata/web-vue';

  const data = [
    { team: '设计', planned: 18, actual: 16 },
    { team: '前端', planned: 24, actual: 20 },
    { team: '后端', planned: 30, actual: 28 },
    { team: '测试', planned: 12, actual: 10 },
    { team: '数据', planned: 16, actual: 14 },
    { team: '运维', planned: 10, actual: 7 },
    { team: '运营', planned: 10, actual: 9 },
  ];
  type Row = (typeof data)[number];

  const columns: TableV2Column<Row>[] = [
    { accessorKey: 'team', header: '团队' },
    { accessorKey: 'planned', header: '计划工时' },
    { accessorKey: 'actual', header: '实际工时' },
  ];
  const showHeader = shallowRef(true);
  const summary: NonNullable<Exclude<TableV2Props<Row>['summary'], boolean>> = ({ data }) => {
    const planned = data.reduce((total, row) => total + row.planned, 0);
    const actual = data.reduce((total, row) => total + row.actual, 0);
    return [{ team: '本周汇总', planned, actual }, { planned: `剩余 ${planned - actual} 小时` }];
  };
  const summarySpanMethod: NonNullable<TableV2Props<Row>['summarySpanMethod']> = ({
    column,
    rowIndex,
  }) => {
    if (rowIndex === 0 && column.id === 'team') return { rowspan: 2 };
    if (rowIndex === 1 && column.id === 'planned') return { colspan: 2 };
  };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="team"
    :pagination="false"
    :show-header="showHeader"
    sticky-header
    :scroll="{ minWidth: 480, maxHeight: 236 }"
    :summary="summary"
    :summary-span-method="summarySpanMethod"
    :get-header-props="
      (column) => (column.id === 'actual' ? { title: '各团队实际投入的工时' } : {})
    "
    :get-footer-props="(column) => (column.id === 'actual' ? { style: { fontWeight: 700 } } : {})"
    aria-label="自定义工时总结"
  >
    <template #toolbar>
      <Button size="small" :aria-pressed="!showHeader" @click="showHeader = !showHeader"
        >隐藏表头</Button
      >
    </template>
    <template #summaryCell="{ record, column }">
      {{ record[column.id] }}{{ typeof record[column.id] === 'number' ? ' 小时' : '' }}
    </template>
  </TableV2>
</template>
