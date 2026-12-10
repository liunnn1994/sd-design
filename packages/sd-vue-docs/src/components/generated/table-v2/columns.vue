<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { Tag, TableV2, Button } from '@sdata/web-vue';

  const data = [
    { id: 'a', name: '王芳', team: '设计', projects: 3 },
    { id: 'b', name: '张晓', team: '研发', projects: 1 },
    { id: 'c', name: '李明', team: '研发', projects: 5 },
    { id: 'd', name: '陈雨', team: '设计', projects: 2 },
    { id: 'e', name: '周敏', team: '测试', projects: 3 },
    { id: 'f', name: '赵宁', team: '研发', projects: 4 },
    { id: 'g', name: '许晴', team: '测试', projects: 6 },
  ];
  type Row = (typeof data)[number];
  const teamColors: Record<string, string> = { 设计: 'purple', 研发: 'blue', 测试: 'cyan' };
  const columns: TableV2Column<Row>[] = [
    { accessorKey: 'name', header: '姓名' },
    {
      accessorKey: 'team',
      header: '团队',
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
