<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { computed, shallowRef } from 'vue';

  import { Button, NumberFlow, TableV2 } from '@sdata/web-vue';

  const initialRows = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
  ];
  type Row = (typeof initialRows)[number];
  const data = shallowRef(initialRows);
  const total = computed(() => data.value.reduce((count, row) => count + row.projects, 0));
  function addProject() {
    data.value = data.value.map((row) =>
      row.id === 'b' ? { ...row, projects: row.projects + 1 } : row,
    );
  }
  const columns: TableV2Column<Row>[] = [
    { accessorKey: 'team', header: '团队', enableGrouping: true },
    { accessorKey: 'name', header: '成员', aggregationFn: 'count' },
    {
      accessorKey: 'projects',
      header: '项目数量',
      aggregationFn: 'sum',
      aggregatedCell: ({ getValue }) => `${getValue()} 个项目`,
    },
  ];
  const options = { initialState: { grouping: ['team'] } };
</script>

<template>
  <TableV2 :data="data" :columns="columns" :options="options" :pagination="false">
    <template #toolbar="{ table }">
      <Button size="small" @click="table.getColumn('team')?.toggleGrouping()"
        >切换按团队分组</Button
      >
      <Button size="small" @click="addProject">追加研发项目</Button>
      <span class="sd:inline-flex sd:items-center sd:gap-2"
        >项目总数 <NumberFlow :value="total"
      /></span>
    </template>
  </TableV2>
</template>
