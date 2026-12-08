<script setup lang="ts">
  import type { TableV2Column } from '@sdata/web-vue';

  import { createVNode } from 'vue';

  import { Tag, TableV2, Button } from '@sdata/web-vue';

  const data = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
    ...Array.from({ length: 17 }, (_, index) => ({
      id: `member-${index + 1}`,
      name: `项目成员 ${index + 1}`,
      team: index % 2 === 0 ? '设计' : '研发',
      projects: (index % 5) + 1,
    })),
  ];
  type Row = (typeof data)[number];
  const columns: TableV2Column<Row>[] = [
    {
      accessorKey: 'name',
      header: '姓名',
      cell: ({ row, getValue }) =>
        row.getIsPinned()
          ? createVNode('span', { class: 'sd:inline-flex sd:items-center sd:gap-2' }, [
              String(getValue()),
              createVNode(Tag, { size: 'small', color: 'blue' }, () =>
                row.getIsPinned() === 'top' ? '置顶' : '置底',
              ),
            ])
          : String(getValue()),
    },
    { accessorKey: 'team', header: '团队' },
    { accessorKey: 'projects', header: '项目数量' },
  ];
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="id"
    :scroll="{ y: 260 }"
    stripe
    :pagination="false"
    aria-label="固定成员行"
  >
    <template #toolbar="{ table }">
      <div class="sd:flex sd:flex-wrap sd:gap-3">
        <Button size="small" @click="table.getRow('c').pin('top')">将李明置顶</Button>
        <Button size="small" @click="table.getRow('c').pin('bottom')">将李明置底</Button>
        <Button size="small" @click="table.getRow('c').pin(false)">取消固定</Button>
      </div>
    </template>
  </TableV2>
</template>
