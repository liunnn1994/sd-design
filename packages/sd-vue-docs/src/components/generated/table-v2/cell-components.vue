<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { Button, Link, Popover, Progress, TableV2, Tag } from '@sdata/web-vue';

  const acceptance = {
    已验收: { tag: 'green', progress: 'success' },
    验证中: { tag: 'blue', progress: 'normal' },
    待开始: { tag: 'gray', progress: 'normal' },
    验收受阻: { tag: 'red', progress: 'danger' },
  } as const;
  const data = [
    {
      name: 'Vue',
      url: 'https://vuejs.org/',
      status: '已验收',
      progress: 1,
      note: 'Vue 示例已通过验收。',
    },
    {
      name: 'React',
      url: 'https://react.dev/',
      status: '验证中',
      progress: 0.75,
      note: 'React 示例仍有两项正在验证。',
    },
    {
      name: 'TanStack Table',
      url: 'https://tanstack.com/table/latest',
      status: '待开始',
      progress: 0,
      note: '准备核对上游的表格 API。',
    },
    {
      name: 'TypeScript',
      url: 'https://www.typescriptlang.org/',
      status: '已验收',
      progress: 1,
      note: '类型示例已通过声明文件检查。',
    },
    {
      name: 'Vite',
      url: 'https://vite.dev/',
      status: '验收受阻',
      progress: 0.6,
      note: '发现按需加载产物缺少一项样式，修复后重新验收。',
    },
    {
      name: 'Cypress',
      url: 'https://docs.cypress.io/',
      status: '验证中',
      progress: 0.4,
      note: '已覆盖筛选和分页，下一步补齐键盘操作。',
    },
    {
      name: 'Astro',
      url: 'https://docs.astro.build/',
      status: '待开始',
      progress: 0,
      note: '计划验证文档预览和在线编辑入口。',
    },
  ] as const;
  type Row = (typeof data)[number];

  const columns: TableV2Column<Row>[] = [
    {
      accessorKey: 'name',
      header: '项目',
      minSize: 148,
      cell: ({ row }) => (
        <Link
          href={row.original.url}
          {...{ target: '_blank', rel: 'noopener noreferrer' }}
          aria-label={`打开 ${row.original.name} 文档（新标签页）`}
        >
          {{ default: () => row.original.name }}
        </Link>
      ),
    },
    {
      accessorKey: 'status',
      header: '状态',
      size: 116,
      enableColumnFilter: true,
      cell: ({ row }) => (
        <Tag
          size="small"
          ellipsis={false}
          style={{ color: 'var(--sd-color-text-1)' }}
          color={acceptance[row.original.status].tag}
        >
          {{ default: () => row.original.status }}
        </Tag>
      ),
    },
    {
      accessorKey: 'progress',
      header: '验收进度',
      minSize: 160,
      enableSorting: true,
      cell: ({ row }) => (
        <Progress
          percent={row.original.progress}
          size="small"
          status={acceptance[row.original.status].progress}
          {...{ 'role': 'group', 'aria-label': `${row.original.name} 验收进度` }}
        />
      ),
    },
    {
      id: 'note',
      header: '备注',
      size: 100,
      cell: ({ row }) => (
        <Popover title={`${row.original.name} 验收备注`} trigger="click" position="top">
          {{
            default: () => (
              <Button size="small" type="text" aria-label={`查看 ${row.original.name} 验收备注`}>
                {{ default: () => '查看' }}
              </Button>
            ),
            content: () => row.original.note,
          }}
        </Popover>
      ),
    },
  ];
</script>

<template>
  <TableV2
    :data="data"
    :columns="columns"
    row-key="name"
    :pagination="false"
    aria-label="项目验收"
  />
</template>
