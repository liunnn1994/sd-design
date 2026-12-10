/** @jsxImportSource react */
import { Table, Transfer, type TransferPanelState } from '@sdata/web-react';

const data = Array.from({ length: 24 }, (_, index) => ({
  value: `option${index + 1}`,
  label: `选项 ${index + 1}`,
}));
function panel({ data, selectedKeys, onSelect }: TransferPanelState) {
  const rowSelection = Object.fromEntries(selectedKeys.map((key) => [key, true as const]));
  return (
    <Table
      rowKey="value"
      columns={[{ header: '选项', accessorKey: 'label' }]}
      data={data}
      pagination={{ simple: true }}
      rowSelection={{ type: 'checkbox', showCheckedAll: true }}
      options={{
        initialState: { pagination: { pageIndex: 0, pageSize: 5 } },
        autoResetPageIndex: false,
        state: { rowSelection },
        onRowSelectionChange(updater) {
          const next = typeof updater === 'function' ? updater(rowSelection) : updater;
          onSelect(Object.keys(next).filter((key) => next[key]));
        },
      }}
    />
  );
}

export default function Example() {
  return (
    <Transfer
      data={data}
      defaultValue={['option1', 'option3', 'option5']}
      renderSource={panel}
      renderTarget={panel}
    />
  );
}
