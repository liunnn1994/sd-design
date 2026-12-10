<script setup lang="tsx">
  import type { TableV2Column, TableV2RowOrderChange } from '@sdata/web-vue';

  import { shallowRef, useTemplateRef } from 'vue';

  import { Button, Tag, TableV2 } from '@sdata/web-vue';

  const statuses = ['待处理', '已完成', '处理中', '受阻'] as const;
  const statusColors = { 待处理: 'gray', 已完成: 'green', 处理中: 'blue', 受阻: 'red' } as const;
  interface Ticket {
    id: number;
    name: string;
    team: string;
    status: (typeof statuses)[number];
    children?: Ticket[];
  }
  const categories = [
    { name: '订单退款', team: '支付保障' },
    { name: '库存告警', team: '商品运营' },
    { name: '账号申诉', team: '用户支持' },
    { name: '账单核对', team: '支付保障' },
    { name: '物流跟踪', team: '履约服务' },
    { name: '权限申请', team: '用户支持' },
  ];
  const steps = ['受理', '核实记录', '联系客户', '登记结果'];
  function ticket(id: number): Ticket {
    const topic = categories[Math.floor((id - 1) / 4) % categories.length]!;
    return {
      id,
      name: `${topic.name} · ${steps[(id - 1) % steps.length]}`,
      team: topic.team,
      status: statuses[(id - 1) % statuses.length]!,
    };
  }
  const initial: Ticket[] = Array.from({ length: 2500 }, (_, index) => {
    const firstId = index * 4 + 1;
    const parent = ticket(firstId);
    return {
      ...parent,
      children: Array.from({ length: 3 }, (_, childIndex) => ({
        ...ticket(firstId + childIndex + 1),
        team: parent.team,
      })),
    };
  });
  const data = shallowRef(initial);
  function reorder({ rows, parent }: TableV2RowOrderChange<Ticket>) {
    data.value = parent
      ? data.value.map((row) => (row.id === parent.id ? { ...row, children: rows } : row))
      : rows;
  }
  const columns: TableV2Column<Ticket>[] = [
    { accessorKey: 'id', header: '编号', size: 104, enableSorting: true },
    {
      accessorKey: 'name',
      header: '工单名称',
      minSize: 180,
      meta: { ellipsis: true, tooltip: true },
      spanColumns: ({ row, table }) => {
        const visible = table.getCenterVisibleLeafColumns();
        const index = visible.findIndex(({ id }) => id === 'name');
        return row.subRows.length && visible[index + 1]?.id === 'team' ? 2 : 1;
      },
      cell: ({ row, getValue }) => (
        <span style={{ marginInlineStart: `${row.depth * 16}px` }}>{String(getValue())}</span>
      ),
    },
    { accessorKey: 'team', header: '团队', spanRows: true },
    {
      accessorKey: 'status',
      header: '状态',
      enableColumnFilter: true,
      cell: ({ row }) => (
        <Tag
          size="small"
          ellipsis={false}
          style={{ color: 'var(--sd-color-text-1)' }}
          color={statusColors[row.original.status]}
        >
          {{ default: () => row.original.status }}
        </Tag>
      ),
    },
  ];
  const options = {
    getSubRows: (row: Ticket) => row.children,
    initialState: { expanded: true as const },
    autoResetExpanded: false,
    enableCellSelection: true,
    filterFromLeafRows: true,
  };
  const virtualListProps = { itemSize: 40, overscan: 5 };
  const scroll = { y: 320 };
  const virtualTable = useTemplateRef('virtualTable');
</script>

<template>
  <TableV2
    ref="virtualTable"
    :data="data"
    :columns="columns"
    row-key="id"
    :options="options"
    expandable
    row-selection
    column-resizable
    column-draggable
    draggable
    size="medium"
    stripe
    :virtual-list-props="virtualListProps"
    :scroll="scroll"
    :pagination="false"
    aria-label="万行工单"
    @row-order-change="reorder"
  >
    <template #toolbar>
      <Button @click="virtualTable?.scrollIntoView({ key: 8000, align: 'start' })"
        >跳至工单 8000</Button
      >
    </template>
  </TableV2>
</template>
