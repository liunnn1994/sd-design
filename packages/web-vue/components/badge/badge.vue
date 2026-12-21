<template>
  <span :class="wrapperClassName()">
    <slot />

    <template v-if="!invisible">
      <span v-if="$slots.content" :class="`${prefixCls}-custom-dot`" :style="computedDotStyle">
        <slot name="content" />
      </span>

      <span
        v-else-if="text && !color && !status"
        :class="`${prefixCls}-text`"
        :style="computedDotStyle"
      >
        {{ text }}
      </span>

      <span v-else-if="status || (color && !hasCount)" :class="`${prefixCls}-status-wrapper`">
        <span
          :class="[
            `${prefixCls}-status-dot`,
            {
              [`${prefixCls}-status-${status}`]: status,
              [`${prefixCls}-color-${color}`]: color,
            },
          ]"
          :style="statusStyle"
          aria-hidden="true"
        />
        <span v-if="text" :class="`${prefixCls}-status-text`">{{ text }}</span>
      </span>

      <span
        v-else-if="(dot || color) && countState.visible"
        role="status"
        :aria-label="String(countValue)"
        :class="[
          `${prefixCls}-dot`,
          {
            [`${prefixCls}-color-${color}`]: color,
          },
        ]"
        :style="mergedStyle"
      />

      <span v-else-if="countState.visible" :class="`${prefixCls}-number`" :style="mergedStyle">
        <NumberFlow :value="displayCount" :suffix="displaySuffix" :animated="animation" />
      </span>

      <!-- status 与 count 同时传入时，额外渲染数字，避免 count 被静默丢弃 -->
      <span
        v-if="!$slots.content && status && countState.visible"
        :class="`${prefixCls}-number`"
        :style="mergedStyle"
      >
        <NumberFlow :value="displayCount" :suffix="displaySuffix" :animated="animation" />
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
  import { computed, inject } from 'vue';
  import type { CSSProperties } from 'vue';

  import {
    type BadgeAnchorOrigin,
    getBadgeCount,
    getBadgeDotStyle,
    getBadgeStyle,
  } from '@sdata/web-core/badge/foundation';

  import type { ColorType, BadgeStatus } from './constants';

  import { getPrefixCls } from '../_utils/global-config';
  import { configProviderInjectionKey } from '../config-provider/context';
  import NumberFlow from '../number-flow';

  defineOptions({
    name: 'Badge',
  });

  const {
    text,
    dot = false,
    dotStyle,
    maxCount = 99,
    offset = [],
    color,
    status,
    count,
    showZero = false,
    anchorOrigin,
    overlap,
    invisible = false,
    animation = true,
  } = defineProps<{
    /**
     * @zh 自定义提示内容
     * @en Set the display text of the status dot
     */
    text?: string;
    /**
     * @zh 显示为小红点
     * @en Whether to display a red dot instead of `count`
     */
    dot?: boolean;
    /**
     * @zh 徽标的样式
     * @en Customize badge dot style
     */
    dotStyle?: CSSProperties;
    /**
     * @zh 徽标最大显示数值，如果count超过这个数值会显示为maxCount
     * @en Max count to show. If count is larger than this value, it will be displayed as `${maxCount}+`
     */
    maxCount?: number;
    /**
     * @zh 设置徽标位置的偏移
     * @en Set offset of the badge dot
     */
    offset?: number[];
    /**
     * @zh 内置的一些颜色
     * @en Customize dot color
     */
    color?: ColorType | string;
    /**
     * @zh 徽标的状态类型
     * @en Badge status
     * @values 'normal', 'processing', 'success', 'warning', 'danger'
     */
    status?: BadgeStatus;
    /**
     * @zh 徽标显示的数字
     * @en Number to show in badge
     */
    count?: number;
    anchorOrigin?: BadgeAnchorOrigin;
    overlap?: 'rectangular' | 'circular';
    /** @zh 显示显式传入的零值 */
    showZero?: boolean;
    /** @zh 隐藏徽标并保留包裹内容 */
    invisible?: boolean;
    /**
     * @zh 是否开启数字切换动画
     * @en Whether to enable the number transition animation
     */
    animation?: boolean;
  }>();

  const slots = defineSlots<{
    /**
     * @zh 徽标包裹的内容
     * @en Content wrapped by the badge
     */
    default?: () => unknown;
    /**
     * @zh 自定义徽标内容
     * @en Custom badge content
     */
    content?: () => unknown;
  }>();

  const prefixCls = getPrefixCls('badge');
  const configCtx = inject(configProviderInjectionKey, undefined);
  const rtl = computed(() => configCtx?.rtl ?? false);
  const countState = computed(() => getBadgeCount(count, maxCount, showZero));
  const hasCount = computed(() => countState.value.hasCount);
  const countValue = computed(() => countState.value.value);

  const wrapperClassName = () => [
    prefixCls,
    {
      [`${prefixCls}-status`]: status,
      [`${prefixCls}-no-children`]: !slots.default,
      [`${prefixCls}-rtl`]: rtl.value,
    },
  ];

  const computedDotStyle = computed<CSSProperties>(() =>
    getBadgeDotStyle(
      dotStyle,
      offset,
      rtl.value,
      slots.default ? anchorOrigin : undefined,
      slots.default ? overlap : undefined,
    ),
  );
  const statusStyle = computed(() =>
    getBadgeStyle(color, getBadgeDotStyle(dotStyle, offset, rtl.value)),
  );
  const mergedStyle = computed<CSSProperties>(() => getBadgeStyle(color, computedDotStyle.value));
  const displayCount = computed(() => countState.value.display);
  const displaySuffix = computed(() => countState.value.suffix);
</script>
