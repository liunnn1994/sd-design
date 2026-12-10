/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import { Tag, TableV2, Button } from '@sdata/web-react';

const data = [
  { id: 'a', name: '王芳', team: '设计', projects: 3 },
  { id: 'b', name: '张晓', team: '研发', projects: 1 },
  { id: 'c', name: '李明', team: '研发', projects: 5 },
  { id: 'member-1', name: '陈雨', team: '测试', projects: 3 },
  { id: 'member-2', name: '赵宁', team: '研发', projects: 2 },
  { id: 'member-3', name: '周敏', team: '测试', projects: 4 },
  { id: 'member-4', name: '许晴', team: '设计', projects: 2 },
  { id: 'member-5', name: '刘畅', team: '研发', projects: 3 },
  { id: 'member-6', name: '何嘉', team: '产品', projects: 4 },
  { id: 'member-7', name: '吴悦', team: '设计', projects: 3 },
  { id: 'member-8', name: '唐宁', team: '研发', projects: 6 },
  { id: 'member-9', name: '徐然', team: '测试', projects: 1 },
  { id: 'member-10', name: '杨晨', team: '产品', projects: 2 },
  { id: 'member-11', name: '林静', team: '设计', projects: 4 },
  { id: 'member-12', name: '宋妍', team: '研发', projects: 2 },
];
type Row = (typeof data)[number];
const columns: TableV2Column<Row>[] = [
  {
    accessorKey: 'name',
    header: '姓名',
    cell: ({ row, getValue }) =>
      row.getIsPinned() ? (
        <span className="sd:inline-flex sd:items-center sd:gap-2">
          {String(getValue())}
          <Tag size="small" color="blue">
            {row.getIsPinned() === 'top' ? '置顶' : '置底'}
          </Tag>
        </span>
      ) : (
        String(getValue())
      ),
  },
  { accessorKey: 'team', header: '团队' },
  { accessorKey: 'projects', header: '项目数量' },
];

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      rowKey="id"
      scroll={{ y: 260 }}
      stripe
      ariaLabel="固定成员行"
      pagination={false}
      renderToolbar={(table) => (
        <div className="sd:flex sd:flex-wrap sd:gap-3">
          <Button size="small" onClick={() => table.getRow('c').pin('top')}>
            将李明置顶
          </Button>
          <Button size="small" onClick={() => table.getRow('c').pin('bottom')}>
            将李明置底
          </Button>
          <Button size="small" onClick={() => table.getRow('c').pin(false)}>
            取消固定
          </Button>
        </div>
      )}
    />
  );
}
