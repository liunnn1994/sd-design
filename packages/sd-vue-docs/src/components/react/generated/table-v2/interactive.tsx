/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Tag, Button, TableV2 } from '@sdata/web-react';

const data = [
  { id: '1', name: '王芳', team: '设计', projects: 3 },
  { id: '2', name: '张晓', team: '研发', projects: 1 },
  { id: '3', name: '李明', team: '研发', projects: 2 },
];
const columns: TableV2Column<(typeof data)[number]>[] = [
  { accessorKey: 'name', header: '姓名', enableSorting: true },
  {
    accessorKey: 'team',
    header: '团队',
    enableColumnFilter: true,
    cell: ({ getValue }) => (
      <Tag size="small" color="blue">
        {String(getValue())}
      </Tag>
    ),
  },
  {
    accessorKey: 'projects',
    header: '项目数量',
    enableSorting: true,
    meta: { align: 'right' },
    cell: ({ getValue }) => <strong>{String(getValue())} 个</strong>,
  },
];

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      rowKey="id"
      rowSelection
      stripe
      columnResizable
      pagination={false}
      ariaLabel="项目分配"
      renderToolbar={(table) => (
        <Button size="small" onClick={() => table.getColumn('team')?.toggleVisibility()}>
          切换团队列
        </Button>
      )}
      renderExpandedRow={(row) => (
        <>
          {row.name}负责 {row.projects} 个项目。
        </>
      )}
    />
  );
}
