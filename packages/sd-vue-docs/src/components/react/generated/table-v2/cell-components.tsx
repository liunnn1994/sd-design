/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Button, Link, Popover, Progress, TableV2, Tag } from '@sdata/web-react';

const data = [
  {
    name: 'Vue',
    url: 'https://vuejs.org/',
    status: '已验收',
    progress: 1,
    note: 'Vue 示例已通过验收。',
  },
  {
    name: 'React',
    url: 'https://react.dev/',
    status: '验证中',
    progress: 0.75,
    note: 'React 示例仍有两项正在验证。',
  },
  {
    name: 'TanStack Table',
    url: 'https://tanstack.com/table/latest',
    status: '待开始',
    progress: 0,
    note: '准备核对上游的表格 API。',
  },
];
type Row = (typeof data)[number];

const columns: TableV2Column<Row>[] = [
  {
    accessorKey: 'name',
    header: '项目',
    minSize: 148,
    cell: ({ row }) => (
      <Link
        href={row.original.url}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`打开 ${row.original.name} 文档（新标签页）`}
      >
        {row.original.name}
      </Link>
    ),
  },
  {
    accessorKey: 'status',
    header: '状态',
    size: 116,
    enableColumnFilter: true,
    cell: ({ row }) => (
      <Tag
        size="small"
        color={row.original.progress === 1 ? 'green' : row.original.progress > 0 ? 'blue' : 'gray'}
      >
        {row.original.status}
      </Tag>
    ),
  },
  {
    accessorKey: 'progress',
    header: '验收进度',
    minSize: 160,
    enableSorting: true,
    cell: ({ row }) => <Progress percent={row.original.progress} size="small" />,
  },
  {
    id: 'note',
    header: '备注',
    size: 100,
    cell: ({ row }) => (
      <Popover
        title={`${row.original.name} 验收备注`}
        trigger="click"
        position="top"
        content={row.original.note}
      >
        <Button size="small" type="text" aria-label={`查看 ${row.original.name} 验收备注`}>
          查看
        </Button>
      </Popover>
    ),
  },
];

export default function Example() {
  return (
    <TableV2 data={data} columns={columns} rowKey="name" pagination={false} ariaLabel="项目验收" />
  );
}
