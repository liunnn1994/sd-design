<script setup lang="ts">
  import type { TableV2Column, TableV2RowOrderChange } from '@sdata/web-vue';

  import { createVNode, shallowRef } from 'vue';

  import { Tag, TableV2 } from '@sdata/web-vue';

  interface Ticket {
    id: number;
    name: string;
    team: string;
    status: string;
    children?: Ticket[];
  }
  function ticket(id: number): Ticket {
    return {
      id,
      name: `工单 ${id}`,
      team: id % 8 < 4 ? '产品' : '研发',
      status: id % 2 === 0 ? '已完成' : '待处理',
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
      spanColumns: ({ row, table }) => {
        const visible = table.getCenterVisibleLeafColumns();
        const index = visible.findIndex(({ id }) => id === 'name');
        return row.subRows.length && visible[index + 1]?.id === 'team' ? 2 : 1;
      },
      cell: ({ row, getValue }) =>
        createVNode(
          'span',
          { style: { marginInlineStart: `${row.depth * 16}px` } },
          String(getValue()),
        ),
    },
    { accessorKey: 'team', header: '团队', spanRows: true },
    {
      accessorKey: 'status',
      header: '状态',
      enableColumnFilter: true,
      cell: ({ getValue }) =>
        createVNode(
          Tag,
          { size: 'small', color: getValue() === '已完成' ? 'green' : 'orange' },
          () => String(getValue()),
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
</script>

<template>
  <TableV2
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
  />
</template>
