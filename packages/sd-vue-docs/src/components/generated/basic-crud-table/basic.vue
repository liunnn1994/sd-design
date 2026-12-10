<template>
  <sd-basic-crud-table
    title="用户列表"
    :columns="columns"
    :fetch-table-api="fetchUsers"
    :show-create="false"
    :show-edit="false"
    :show-delete="false"
  />
</template>
<script setup lang="ts">
  import type { TableColumn } from '@sdata/web-vue';

  const columns: TableColumn[] = [
    { header: '姓名', accessorKey: 'name' },
    { header: '角色', accessorKey: 'role' },
    { header: '状态', accessorKey: 'status' },
  ];

  async function fetchUsers() {
    return {
      data: [
        { key: 1, name: '张三', role: '管理员', status: '在职' },
        { key: 2, name: '李四', role: '成员', status: '在职' },
        { key: 3, name: '王五', role: '成员', status: '离职' },
      ],
      total: 3,
    };
  }
</script>
