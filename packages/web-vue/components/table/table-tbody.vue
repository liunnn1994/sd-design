<template>
  <component :is="slots.tbody?.()[0] ?? 'div'" :class="`${prefixCls}-tbody`" role="rowgroup">
    <slot />
  </component>
</template>

<script setup lang="ts">
  import type { VNode } from 'vue';

  import { getPrefixCls } from '../_utils/global-config';

  defineOptions({ name: 'Tbody' });

  const slots = defineSlots<{
    default?: () => VNode[];
    tbody?: () => VNode[];
  }>();
  const prefixCls = getPrefixCls('table');
</script>
