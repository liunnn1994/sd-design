/** @jsxImportSource react */
import type { TableV2Column } from '@sdata/web-react';

import {
  Button,
  Input,
  InputNumber,
  Modal,
  NumberFlow,
  Popconfirm,
  Switch,
  TableV2,
} from '@sdata/web-react';
import { useId, useMemo, useState } from 'react';

const initialRows = [
  { id: 'A', name: '文档维护', enabled: true, quota: 12 },
  { id: 'B', name: '工单处理', enabled: false, quota: 8 },
  { id: 'C', name: '缺陷复查', enabled: true, quota: 6 },
  { id: 'D', name: '版本验收', enabled: true, quota: 16 },
  { id: 'E', name: '用户回访', enabled: false, quota: 4 },
  { id: 'F', name: '数据巡检', enabled: true, quota: 10 },
];
type Row = (typeof initialRows)[number];

export default function Example() {
  const [rows, setRows] = useState(initialRows);
  const [editing, setEditing] = useState<Row>();
  const [quota, setQuota] = useState<number>();
  const quotaId = useId();

  const columns = useMemo<TableV2Column<Row>[]>(() => {
    function update(id: string, fields: Partial<Pick<Row, 'name' | 'enabled'>>) {
      setRows((current) => current.map((row) => (row.id === id ? { ...row, ...fields } : row)));
    }
    return [
      {
        accessorKey: 'name',
        header: '任务名称',
        minSize: 192,
        cell: ({ row }) => (
          <Input
            size="small"
            value={row.original.name}
            inputAttrs={{ 'aria-label': `任务 ${row.id} 的名称` }}
            onValueChange={(name) => update(row.id, { name })}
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
            value={row.original.enabled}
            aria-label={`启用任务 ${row.id}`}
            onChange={(value) => update(row.id, { enabled: value === true })}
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
          <div className="sd:flex sd:items-center sd:gap-2">
            <Button
              size="small"
              aria-label={`修改任务 ${row.id} 的配额`}
              onClick={() => {
                setQuota(row.original.quota);
                setEditing(row.original);
              }}
            >
              改配额
            </Button>
            <Popconfirm
              content={`删除「${row.original.name || row.id}」？`}
              okText="确认删除"
              onOk={() => setRows((current) => current.filter((item) => item.id !== row.id))}
            >
              <Button size="small" type="text" status="danger" aria-label={`删除任务 ${row.id}`}>
                删除
              </Button>
            </Popconfirm>
          </div>
        ),
      },
    ];
  }, []);

  function saveQuota() {
    if (!editing || quota === undefined) return;
    setRows((current) => current.map((row) => (row.id === editing.id ? { ...row, quota } : row)));
    setEditing(undefined);
  }

  return (
    <>
      <TableV2
        data={rows}
        columns={columns}
        rowKey="id"
        pagination={false}
        ariaLabel="任务配额"
        renderToolbar={() => (
          <Button size="small" onClick={() => setRows(initialRows)}>
            恢复示例数据
          </Button>
        )}
      />
      <Modal
        visible={!!editing}
        title="修改工时配额"
        okText="保存配额"
        okButtonProps={{ disabled: quota === undefined }}
        onOk={saveQuota}
        onVisibleChange={(visible) => {
          if (!visible) setEditing(undefined);
        }}
      >
        <label htmlFor={quotaId} className="sd:mb-2 sd:block">
          工时配额（小时）
        </label>
        <InputNumber
          inputAttrs={{ id: quotaId }}
          value={quota}
          min={0}
          precision={0}
          modelEvent="input"
          onValueChange={(value) => setQuota(typeof value === 'number' ? value : undefined)}
        />
      </Modal>
    </>
  );
}
