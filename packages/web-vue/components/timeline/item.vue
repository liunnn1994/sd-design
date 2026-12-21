<template>
  <div role="listitem" :class="cls">
    <div :class="`${prefixCls}-dot-wrapper`">
      <div :class="dotLineCls" :style="computedDotLineStyle" />
      <div :class="`${prefixCls}-dot-content`">
        <div v-if="$slots.dot" :class="`${prefixCls}-dot-custom`">
          <slot name="dot" />
        </div>
        <div v-else :class="dotTypeCls" :style="computedDotStyle" />
      </div>
    </div>
    <div :class="`${prefixCls}-content-wrapper`">
      <div v-if="$slots.default" :class="`${prefixCls}-content`">
        <slot />
      </div>
      <div v-if="labelPosition !== 'relative'" :class="`${prefixCls}-label`">
        <slot v-if="$slots.label" name="label" />
        <template v-else>{{ label }}</template>
      </div>
    </div>
    <div v-if="labelPosition === 'relative'" :class="`${prefixCls}-label`">
      <slot v-if="$slots.label" name="label" />
      <template v-else>{{ label }}</template>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { getCurrentInstance, inject, computed, PropType } from 'vue';

  import {
    getTimelineItemState,
    getTimelineLineStyle,
    getTimelineDotStyle,
  } from '@sdata/web-core/timeline/foundation';

  import { getPrefixCls } from '../_utils/global-config';
  import { TimelineContext, timelineInjectionKey } from './context';
  import { DotType, LineType, PositionType } from './interface';

  defineOptions({ name: 'TimelineItem' });

  const props = defineProps({
    /**
     * @zh 节点颜色
     * @en Dot color
     */
    dotColor: {
      type: String,
    },
    /**
     * @zh 节点类型：空心圆/实心圆
     * @en Dot type
     * @values 'hollow', 'solid'
     */
    size: String as PropType<'normal' | 'large'>,
    dotType: {
      type: String as PropType<DotType>,
      default: 'solid',
    },
    /**
     * @zh 时间轴类型：实线/虚线/点状线
     * @en Line type
     * @values 'solid', 'dashed', 'dotted'
     */
    lineType: {
      type: String as PropType<LineType>,
      default: 'solid',
    },
    /**
     * @zh 时间轴颜色
     * @en Line Color
     */
    lineColor: {
      type: String,
    },
    /**
     * @zh 标签文本
     * @en Label text
     */
    label: {
      type: String,
    },
    /**
     * @zh Item 位置
     * @en Item position
     */
    position: {
      type: String as PropType<PositionType>,
    },
    /** @private */
    pending: Boolean,
  });
  /**
   * @zh 自定义节点
   * @en Custom dot
   * @slot dot
   */
  /**
   * @zh 自定义标签
   * @en Custom label
   * @slot label
   * @version 2.50.0
   */

  const prefixCls = getPrefixCls('timeline-item');
  const instance = getCurrentInstance();
  const context = inject<Partial<TimelineContext>>(timelineInjectionKey, {});

  const itemState = computed(() =>
    getTimelineItemState(props.pending, instance?.uid ?? -1, context, props.position),
  );
  const contextDirection = computed(() => itemState.value.direction);
  const labelPosition = computed(() => context.labelPosition ?? 'same');
  const cls = computed(() => [
    prefixCls,
    {
      [`${prefixCls}-${itemState.value.direction}-${itemState.value.position}`]:
        itemState.value.direction,
      [`${prefixCls}-label-${context.labelPosition}`]: context.labelPosition,
      [`${prefixCls}-last`]: itemState.value.last,
    },
  ]);

  const dotLineCls = computed(() => {
    return [`${prefixCls}-dot-line`, `${prefixCls}-dot-line-is-${contextDirection.value}`];
  });

  const computedDotLineStyle = computed(() =>
    getTimelineLineStyle(context.direction, props.lineType, props.lineColor),
  );

  const dotTypeCls = computed(() => {
    return [
      `${prefixCls}-dot`,
      `${prefixCls}-dot-${props.dotType}`,
      props.size === 'large' && `${prefixCls}-dot-large`,
    ];
  });

  const computedDotStyle = computed(() => getTimelineDotStyle(props.dotType, props.dotColor));
</script>
