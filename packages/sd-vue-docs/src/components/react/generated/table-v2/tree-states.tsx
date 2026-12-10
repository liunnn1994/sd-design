/** @jsxImportSource react */
import type { TableV2Column, TableV2Options, TableV2Props } from '@sdata/web-react';

import { Button, TableV2 } from '@sdata/web-react';
import { IconDown, IconRight } from '@sdata/web-react/icon';
import { useState } from 'react';

interface Task {
  id: string;
  name: string;
  leaf?: boolean;
  children?: Task[];
}

const data: Task[] = [
  { id: 'frontend', name: '前端交付', children: [{ id: 'docs', name: '组件文档', leaf: true }] },
  { id: 'backend', name: '后端交付' },
  {
    id: 'mobile',
    name: '移动端验收',
    children: [
      { id: 'android', name: 'Android 回归', leaf: true },
      { id: 'ios', name: 'iOS 回归', leaf: true },
    ],
  },
  { id: 'release', name: '发布清单', leaf: true },
  { id: 'support', name: '售后交接' },
];
const columns: TableV2Column<Task>[] = [{ accessorKey: 'name', header: '任务' }];
const options: TableV2Options<Task> = { getSubRows: (row) => row.children };
const loadMore: NonNullable<TableV2Props<Task>['loadMore']> = (_row, done) => done([]);

export default function Example() {
  const [hideEmpty, setHideEmpty] = useState(false);
  return (
    <TableV2
      data={data}
      columns={columns}
      options={options}
      rowKey="id"
      loadMore={loadMore}
      isLeaf={(row) => row.leaf === true}
      indentSize={28}
      showEmptyTree
      hideExpandButtonOnEmpty={hideEmpty}
      pagination={false}
      ariaLabel="空子树示例"
      renderToolbar={() => (
        <Button size="small" aria-pressed={hideEmpty} onClick={() => setHideEmpty(!hideEmpty)}>
          隐藏空子树按钮
        </Button>
      )}
      renderExpandIcon={(_row, expanded) =>
        expanded ? <IconDown aria-hidden="true" /> : <IconRight aria-hidden="true" />
      }
      renderEmpty={() => '没有子任务'}
    />
  );
}
