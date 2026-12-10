/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';
import type { TableV2Options } from '@sdata/web-react';

import { NumberFlow, TableV2, Input } from '@sdata/web-react';
import { useEffect, useState } from 'react';

type Row = { id: number; title: string; points: number };
type Query = {
  pagination: { pageIndex: number; pageSize: number };
  sorting: { id: string; desc: boolean }[];
  globalFilter: string;
};
const topics = [
  '注册流程',
  '搜索结果',
  '结算页',
  '订单列表',
  '退款进度',
  '账号设置',
  '消息中心',
  '商品详情',
  '运费预估',
  '权益说明',
  '优惠券',
  '帮助中心',
  '发票管理',
  '客服入口',
  '运营看板',
  '发布清单',
];
const records: Row[] = Array.from({ length: 31 }, (_, index) => ({
  id: index + 1,
  title: `${index % 2 === 0 ? '设计' : '研发'} · ${topics[Math.floor(index / 2)]}`,
  points: ((index * 3) % 11) + 1,
}));
const columns: TableV2Column<Row>[] = [
  { accessorKey: 'title', header: '任务' },
  {
    accessorKey: 'points',
    header: '工时',
    enableSorting: true,
    cell: ({ getValue }) => <NumberFlow value={Number(getValue())} />,
  },
];
const initialQuery: Query = {
  pagination: { pageIndex: 0, pageSize: 5 },
  sorting: [],
  globalFilter: '',
};

// This in-memory function stands in for a backend that returns one page and the total.
function requestPage({ pagination, sorting, globalFilter }: Query) {
  const matching = records.filter((row) => row.title.includes(globalFilter));
  const sort = sorting[0];
  if (sort) matching.sort((a, b) => (sort.desc ? b.points - a.points : a.points - b.points));
  const start = pagination.pageIndex * pagination.pageSize;
  return { rows: matching.slice(start, start + pagination.pageSize), total: matching.length };
}

function tableOptions(
  query: Query,
  total: number,
  update: (apply: (current: Query) => Query) => void,
): TableV2Options<Row> {
  return {
    state: query,
    manualPagination: true,
    manualSorting: true,
    manualFiltering: true,
    rowCount: total,
    onPaginationChange: (next) =>
      update((current) => ({
        ...current,
        pagination: typeof next === 'function' ? next(current.pagination) : next,
      })),
    onSortingChange: (next) =>
      update((current) => ({
        ...current,
        sorting: typeof next === 'function' ? next(current.sorting) : next,
        pagination: { ...current.pagination, pageIndex: 0 },
      })),
  };
}

export default function Example() {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState(() => ({
    ...requestPage(initialQuery),
    query: initialQuery,
  }));
  const loading = result.query !== query;
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setResult({ ...requestPage(query), query }), 450);
    return () => clearTimeout(timer);
  }, [loading, query]);
  const options = tableOptions(query, result.total, setQuery);
  return (
    <TableV2
      data={result.rows}
      columns={columns}
      options={options}
      loading={loading}
      rowKey="id"
      renderToolbar={() => (
        <div className="sd:w-full sd:max-w-72">
          <Input
            inputAttrs={{ 'aria-label': '搜索任务' }}
            placeholder="搜索团队或任务"
            allowClear
            value={query.globalFilter}
            onValueChange={(globalFilter) =>
              setQuery((current) => ({
                ...current,
                globalFilter,
                pagination: { ...current.pagination, pageIndex: 0 },
              }))
            }
          />
        </div>
      )}
    />
  );
}
