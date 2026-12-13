<template>
  <BaseTreeNode :key="key" v-bind="{ ...props, ...$attrs }">
    <template v-for="(_, name) in $slots" #[name]="slotData">
      <slot :name="name" v-bind="slotData ?? {}" />
    </template>
  </BaseTreeNode>
  <TransitionNodeList v-if="transitioning" :key="key" :node-key="key" />
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  import BaseTreeNode from './base-node.vue';
  import useNodeKey from './hooks/use-node-key';
  import useTreeContext from './hooks/use-tree-context';
  import TransitionNodeList from './transition-node-list.vue';

  defineOptions({
    name: 'TreeNode',
    inheritAttrs: false,
  });

  const props = defineProps({
    ...BaseTreeNode.props,
  });

  const key = useNodeKey();
  const tree = useTreeContext();
  const transitioning = computed(() => tree.currentExpandKeys?.includes(key.value));
</script>
