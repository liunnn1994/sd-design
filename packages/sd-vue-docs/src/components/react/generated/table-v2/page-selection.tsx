/** @jsxImportSource react */
import type { TableV2Column, TableV2Options } from '@sdata/web-react';

import { Button, TableV2 } from '@sdata/web-react';
import { useState } from 'react';

interface Task {
  id: string;
  name: string;
  children?: Task[];
}

const data: Task[] = [
  {
    id: 'design',
    name: '设计验收',
    children: [
      { id: 'prototype', name: '交互原型' },
      { id: 'visual', name: '视觉走查' },
      { id: 'assets', name: '交付切图' },
    ],
  },

  {
    id: 'development',
    name: '研发验收',
    children: [
      { id: 'review', name: '代码评审' },
      { id: 'integration', name: '接口联调' },
      { id: 'tests', name: '自动化回归' },
    ],
  },
  {
    id: 'release',
    name: '发布验收',
    children: [
      { id: 'smoke', name: '预览环境验收' },
      { id: 'rollback', name: '验证回滚方案' },
      { id: 'notes', name: '复查发布公告' },
    ],
  },
];
const columns: TableV2Column<Task>[] = [{ accessorKey: 'name', header: '任务' }];
const options: TableV2Options<Task> = {
  getSubRows: (row) => row.children,
  paginateExpandedRows: false,
  initialState: { expanded: true, pagination: { pageIndex: 0, pageSize: 1 } },
};

export default function Example() {
  const [checkStrictly, setCheckStrictly] = useState(false);
  return (
    <TableV2
      data={data}
      columns={columns}
      options={options}
      rowKey="id"
      expandable
      pagination={{ showPageSize: false }}
      rowSelection={{
        width: 80,
        fixed: true,
        showCheckedAll: true,
        onlyCurrent: true,
        checkStrictly,
      }}
      ariaLabel="跨页选择示例"
      renderToolbar={(table) => (
        <>
          <Button
            size="small"
            aria-pressed={checkStrictly}
            onClick={() => setCheckStrictly(!checkStrictly)}
          >
            独立选择父子行
          </Button>
          <Button size="small" onClick={() => table.toggleAllPageRowsSelected()}>
            切换本页选择
          </Button>
        </>
      )}
    />
  );
}
