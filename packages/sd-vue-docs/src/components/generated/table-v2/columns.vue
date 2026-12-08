<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Tag, TableV2, Button } from '@sdata/web-vue';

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
      cell: ({ getValue }) =>
        createVNode(Tag, { size: 'small', color: 'blue' }, () => String(getValue())),
    },
    { accessorKey: 'projects', header: '项目数量' },
  ];
</script>

<template>
  <TableV2 :data="data" :columns="columns" :pagination="false" column-draggable>
    <template #toolbar="{ table }">
      <div class="sd:flex sd:flex-wrap sd:gap-3">
        <Button size="small" @click="table.setColumnOrder(['projects', 'name', 'team'])"
          >项目列移到首位</Button
        >
        <Button size="small" @click="table.getColumn('team')?.toggleVisibility()"
          >切换团队列</Button
        >
        <Button
          size="small"
          @click="
            () => {
              table.resetColumnOrder();
              table.resetColumnVisibility();
            }
          "
          >恢复默认</Button
        >
      </div>
    </template>
  </TableV2>
</template>
