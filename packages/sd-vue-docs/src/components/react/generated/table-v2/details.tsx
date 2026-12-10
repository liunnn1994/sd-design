/** @jsxImportSource react */
import type { TableV2Column, TableV2Props } from '@sdata/web-react';

import { TableV2 } from '@sdata/web-react';

interface Row {
  id: number;
  name: string;
  hours?: number;
}

const data: Row[] = [
  { id: 1, name: '网站改版' },
  { id: 2, name: '内容巡检', hours: 2 },
  { id: 6, name: '素材归档', hours: 1 },
  { id: 3, name: '发布复盘', hours: 4 },
  { id: 7, name: '埋点校验', hours: 2 },
  { id: 8, name: '文案核对', hours: 3 },
  { id: 9, name: '反馈整理', hours: 1 },
];
const subtasks: Row[] = [
  { id: 4, name: '页面设计', hours: 3 },
  { id: 5, name: '上线验收', hours: 2 },
];
const columns: TableV2Column<Row>[] = [
  {
    accessorKey: 'name',
    header: '任务',
    minSize: 110,
    cell: ({ row }) => (
      <span style={{ paddingInlineStart: row.depth * 16 }}>{row.original.name}</span>
    ),
    enableColumnFilter: true,
    meta: {
      filterMultiple: false,
      filterOptions: data.map(({ name }) => ({ label: name, value: name })),
    },
  },
  { accessorKey: 'hours', header: '工时（h）', size: 100, meta: { align: 'right' } },
];
const loadMore: NonNullable<TableV2Props<Row>['loadMore']> = (_row, done) => {
  setTimeout(() => done(subtasks), 300);
};

export default function Example() {
  return (
    <TableV2
      data={data}
      columns={columns}
      rowKey="id"
      options={{
        initialState: { pagination: { pageIndex: 0, pageSize: 3 } },
        paginateExpandedRows: false,
      }}
      pagination={{ showPageSize: false, showTotal: false }}
      expandable={{ title: '子任务', width: 76 }}
      filterIconAlignLeft
      loadMore={loadMore}
      isLeaf={(row) => row.id !== 1}
      getFooterProps={() => ({ style: { fontWeight: 600 } })}
      summary
      summaryText="总工时"
      ariaLabel="项目工时"
      renderSummaryCell={(record, column) => (
        <span style={{ marginInlineStart: column.id === 'hours' ? 'auto' : undefined }}>
          {String(record[column.id] ?? '')}
        </span>
      )}
    />
  );
}
