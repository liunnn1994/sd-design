<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { Tag, Button, TableV2 } from '@sdata/web-vue';

  const data = [
    { id: '1', name: '王芳', team: '设计', projects: 3 },
    { id: '2', name: '张晓', team: '研发', projects: 1 },
    { id: '3', name: '李明', team: '研发', projects: 2 },
    { id: '4', name: '陈雨', team: '设计', projects: 4 },
    { id: '5', name: '周敏', team: '测试', projects: 3 },
    { id: '6', name: '赵宁', team: '研发', projects: 4 },
    { id: '7', name: '许晴', team: '测试', projects: 6 },
  ];
  const teamColors: Record<string, string> = { 设计: 'purple', 研发: 'blue', 测试: 'cyan' };
  const columns: TableV2Column<(typeof data)[number]>[] = [
    { accessorKey: 'name', header: '姓名', enableSorting: true },
    {
      accessorKey: 'team',
      header: '团队',
      enableColumnFilter: true,
      cell: ({ getValue }) => (
        <Tag
          size="small"
          ellipsis={false}
          style={{ color: 'var(--sd-color-text-1)' }}
          color={teamColors[String(getValue())]}
        >
          {{ default: () => String(getValue()) }}
        </Tag>
      ),
    },
    {
      accessorKey: 'projects',
      header: '项目数量',
      enableSorting: true,
      meta: { align: 'right' },
      cell: ({ getValue }) => <strong>{`${getValue()} 个`}</strong>,
    },
  ];
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="id"
    row-selection
    stripe
    column-resizable
    :pagination="false"
    aria-label="项目分配"
  >
    <template #toolbar="{ table }">
      <Button size="small" @click="table.getColumn('team')?.toggleVisibility()">
        切换团队列
      </Button>
    </template>
    <template #expandedRow="{ row }">
      {{ row.name }}负责 {{ row.projects }} 个项目。{{
        row.team === '设计'
          ? '本周重点是走查交付稿。'
          : row.team === '研发'
            ? '本周重点是完成接口联调。'
            : '本周重点是复测核心流程。'
      }}
    </template>
  </TableV2>
</template>
