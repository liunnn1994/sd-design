<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';
  import type { TableV2Options } from '@sdata/web-vue';

  import { computed, shallowRef, watch } from 'vue';

  import { NumberFlow, TableV2, Input } from '@sdata/web-vue';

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
  const query = shallowRef(initialQuery);
  const result = shallowRef(requestPage(initialQuery));
  const loading = shallowRef(false);
  watch(query, (pending, _, onCleanup) => {
    loading.value = true;
    const timer = setTimeout(() => {
      result.value = requestPage(pending);
      loading.value = false;
    }, 450);
    onCleanup(() => clearTimeout(timer));
  });
  const options = computed(() =>
    tableOptions(query.value, result.value.total, (apply) => {
      query.value = apply(query.value);
    }),
  );
  function search(globalFilter: string) {
    query.value = {
      ...query.value,
      globalFilter,
      pagination: { ...query.value.pagination, pageIndex: 0 },
    };
  }
</script>

<template>
  <TableV2
    :data="result.rows"
    :columns="columns"
    :options="options"
    :loading="loading"
    row-key="id"
  >
    <template #toolbar>
      <div class="sd:w-full sd:max-w-72">
        <Input
          :input-attrs="{ 'aria-label': '搜索任务' }"
          placeholder="搜索团队或任务"
          allow-clear
          :model-value="query.globalFilter"
          @update:model-value="search"
        />
      </div>
    </template>
  </TableV2>
</template>
