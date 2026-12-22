<template>
  <sd-tree :data="treeData">
    <template #icon>
      <IconStar trigger="parent" />
    </template>
  </sd-tree>
</template>
<script setup lang="tsx">
  import type { TreeNodeData } from '@sdata/web-vue';

  import { IconStar } from '@sdata/web-vue/es/icon/index.js';
  import { FileText } from '@sdata/web-vue/icons/line';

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
</script>
