/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Tag, TableV2, Button } from '@sdata/web-react';

const data = [
  { id: 'a', name: '王芳', team: '设计', projects: 3 },
  { id: 'b', name: '张晓', team: '研发', projects: 1 },
  { id: 'c', name: '李明', team: '研发', projects: 5 },
];
type Row = (typeof data)[number];
const columns: TableV2Column<Row>[] = [
  { accessorKey: 'name', header: '姓名' },
  {
    accessorKey: 'team',
    header: '团队',
    cell: ({ getValue }) => (
      <Tag size="small" color="blue">
        {String(getValue())}
      </Tag>
    ),
  },
  { accessorKey: 'projects', header: '项目数量' },
];

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      pagination={false}
      columnDraggable
      renderToolbar={(table) => (
        <div className="sd:flex sd:flex-wrap sd:gap-3">
          <Button size="small" onClick={() => table.setColumnOrder(['projects', 'name', 'team'])}>
            项目列移到首位
          </Button>
          <Button size="small" onClick={() => table.getColumn('team')?.toggleVisibility()}>
            切换团队列
          </Button>
          <Button
            size="small"
            onClick={() => {
              table.resetColumnOrder();
              table.resetColumnVisibility();
            }}
          >
            恢复默认
          </Button>
        </div>
      )}
    />
  );
}
