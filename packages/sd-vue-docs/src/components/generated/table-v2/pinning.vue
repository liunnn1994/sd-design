<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { Badge, TableV2 } from '@sdata/web-vue';

  const data = [
    {
      id: 1,
      name: '购物车筛选',
      owner: '张晓',
      cycle: '结算体验',
      status: '进行中',
      tone: 'processing',
    },
    {
      id: 2,
      name: '退款流程验收',
      owner: '周敏',
      cycle: '售后体验',
      status: '待验收',
      tone: 'warning',
    },
    {
      id: 3,
      name: '移动端导航',
      owner: '王芳',
      cycle: '移动体验',
      status: '已完成',
      tone: 'success',
    },
    {
      id: 4,
      name: '对账单导出',
      owner: '李明',
      cycle: '财务后台',
      status: '进行中',
      tone: 'processing',
    },
    {
      id: 5,
      name: '异常支付提醒',
      owner: '陈雨',
      cycle: '结算体验',
      status: '待验收',
      tone: 'warning',
    },
    {
      id: 6,
      name: '收货地址管理',
      owner: '张晓',
      cycle: '结算体验',
      status: '已完成',
      tone: 'success',
    },
    {
      id: 7,
      name: '物流查询',
      owner: '赵宁',
      cycle: '售后体验',
      status: '进行中',
      tone: 'processing',
    },
    {
      id: 8,
      name: '评价入口',
      owner: '许晴',
      cycle: '售后体验',
      status: '待验收',
      tone: 'warning',
    },
    {
      id: 9,
      name: '账单搜索',
      owner: '李明',
      cycle: '财务后台',
      status: '已完成',
      tone: 'success',
    },
    {
      id: 10,
      name: '消息设置',
      owner: '陈雨',
      cycle: '移动体验',
      status: '进行中',
      tone: 'processing',
    },
    {
      id: 11,
      name: '退货运费提示',
      owner: '王芳',
      cycle: '售后体验',
      status: '待验收',
      tone: 'warning',
    },
    {
      id: 12,
      name: '优惠券列表',
      owner: '许晴',
      cycle: '移动体验',
      status: '已完成',
      tone: 'success',
    },
  ];
  const columns: TableV2Column<(typeof data)[number]>[] = [
    { accessorKey: 'id', header: '编号', size: 76 },
    { accessorKey: 'name', header: '任务', minSize: 240 },
    { accessorKey: 'owner', header: '负责人', minSize: 200 },
    { accessorKey: 'cycle', header: '工作流', minSize: 260 },
    {
      accessorKey: 'status',
      header: '状态',
      size: 96,
      cell: ({ row, getValue }) => (
        <Badge
          status={row.original.tone as 'processing' | 'warning' | 'success'}
          text={String(getValue())}
        />
      ),
    },
  ];
  const options = { initialState: { columnPinning: { start: ['id'], end: ['status'] } } };
  const scroll = { x: 960, y: 208 };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    stripe
    :scroll="scroll"
    :pagination="false"
    aria-label="迭代任务"
  />
</template>
