<script setup lang="tsx">
  import { Avatar, Tag, TableV2, createTableV2ColumnHelper } from '@sdata/web-vue';

  const data = [
    { id: '1', name: '王芳', team: '产品设计' },
    { id: '2', name: '张晓', team: '前端开发' },
    { id: '3', name: '李明', team: '后端开发' },
    { id: '4', name: '陈雨', team: '产品设计' },
    { id: '5', name: '周敏', team: '质量保障' },
    { id: '6', name: '许晴', team: '前端开发' },
    { id: '7', name: '赵宁', team: '质量保障' },
  ];
  const teamColors: Record<string, string> = {
    产品设计: 'purple',
    前端开发: 'blue',
    后端开发: 'cyan',
    质量保障: 'orange',
  };
  const column = createTableV2ColumnHelper<(typeof data)[number]>();
  const columns = column.columns([
    column.accessor('name', {
      header: '姓名',
      size: 112,
      cell: ({ row }) => (
        <span class="sd:inline-flex sd:items-center sd:gap-2 sd:whitespace-nowrap">
          <Avatar size={20} aria-hidden="true">
            {{ default: () => row.original.name.slice(0, 1) }}
          </Avatar>
          {row.original.name}
        </span>
      ),
    }),
    column.accessor('team', {
      header: '所属团队',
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
    }),
  ]);
</script>

<template>
  <TableV2 :data="data" :columns="columns" row-key="id" :pagination="false" aria-label="团队成员" />
</template>
