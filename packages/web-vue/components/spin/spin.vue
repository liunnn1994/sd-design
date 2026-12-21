<template>
  <div
    v-bind="$attrs"
    :role="props.fullscreen ? undefined : 'status'"
    :aria-live="props.fullscreen ? undefined : 'polite'"
    :aria-busy="activeLoading || undefined"
    :class="cls"
  >
    <DefineSpinIcon>
      <div
        v-if="!mergedHideIcon"
        :class="`${prefixCls}-icon`"
        :style="iconStyle"
        aria-hidden="true"
      >
        <VNodeRenderer v-if="customIcon" :content="customIcon" />
        <slot v-else-if="slots.element" name="element" />
        <DotLoading v-else-if="mergedDot" :size="mergedSize" />
        <component :is="configCtx.slots.loading" v-else-if="configCtx?.slots.loading" />
        <IconLoading v-else spin v-bind="mergedSize === undefined ? {} : { size: mergedSize }" />
      </div>
      <div v-if="slots.tip || mergedTip" :class="`${prefixCls}-tip`">
        <slot v-if="$slots.tip" name="tip" />
        <template v-else>{{ mergedTip }}</template>
      </div>
    </DefineSpinIcon>
    <slot />
    <Teleport
      v-if="activeLoading && (props.fullscreen || slots.default)"
      to="body"
      :disabled="!props.fullscreen"
    >
      <div
        :role="props.fullscreen ? 'status' : undefined"
        :aria-live="props.fullscreen ? 'polite' : undefined"
        :class="[`${prefixCls}-mask`, props.fullscreen && `${prefixCls}-fullscreen`]"
      >
        <div :class="`${prefixCls}-mask-icon`">
          <ReuseSpinIcon />
        </div>
      </div>
    </Teleport>
    <ReuseSpinIcon v-else-if="activeLoading" />
  </div>
</template>

<script setup lang="ts">
  import type { VNode, VNodeChild } from 'vue';
  import { cloneVNode, computed, inject, shallowRef, toRef, onBeforeUpdate, watch } from 'vue';

  import {
    getSpinDelay,
    isSpinRequested,
    scheduleSpinLoading,
  } from '@sdata/web-core/spin/foundation';
  import { createReusableTemplate } from '@vueuse/core';

  import type { SpinProps } from './interface';

  import { useConfigProviderProp } from '../_hooks/use-config-provider-prop';
  import { getPrefixCls } from '../_utils/global-config';
  import { getFirstComponent } from '../_utils/vue-utils';
  import { configProviderInjectionKey } from '../config-provider/context';
  import IconLoading from '../icon/icon-loading';
  import DotLoading from './dot-loading.vue';

  const VNodeRenderer = ({ content }: { content: VNodeChild }) => content;

  defineOptions({ name: 'Spin', inheritAttrs: false });

  const props = withDefaults(defineProps<SpinProps>(), {
    delay: false,
    hideIcon: false,
  });

  const slots = defineSlots<{
    /**
     * @zh 自定义内容
     * @en Custom content
     */
    default?: () => VNode[];
    /**
     * @zh 自定义图标（自动旋转）
     * @en Custom icon (auto-rotation)
     */
    icon?: () => VNode[];
    /**
     * @zh 自定义元素
     * @en Custom element
     */
    element?: () => VNode[];
    /**
     * @zh 自定义提示内容
     * @en Custom tip
     */
    tip?: () => VNode[];
  }>();

  const [DefineSpinIcon, ReuseSpinIcon] = createReusableTemplate();
  const prefixCls = getPrefixCls('spin');
  const configCtx = inject(configProviderInjectionKey, undefined);
  const { mergedValue: mergedLoading } = useConfigProviderProp(toRef(props, 'loading'), {
    propNames: ['loading'],
    getGlobalValue: (ctx) => ctx?.spinProps?.loading,
  });
  const { mergedValue: mergedDelay } = useConfigProviderProp(toRef(props, 'delay'), {
    propNames: ['delay'],
    getGlobalValue: (ctx) => ctx?.spinProps?.delay,
  });
  const { mergedValue: mergedSize } = useConfigProviderProp(toRef(props, 'size'), {
    propNames: ['size'],
    getGlobalValue: (ctx) => ctx?.spinProps?.size,
  });
  const { mergedValue: mergedDot } = useConfigProviderProp(toRef(props, 'dot'), {
    propNames: ['dot'],
    getGlobalValue: (ctx) => ctx?.spinProps?.dot,
  });
  const { mergedValue: mergedTip } = useConfigProviderProp(toRef(props, 'tip'), {
    propNames: ['tip'],
    getGlobalValue: (ctx) => ctx?.spinProps?.tip,
  });
  const { mergedValue: mergedHideIcon } = useConfigProviderProp(toRef(props, 'hideIcon'), {
    propNames: ['hideIcon', 'hide-icon'],
    getGlobalValue: (ctx) => ctx?.spinProps?.hideIcon,
  });
  const delayTime = computed(() => getSpinDelay(mergedDelay.value));
  const hasDefaultSlot = shallowRef(Boolean(slots.default));
  const iconSlot = shallowRef(slots.icon);
  onBeforeUpdate(() => {
    hasDefaultSlot.value = Boolean(slots.default);
    iconSlot.value = slots.icon;
  });
  const requestedLoading = computed(() =>
    isSpinRequested(hasDefaultSlot.value || props.fullscreen, mergedLoading.value),
  );
  const delayedLoading = shallowRef(false);

  watch(
    [requestedLoading, delayTime],
    ([loading, delay], _, onCleanup) => {
      onCleanup(
        scheduleSpinLoading(loading, delay, (value) => {
          delayedLoading.value = value;
        }),
      );
    },
    { immediate: true },
  );

  const activeLoading = computed(() =>
    delayTime.value > 0
      ? Boolean(requestedLoading.value && delayedLoading.value)
      : requestedLoading.value,
  );
  const cls = computed(() => [
    prefixCls,
    {
      // standalone 与容器模式统一使用 activeLoading，保证 -loading class
      // 与指示器实际可见性同步（standalone 下 requestedLoading 恒为 true）
      [`${prefixCls}-loading`]: activeLoading.value,
      [`${prefixCls}-with-tip`]: mergedTip.value && !hasDefaultSlot.value,
    },
  ]);
  const iconStyle = computed(() =>
    mergedSize.value ? { fontSize: `${mergedSize.value}px` } : undefined,
  );

  const customIcon = computed(() => {
    const iconVNode = iconSlot.value ? getFirstComponent(iconSlot.value()) : undefined;
    return iconVNode ? cloneVNode(iconVNode, { spin: true }) : undefined;
  });
</script>
