/** @jsxImportSource react */
import type { TableV2Column, TableV2RowOrderChange } from '@sdata/web-react';

import { Tag, TableV2 } from '@sdata/web-react';
import { useState } from 'react';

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
    cell: ({ row, getValue }) => (
      <span style={{ marginInlineStart: row.depth * 16 }}>{String(getValue())}</span>
    ),
  },
  { accessorKey: 'team', header: '团队', spanRows: true },
  {
    accessorKey: 'status',
    header: '状态',
    enableColumnFilter: true,
    cell: ({ getValue }) => (
      <Tag size="small" color={getValue() === '已完成' ? 'green' : 'orange'}>
        {String(getValue())}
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
