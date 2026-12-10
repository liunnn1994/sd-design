<script setup lang="tsx">
  import { defineComponent, useAttrs } from 'vue';

  import { mergeFirstChild } from '../_utils/vue-utils';
  import Button from '../button';

  defineOptions({ name: 'ModelSelectorTriggerElement', inheritAttrs: false });
  const attrs = useAttrs();
  const TriggerContent = defineComponent((_, { slots }) => () => {
    const children = slots.default?.() ?? [];
    if (mergeFirstChild(children, attrs)) return children;
    return <Button {...attrs}>{{ default: () => children }}</Button>;
  });
</script>

<template>
  <TriggerContent><slot /></TriggerContent>
</template>
