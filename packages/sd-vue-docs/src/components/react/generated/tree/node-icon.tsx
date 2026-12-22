/** @jsxImportSource react */
import type { TreeNodeData } from '@sdata/web-react';

import { Tree } from '@sdata/web-react';
import { IconStar } from '@sdata/web-react/icon';
import { FileText } from '@sdata/web-react/icons/line';

export default function Example() {
  const treeData: TreeNodeData[] = [
    {
      title: '主干节点',
      key: 'node1',
      children: [
        {
          title: '叶子节点',
          key: 'node2',
        },
      ],
    },
    {
      title: '主干节点',
      key: 'node3',
      children: [
        {
          title: '叶子节点',
          key: 'node4',
          icon: () => <FileText size="1em" trigger="parent" />,
        },
        {
          title: '叶子节点',
          key: 'node5',
          icon: () => <FileText size="1em" trigger="parent" />,
        },
      ],
    },
  ];

  return (
    <>
      <Tree
        data={treeData}
        renderIcon={() => (
          <>
            <IconStar trigger="parent" />
          </>
        )}
      />
    </>
  );
}
