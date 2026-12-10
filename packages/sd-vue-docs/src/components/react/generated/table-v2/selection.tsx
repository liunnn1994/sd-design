/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Badge, TableV2, Button } from '@sdata/web-react';

const data = [
  { id: 'a', name: '王芳', team: '设计', projects: 3 },
  { id: 'b', name: '张晓', team: '研发', projects: 1 },
  { id: 'c', name: '李明', team: '研发', projects: 5 },
  { id: 'd', name: '陈雨', team: '设计', projects: 2 },
  { id: 'e', name: '周敏', team: '测试', projects: 3 },
  { id: 'f', name: '赵宁', team: '研发', projects: 4 },
  { id: 'g', name: '许晴', team: '测试', projects: 6 },
  { id: 'h', name: '林静', team: '研发', projects: 2 },
];
type Row = (typeof data)[number];
const columns: TableV2Column<Row>[] = [
  { accessorKey: 'name', header: '轮值候选人' },
  { accessorKey: 'team', header: '团队' },
  {
    accessorFn: (row) => (row.team === '研发' ? '可安排' : '非研发岗位'),
    id: 'availability',
    header: '轮值资格',
    cell: ({ row, getValue }) => (
      <Badge
        status={row.original.team === '研发' ? 'success' : 'normal'}
        text={String(getValue())}
      />
    ),
    minSize: 112,
  },
];
const options = { enableRowSelection: (row: { original: Row }) => row.original.team === '研发' };

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      options={options}
      rowKey="id"
      rowSelection="radio"
      pagination={false}
      renderToolbar={(table) => (
        <div className="sd:flex sd:flex-wrap sd:items-center sd:gap-3">
          <Button size="small" onClick={() => table.resetRowSelection()}>
            清空
          </Button>
          <span aria-live="polite">
            当前选择：{table.getSelectedRowModel().flatRows[0]?.original.name ?? '未选择'}
          </span>
        </div>
      )}
    />
  );
}
