<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { Badge, Avatar, TableV2 } from '@sdata/web-vue';

  interface Task {
    id: string;
    name: string;
    owner: string;
    status: keyof typeof taskStatuses;
    children?: Task[];
  }
  const taskStatuses = {
    已完成: 'success',
    进行中: 'processing',
    待开始: 'normal',
    需复核: 'warning',
  } as const;
  const data: Task[] = [
    {
      id: 'site',
      name: '文档站',
      owner: '张晓',
      status: '进行中',
      children: [
        { id: 'catalog', name: '整理示例目录', owner: '张晓', status: '已完成' },
        { id: 'review', name: '核对示例截图', owner: '王芳', status: '需复核' },
      ],
    },
    { id: 'tokens', name: '主题维护', owner: '李明', status: '已完成' },
    {
      id: 'release',
      name: '新版本交付',
      owner: '李明',
      status: '进行中',
      children: [
        { id: 'notes', name: '编写更新日志', owner: '陈雨', status: '已完成' },
        {
          id: 'preview',
          name: '部署预览环境',
          owner: '张晓',
          status: '进行中',
          children: [{ id: 'smoke', name: '运行上线冒烟测试', owner: '周敏', status: '待开始' }],
        },
      ],
    },
    { id: 'accessibility', name: '无障碍巡检', owner: '许晴', status: '需复核' },
    { id: 'support', name: '社区问题回访', owner: '陈雨', status: '待开始' },
  ];
  const columns: TableV2Column<Task>[] = [
    { accessorKey: 'name', header: '任务' },
    {
      accessorKey: 'owner',
      header: '负责人',
      cell: ({ row }) => (
        <span class="sd:inline-flex sd:items-center sd:gap-2">
          <Avatar size={24} aria-hidden>
            {{ default: () => row.original.owner.slice(0, 1) }}
          </Avatar>
          {row.original.owner}
        </span>
      ),
    },
    {
      accessorKey: 'status',
      header: '状态',
      size: 96,
      cell: ({ row }) => (
        <Badge status={taskStatuses[row.original.status]} text={row.original.status} />
      ),
    },
  ];
  const options = { getSubRows: (row: Task) => row.children };
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    :options="options"
    row-key="id"
    expandable
    :pagination="false"
  />
</template>
