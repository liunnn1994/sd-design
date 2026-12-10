/** @jsxImportSource react */
import type { TableColumn } from '@sdata/web-react';

import { BasicCrudTable } from '@sdata/web-react';

export default function Example() {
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

  return (
    <>
      <BasicCrudTable
        title={'用户列表'}
        columns={columns}
        fetchTableApi={fetchUsers}
        showCreate={false}
        showEdit={false}
        showDelete={false}
      />
    </>
  );
}
