<template>
  <component
    v-if="component"
    :is="component"
    size="1em"
    :title="$attrs['aria-label']"
    :class="[prefixCls, type && `${prefixCls}-${type}`, { [`${prefixCls}-spin`]: spin }]"
    :style="innerStyle"
  />
  <svg v-else :class="cls" :style="innerStyle" fill="currentColor">
    <slot />
  </svg>
</template>

<script setup lang="ts">
  import { computed } from 'vue';

  import { getIconStyle } from '@sdata/web-core/icon/foundation';

  import { getPrefixCls } from '../_utils/global-config';

  defineOptions({ name: 'Icon' });

  const props = defineProps({
    component: Object as import('vue').PropType<import('vue').Component>,
    type: String as import('vue').PropType<string | undefined>,
    size: [Number, String] as import('vue').PropType<number | string | undefined>,
    rotate: Number as import('vue').PropType<number | undefined>,
    spin: Boolean,
  });

  const prefixCls = getPrefixCls('icon');

  const innerStyle = computed(() =>
    getIconStyle({
      size: props.size,
      rotate: props.rotate ?? (props.component && props.type === 'oblique-line' ? -60 : 0),
    }),
  );

  const cls = computed(() => [
    prefixCls,
    {
      [`${prefixCls}-loading`]: props.spin,
    },
    props.type,
  ]);
</script>
