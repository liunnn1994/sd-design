/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Avatar, TableV2 } from '@sdata/web-react';
import { IconMenu } from '@sdata/web-react/icon';
import { useState } from 'react';

const initial = [
  { id: 'review', name: '审查设计稿', owner: '王芳' },
  { id: 'header', name: '实现表头筛选', owner: '张晓' },
  { id: 'docs', name: '更新组件文档', owner: '李明' },
  { id: 'test', name: '回归测试', owner: '陈雨' },
  { id: 'preview', name: '部署预览环境', owner: '张晓' },
  { id: 'release', name: '确认上线清单', owner: '王芳' },
  { id: 'verify', name: '上线后巡检', owner: '李明' },
];
const columns: TableV2Column<(typeof initial)[number]>[] = [
  { accessorKey: 'name', header: '任务' },
  {
    accessorKey: 'owner',
    header: '负责人',
    cell: ({ row }) => (
      <span className="sd:inline-flex sd:items-center sd:gap-2 sd:whitespace-nowrap">
        <Avatar size={20} aria-hidden="true">
          {row.original.owner.slice(0, 1)}
        </Avatar>
        {row.original.owner}
      </span>
    ),
  },
];
const draggable = { title: '排序', width: 64, fixed: true };

export default function Example() {
  const [data, setData] = useState(initial);
  return (
    <TableV2
      data={data}
      columns={columns}
      draggable={draggable}
      pagination={false}
      rowKey="id"
      ariaLabel="任务排序"
      renderDragHandleIcon={() => <IconMenu aria-hidden="true" />}
      onRowOrderChange={({ rows }) => setData(rows)}
    />
  );
}
