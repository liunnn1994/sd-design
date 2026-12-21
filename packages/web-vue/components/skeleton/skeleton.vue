<template>
  <div :class="cls" :aria-busy="loading || undefined">
    <template v-if="visible">
      <slot v-for="i in count" :key="i" />
    </template>
    <slot v-else name="content" />
  </div>
</template>

<script setup lang="ts">
  import { computed, shallowRef, watchEffect } from 'vue';

  import { getSpinDelay, scheduleSpinLoading } from '@sdata/web-core/spin/foundation';

  import { getPrefixCls } from '../_utils/global-config';

  defineOptions({ name: 'Skeleton' });

  const props = defineProps({
    count: { type: Number, default: 1 },
    delay: Number,
    /**
     * @zh 是否展示骨架屏（加载中状态）
     * @en Whether to display the skeleton screen (loading state)
     */
    loading: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 是否开启骨架屏动画
     * @en Whether to enable skeleton screen animation
     */
    animation: {
      type: Boolean,
      default: false,
    },
  });

  const prefixCls = getPrefixCls('skeleton');

  const visible = shallowRef(false);
  watchEffect((onCleanup) => {
    onCleanup(
      scheduleSpinLoading(props.loading, getSpinDelay(props.delay), (value) => {
        visible.value = value;
      }),
    );
  });

  const cls = computed(() => [
    prefixCls,
    {
      [`${prefixCls}-animation`]: props.animation,
    },
  ]);
</script>
