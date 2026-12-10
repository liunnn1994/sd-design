/** @jsxImportSource react */
import type { TableV2Column, TableV2RowOrderChange } from '@sdata/web-react';
import type { ComponentRef } from 'react';

import { Button, Tag, TableV2 } from '@sdata/web-react';
import { useRef, useState } from 'react';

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
      <span style={{ marginInlineStart: row.depth * 16 }}>{String(getValue())}</span>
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
        {row.original.status}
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

export default function Example() {
  const virtualTable = useRef<ComponentRef<typeof TableV2<Ticket>>>(null);
  const [data, setData] = useState(initial);
  function reorder({ rows, parent }: TableV2RowOrderChange<Ticket>) {
    setData((current) =>
      parent
        ? current.map((row) => (row.id === parent.id ? { ...row, children: rows } : row))
        : rows,
    );
  }
  return (
    <TableV2
      ref={virtualTable}
      renderToolbar={() => (
        <Button onClick={() => virtualTable.current?.scrollIntoView({ key: 8000, align: 'start' })}>
          跳至工单 8000
        </Button>
      )}
      data={data}
      columns={columns}
      rowKey="id"
      options={options}
      expandable
      rowSelection
      columnResizable
      columnDraggable
      draggable
      size="medium"
      stripe
      virtualListProps={virtualListProps}
      scroll={scroll}
      pagination={false}
      ariaLabel="万行工单"
      onRowOrderChange={reorder}
    />
  );
}
