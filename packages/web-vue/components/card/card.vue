<template>
  <div v-bind="$attrs" :class="cls">
    <div
      v-if="hasTitle() || hasExtra() || closable"
      :class="[
        `${prefixCls}-header`,
        {
          [`${prefixCls}-header-no-title`]: !hasTitle(),
        },
      ]"
      :style="headerStyle"
    >
      <div v-if="hasTitle()" :class="`${prefixCls}-header-title`">
        <slot v-if="$slots.title" name="title" />
        <template v-else>{{ title }}</template>
      </div>
      <div v-if="hasExtra()" :class="`${prefixCls}-header-extra`">
        <slot v-if="$slots.extra" name="extra" />
        <template v-else>{{ extra }}</template>
      </div>
      <SdButton
        v-if="closable"
        type="text"
        size="mini"
        :class="`${prefixCls}-close`"
        :aria-label="t('a11y.close')"
        @click.stop="emit('close')"
      >
        <template #icon><IconClose /></template>
      </SdButton>
    </div>
    <div v-if="$slots.cover" :class="`${prefixCls}-cover`">
      <slot name="cover" />
    </div>
    <div :class="bodyCls" :style="bodyStyle">
      <Spin v-if="loading" v-bind="mergedSpinProps" />
      <Scrollbar
        v-else-if="scrollEnabled"
        v-bind="scrollbarProps"
        :outer-class="`${prefixCls}-body-scrollbar`"
      >
        <slot />
      </Scrollbar>
      <slot v-else />
      <CardActions v-if="$slots.actions && !cardContext.hasMeta" :actions="$slots.actions()" />
    </div>
  </div>
</template>

<script setup lang="ts">
  import type { CSSProperties, VNode } from 'vue';
  import { computed, inject, onBeforeUpdate, provide, reactive, toRef } from 'vue';

  import {
    createCardFoundation,
    getCardSize,
    getCardScrollMode,
  } from '@sdata/web-core/card/foundation';

  import type { ScrollbarProps } from '../scrollbar';
  import type { SpinProps } from '../spin';
  import type { CardContext } from './context';

  import { useScrollbar } from '../_hooks/use-scrollbar';
  import { useSize } from '../_hooks/use-size';
  import { getPrefixCls } from '../_utils/global-config';
  import SdButton from '../button';
  import { configProviderInjectionKey } from '../config-provider/context';
  import IconClose from '../icon/icon-close';
  import { useI18n } from '../locale';
  import Scrollbar from '../scrollbar';
  import Spin from '../spin';
  import CardActions from './card-actions.vue';
  import { cardInjectionKey } from './context';

  defineOptions({ name: 'Card', inheritAttrs: false });

  const { t } = useI18n();
  const emit = defineEmits<{ close: [] }>();
  const props = withDefaults(
    defineProps<{
      closable?: boolean;
      /**
       * @zh 是否有边框
       * @en Whether to render the border
       */
      bordered?: boolean;
      /**
       * @zh 是否为加载中
       * @en Loading status
       */
      loading?: boolean;
      /**
       * @zh 传递给加载中 Spin 的属性
       * @en Props passed to the loading Spin
       */
      spinProps?: SpinProps;
      /**
       * @zh 是否可悬浮
       * @en Can be hovered
       */
      hoverable?: boolean;
      /**
       * @zh 卡片尺寸
       * @en Size of card
       * @values 'medium', 'small'
       * @defaultValue 'medium'
       */
      size?: 'medium' | 'small';
      /**
       * @zh 自定义标题区域样式
       * @en The additional css style to apply to card head
       */
      headerStyle?: CSSProperties;
      /**
       * @zh 内容区域自定义样式
       * @en The additional css style to apply to card content
       */
      bodyStyle?: CSSProperties;
      /**
       * @zh 卡片标题
       * @en Title of card
       */
      title?: string;
      /**
       * @zh 卡片右上角的操作区域
       * @en Content to render in the top-right corner of the card
       */
      extra?: string;
      /**
       * @zh 是否高度撑满父容器（内容区域自动滚动，仅在父容器有确定高度时生效）
       * @en Whether to fill the height of the parent container (the content area scrolls automatically, only effective when the parent container has a determinate height)
       */
      fullHeight?: boolean;
      /**
       * @zh 内容区域是否使用 Scrollbar 组件滚动，可传入对象自定义滚动条配置。为 false 时使用原生 overflow 滚动。仅 `full-height` 为 true 时生效
       * @en Whether the content area uses the Scrollbar component for scrolling, an object can be passed to customize the scrollbar. When false, native overflow scrolling is used. Only effective when `full-height` is true
       * @defaultValue true
       */
      scrollbar?: boolean | ScrollbarProps;
    }>(),
    {
      bordered: true,
      loading: false,
      hoverable: false,
      headerStyle: () => ({}),
      bodyStyle: () => ({}),
      fullHeight: false,
      scrollbar: true,
    },
  );

  const slots = defineSlots<{
    default?: () => VNode[];
    /**
     * @zh 卡片标题
     * @en Title of card
     */
    title?: () => VNode[];
    /**
     * @zh 卡片右上角的操作区域
     * @en Content to render in the top-right corner of the card
     */
    extra?: () => VNode[];
    /**
     * @zh 卡片封面
     * @en Cover of card
     */
    cover?: () => VNode[];
    /**
     * @zh 卡片底部的操作组
     * @en The action list which shows at the bottom of the Card
     */
    actions?: () => VNode[];
  }>();

  const configCtx = inject(configProviderInjectionKey, undefined);
  const mergedSpinProps = computed(() => ({
    ...configCtx?.cardSpinProps,
    ...props.spinProps,
  }));
  const prefixCls = getPrefixCls('card');
  const { mergedSize: resolvedSize } = useSize(toRef(props, 'size'));
  const mergedSize = computed(() => getCardSize(resolvedSize.value));
  const { scrollbarProps } = useScrollbar(toRef(props, 'scrollbar'));
  const scrollMode = computed(() => getCardScrollMode(props.fullHeight, props.scrollbar));
  const scrollEnabled = computed(() => scrollMode.value === 'custom');
  const cardContext: CardContext = reactive(
    Object.assign(createCardFoundation(reactive({ metaCount: 0, gridCount: 0 })), {
      slots: { ...slots },
    }),
  );

  onBeforeUpdate(() => {
    cardContext.slots = { ...slots };
  });

  provide(cardInjectionKey, cardContext);

  const hasTitle = () => Boolean(slots.title ?? props.title);
  const hasExtra = () => Boolean(slots.extra ?? props.extra);
  const cls = computed(() => [
    prefixCls,
    `${prefixCls}-size-${mergedSize.value}`,
    {
      [`${prefixCls}-loading`]: props.loading,
      [`${prefixCls}-bordered`]: props.bordered,
      [`${prefixCls}-hoverable`]: props.hoverable,
      [`${prefixCls}-contain-grid`]: cardContext.hasGrid,
      [`${prefixCls}-full-height`]: props.fullHeight,
    },
  ]);
  const bodyCls = computed(() => [
    `${prefixCls}-body`,
    {
      [`${prefixCls}-body-scroll`]: scrollEnabled.value,
      [`${prefixCls}-body-native`]: scrollMode.value === 'native',
    },
  ]);
</script>
