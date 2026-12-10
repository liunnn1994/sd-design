/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Tag, Button, NumberFlow, TableV2 } from '@sdata/web-react';
import { useState } from 'react';

const initialRows = [
  { id: 'a', name: '王芳', team: '设计', projects: 3 },
  { id: 'b', name: '张晓', team: '研发', projects: 1 },
  { id: 'c', name: '李明', team: '研发', projects: 5 },
  { id: 'd', name: '陈雨', team: '设计', projects: 2 },
  { id: 'e', name: '周敏', team: '测试', projects: 3 },
  { id: 'f', name: '赵宁', team: '测试', projects: 2 },
  { id: 'g', name: '许晴', team: '设计', projects: 4 },
];
type Row = (typeof initialRows)[number];
const teamColors: Record<string, string> = { 设计: 'purple', 研发: 'blue', 测试: 'cyan' };
const columns: TableV2Column<Row>[] = [
  {
    accessorKey: 'team',
    header: '团队',
    enableGrouping: true,
    cell: ({ getValue }) => (
      <Tag
        size="small"
        ellipsis={false}
        style={{ color: 'var(--sd-color-text-1)' }}
        color={teamColors[String(getValue())]}
      >
        {String(getValue())}
      </Tag>
    ),
  },
  { accessorKey: 'name', header: '成员', aggregationFn: 'count' },
  {
    accessorKey: 'projects',
    header: '项目数量',
    aggregationFn: 'sum',
    aggregatedCell: ({ getValue }) => `${getValue()} 个项目`,
  },
];
const options = { initialState: { grouping: ['team'] } };

export default function Example() {
  const [data, setData] = useState(initialRows);
  const total = data.reduce((count, row) => count + row.projects, 0);
  function addProject() {
    setData((rows) =>
      rows.map((row) => (row.id === 'b' ? { ...row, projects: row.projects + 1 } : row)),
    );
  }
  return (
    <TableV2
      data={data}
      columns={columns}
      options={options}
      pagination={false}
      rowSelection
      renderToolbar={(table) => (
        <>
          <Button size="small" onClick={() => table.getColumn('team')?.toggleGrouping()}>
            切换按团队分组
          </Button>
          <Button size="small" onClick={addProject}>
            追加研发项目
          </Button>
          <span className="sd:inline-flex sd:items-center sd:gap-2">
            项目总数 <NumberFlow value={total} />
          </span>
        </>
      )}
    />
  );
}
