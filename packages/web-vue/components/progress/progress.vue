<template>
  <div :class="cls">
    <progress-steps
      v-if="steps > 0"
      :stroke-width="strokeWidth"
      :percent="busy ? 0.4 : percent"
      :color="color"
      :track-color="trackColor"
      :width="width"
      :steps="steps"
      :status="computedStatus"
      :size="mergedSize"
      :show-text="showText && !busy"
    >
      <template v-if="$slots.text" #text="scope">
        <slot name="text" v-bind="scope"></slot>
      </template>
    </progress-steps>
    <progress-line
      v-else-if="mergedType === 'line' && mergedSize !== 'mini'"
      :stroke-width="strokeWidth"
      :animation="animation && !busy"
      :indeterminate="busy"
      :percent="busy ? 0.4 : percent"
      :color="color"
      :track-color="trackColor"
      :size="mergedSize"
      :buffer-percent="bufferPercent"
      :buffer-color="bufferColor"
      :width="width"
      :show-text="showText && !busy"
      :status="computedStatus"
    >
      <template v-if="$slots.text" #text="scope">
        <slot name="text" v-bind="scope"></slot>
      </template>
    </progress-line>
    <progress-circle
      v-else
      :type="mergedType"
      :stroke-width="circleStrokeWidth"
      :indeterminate="busy"
      :path-stroke-width="circleStrokeWidth"
      :width="circleWidth"
      :percent="busy ? 0.4 : percent"
      :color="color"
      :track-color="trackColor"
      :size="mergedSize"
      :show-text="showText && !busy"
      :status="computedStatus"
    >
      <template v-if="$slots.text" #text="scope">
        <slot name="text" v-bind="scope"></slot>
      </template>
    </progress-circle>
  </div>
</template>

<script setup lang="ts">
  import { computed, toRefs, PropType } from 'vue';

  import { createProgressFoundation, type ProgressType } from '@sdata/web-core/progress/foundation';

  import { useSize } from '../_hooks/use-size';
  import { Size, Status } from '../_utils/constant';
  import { getPrefixCls } from '../_utils/global-config';
  import ProgressCircle from './circle.vue';
  import ProgressLine from './line.vue';
  import ProgressSteps from './steps.vue';

  defineOptions({ name: 'Progress' });

  const props = defineProps({
    /**
     * @zh 进度条的类型
     * @en The type of progress bar
     * @values 'line', 'circle'
     */
    type: {
      type: String as PropType<ProgressType>,
      default: 'line',
    },
    /**
     * @zh 进度条的大小
     * @en The size of the progress bar
     * @values 'mini','small','medium','large'
     * @defaultValue 'medium'
     */
    size: {
      type: String as PropType<Size>,
    },
    /**
     * @zh 进度条当前的百分比
     * @en The current percentage of the progress bar
     */
    percent: {
      type: Number as PropType<number | undefined>,
      default: 0,
    },
    /**
     * @zh 开启步骤条模式，并设置步骤数
     * @en Turn on the step bar mode and set the number of steps
     */
    steps: {
      type: Number,
      default: 0,
    },
    /**
     * @zh 是否开启过渡动画
     * @en Whether to turn on the transition animation
     */
    indeterminate: Boolean,
    animation: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 进度条的线宽
     * @en The line width of the progress bar
     */
    strokeWidth: {
      type: Number,
    },
    /**
     * @zh 进度条的长度
     * @en The width of the progress bar
     */
    width: {
      type: [Number, String],
    },
    /**
     * @zh 进度条的颜色
     * @en The color of the progress bar
     */
    color: {
      type: [String, Object],
    },
    /**
     * @zh 进度条的轨道颜色
     * @en The color of the progress track
     */
    trackColor: String,
    bufferPercent: Number,
    bufferColor: {
      type: [String, Object],
    },

    /**
     * @zh 是否显示文字
     * @en Whether to display text
     */
    showText: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 进度条状态
     * @en Progress bar status
     * @values 'normal', 'success', 'warning', 'danger'
     */
    status: {
      type: String as PropType<Status>,
    },
    /**
     * @zh 文本
     * @en Text
     * @slot text
     */
  });

  const prefixCls = getPrefixCls('progress');
  const { size } = toRefs(props);
  const foundation = createProgressFoundation(props);
  const circleWidth = computed(foundation.getCircleWidth);
  const circleStrokeWidth = computed(foundation.getCircleStrokeWidth);
  const mergedType = computed(foundation.getType);
  const busy = computed(foundation.isIndeterminate);
  const computedStatus = computed(foundation.getStatus);
  const { mergedSize } = useSize(size);

  const cls = computed(() => [
    prefixCls,
    busy.value && `${prefixCls}-indeterminate`,
    `${prefixCls}-type-${mergedType.value}`,
    `${prefixCls}-size-${mergedSize.value}`,
    `${prefixCls}-status-${computedStatus.value}`,
  ]);
</script>
