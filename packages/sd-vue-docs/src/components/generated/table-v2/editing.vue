<script setup lang="tsx">
  import type { TableV2Column } from '@sdata/web-vue';

  import { shallowRef, useId } from 'vue';

  import {
    Button,
    Input,
    InputNumber,
    Modal,
    NumberFlow,
    Popconfirm,
    Switch,
    TableV2,
  } from '@sdata/web-vue';

  const initialRows = [
    { id: 'A', name: '文档维护', enabled: true, quota: 12 },
    { id: 'B', name: '工单处理', enabled: false, quota: 8 },
    { id: 'C', name: '缺陷复查', enabled: true, quota: 6 },
    { id: 'D', name: '版本验收', enabled: true, quota: 16 },
    { id: 'E', name: '用户回访', enabled: false, quota: 4 },
    { id: 'F', name: '数据巡检', enabled: true, quota: 10 },
  ];
  type Row = (typeof initialRows)[number];
  const rows = shallowRef(initialRows);
  const editing = shallowRef<Row>();
  const quota = shallowRef<number>();
  const quotaId = useId();

  function update(id: string, fields: Partial<Pick<Row, 'name' | 'enabled' | 'quota'>>) {
    rows.value = rows.value.map((row) => (row.id === id ? { ...row, ...fields } : row));
  }

  function saveQuota() {
    if (!editing.value || quota.value === undefined) return;
    update(editing.value.id, { quota: quota.value });
    editing.value = undefined;
  }

  const columns: TableV2Column<Row>[] = [
    {
      accessorKey: 'name',
      header: '任务名称',
      minSize: 192,
      cell: ({ row }) => (
        <Input
          size="small"
          modelValue={row.original.name}
          inputAttrs={{ 'aria-label': `任务 ${row.id} 的名称` }}
          {...{ 'onUpdate:modelValue': (name: string) => update(row.id, { name }) }}
        />
      ),
    },
    {
      accessorKey: 'enabled',
      header: '启用',
      size: 84,
      cell: ({ row }) => (
        <Switch
          size="small"
          modelValue={row.original.enabled}
          aria-label={`启用任务 ${row.id}`}
          {...{
            'onUpdate:modelValue': (value: boolean | string | number) =>
              update(row.id, { enabled: value === true }),
          }}
        />
      ),
    },
    {
      accessorKey: 'quota',
      header: '工时配额',
      size: 116,
      meta: { align: 'right' },
      cell: ({ row }) => <NumberFlow value={row.original.quota} suffix=" 小时" />,
    },
    {
      id: 'actions',
      header: '操作',
      size: 192,
      cell: ({ row }) => (
        <div class="sd:flex sd:items-center sd:gap-2">
          <Button
            size="small"
            aria-label={`修改任务 ${row.id} 的配额`}
            onClick={() => {
              quota.value = row.original.quota;
              editing.value = row.original;
            }}
          >
            {{ default: () => '改配额' }}
          </Button>
          <Popconfirm
            content={`删除「${row.original.name || row.id}」？`}
            okText="确认删除"
            onOk={() => {
              rows.value = rows.value.filter((item) => item.id !== row.id);
            }}
          >
            {{
              default: () => (
                <Button size="small" type="text" status="danger" aria-label={`删除任务 ${row.id}`}>
                  {{ default: () => '删除' }}
                </Button>
              ),
            }}
          </Popconfirm>
        </div>
      ),
    },
  ];
</script>

<template>
  <TableV2 :data="rows" :columns="columns" row-key="id" :pagination="false" aria-label="任务配额">
    <template #toolbar>
      <Button size="small" @click="rows = initialRows">恢复示例数据</Button>
    </template>
  </TableV2>
  <Modal
    :visible="!!editing"
    title="修改工时配额"
    ok-text="保存配额"
    :ok-button-props="{ disabled: quota === undefined }"
    @ok="saveQuota"
    @update:visible="
      (visible) => {
        if (!visible) editing = undefined;
      }
    "
  >
    <label :for="quotaId" class="sd:mb-2 sd:block">工时配额（小时）</label>
    <InputNumber
      :input-attrs="{ id: quotaId }"
      :model-value="quota"
      model-event="input"
      :min="0"
      :precision="0"
      @update:model-value="(value) => (quota = typeof value === 'number' ? value : undefined)"
    />
  </Modal>
</template>
