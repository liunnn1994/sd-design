/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Avatar, TableV2 } from '@sdata/web-react';

interface Task {
  id: string;
  name: string;
  owner: string;
  children?: Task[];
}
const data: Task[] = [
  {
    id: 'site',
    name: '文档站',
    owner: '张晓',
    children: [
      { id: 'catalog', name: '整理示例目录', owner: '张晓' },
      { id: 'review', name: '核对示例截图', owner: '王芳' },
    ],
  },
  { id: 'tokens', name: '主题维护', owner: '李明' },
];
const columns: TableV2Column<Task>[] = [
  { accessorKey: 'name', header: '任务' },
  {
    accessorKey: 'owner',
    header: '负责人',
    cell: ({ row }) => (
      <span className="sd:inline-flex sd:items-center sd:gap-2">
        <Avatar size={24} aria-hidden>
          {row.original.owner.slice(0, 1)}
        </Avatar>
        {row.original.owner}
      </span>
    ),
  },
];
const options = { getSubRows: (row: Task) => row.children };

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      options={options}
      rowKey="id"
      expandable
      pagination={false}
    />
  );
}
