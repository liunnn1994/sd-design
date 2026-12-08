/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Tag, TableV2, Button } from '@sdata/web-react';
import { useState } from 'react';

const data = [
  { id: 'a', name: '王芳', team: '设计', projects: 3 },
  { id: 'b', name: '张晓', team: '研发', projects: 1 },
  { id: 'c', name: '李明', team: '研发', projects: 5 },
];
type Row = (typeof data)[number];
const columns: TableV2Column<Row>[] = [
  {
    accessorKey: 'name',
    header: '姓名',
    size: 96,
    meta: { align: 'center' },
    cell: ({ getValue }) => (
      <Tag size="small" color="gray">
        {String(getValue())}
      </Tag>
    ),
  },
  { accessorKey: 'team', header: '项目成员的所属团队', size: 110, meta: { headerWrap: true } },
  {
    accessorFn: (row) =>
      `${row.name}参与了 ${row.projects} 个项目。本季度的项目进度以项目看板为准。`,
    id: 'summary',
    header: '说明',
    meta: { ellipsis: true },
  },
];
const bordered = { wrapper: true, cell: true };

export default function Example() {
  const [loading, setLoading] = useState(false);
  return (
    <TableV2
      data={data}
      columns={columns}
      size="small"
      stripe
      columnResizable
      bordered={bordered}
      loading={loading}
      hoverable={false}
      pagination={false}
      renderToolbar={() => (
        <Button size="small" onClick={() => setLoading(!loading)}>
          {loading ? '结束加载' : '显示加载'}
        </Button>
      )}
    />
  );
}
