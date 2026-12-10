/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Tag, NumberFlow, Checkbox, Input, TableV2 } from '@sdata/web-react';

const data = [
  { id: 'a', name: '王芳', team: '设计', projects: 3 },
  { id: 'b', name: '张晓', team: '研发', projects: 1 },
  { id: 'c', name: '李明', team: '研发', projects: 5 },
  { id: 'd', name: '陈雨', team: '设计', projects: 2 },
  { id: 'e', name: '周敏', team: '测试', projects: 3 },
  { id: 'f', name: '赵宁', team: '研发', projects: 4 },
  { id: 'g', name: '许晴', team: '测试', projects: 6 },
];
type Row = (typeof data)[number];
const teamColors: Record<string, string> = { 设计: 'purple', 研发: 'blue', 测试: 'cyan' };
const columns: TableV2Column<Row>[] = [
  { accessorKey: 'name', header: '姓名' },
  {
    accessorKey: 'team',
    header: '团队',
    cell: ({ row }) => (
      <Tag
        size="small"
        ellipsis={false}
        style={{ color: 'var(--sd-color-text-1)' }}
        color={teamColors[row.original.team]}
      >
        {row.original.team}
      </Tag>
    ),
  },
  {
    accessorKey: 'projects',
    header: '项目数量',
    enableColumnFilter: true,
    filterFn: 'inNumberRange',
    cell: ({ getValue }) => <NumberFlow value={Number(getValue())} />,
  },
];

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      pagination={false}
      renderToolbar={(table) => (
        <div className="sd:w-full sd:max-w-72">
          <Input
            inputAttrs={{ 'aria-label': '全表搜索' }}
            placeholder="搜索姓名或团队"
            allowClear
            value={table.atoms.globalFilter.get() ?? ''}
            onValueChange={table.setGlobalFilter}
          />
        </div>
      )}
      renderFilter={(column) => (
        <div className="sd:p-3">
          <Checkbox
            modelValue={column.getIsFiltered()}
            onChange={(checked) => column.setFilterValue(checked ? [3, undefined] : undefined)}
          >
            至少 3 个项目
          </Checkbox>
        </div>
      )}
      renderEmpty={() => '没有匹配的成员'}
    />
  );
}
