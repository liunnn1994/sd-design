<template>
  <div
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="indeterminate ? undefined : percentValue"
    :class="`${prefixCls}-wrapper`"
  >
    <div :class="prefixCls" :style="style">
      <div :class="`${prefixCls}-bar-buffer`" :style="bufferStyle" />
      <div
        :class="[`${prefixCls}-bar`, { [`${prefixCls}-bar-animate`]: animation }]"
        :style="barStyle"
      />
    </div>
    <div v-if="showText" :class="`${prefixCls}-text`">
      <slot name="text" :percent="percent">
        {{ text }}
        <icon-exclamation-circle-fill v-if="status === 'danger'" />
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, PropType } from 'vue';

  import {
    createProgressLineFoundation,
    getProgressPercent,
    getProgressText,
  } from '@sdata/web-core/progress/foundation';

  import { Status } from '../_utils/constant';
  import { getPrefixCls } from '../_utils/global-config';
  import IconExclamationCircleFill from '../icon/icon-exclamation-circle-fill';

  defineOptions({ name: 'ProgressLine' });

  const props = defineProps({
    indeterminate: Boolean,
    percent: {
      type: Number,
      default: 0,
    },
    animation: {
      type: Boolean,
      default: false,
    },
    size: {
      type: String as PropType<'small' | 'medium' | 'large'>,
      default: 'medium',
    },
    strokeWidth: {
      type: Number as PropType<number | undefined>,
    },
    width: {
      type: [Number, String] as PropType<number | string | undefined>,
      default: '100%',
    },
    color: {
      type: [String, Object] as PropType<string | Record<string, unknown> | undefined>,
      default: undefined,
    },
    bufferPercent: Number as PropType<number | undefined>,
    bufferColor: [String, Object] as PropType<string | Record<string, unknown> | undefined>,
    trackColor: String as PropType<string | undefined>,
    formatText: {
      type: Function,
      default: undefined,
    },
    status: {
      type: String as PropType<Status>,
    },
    showText: Boolean,
  });

  const prefixCls = getPrefixCls('progress-line');

  const foundation = createProgressLineFoundation(props);
  const percentValue = computed(() => getProgressPercent(props.percent));
  const text = computed(() => getProgressText(props.percent));
  const style = computed(foundation.getStyle);
  const bufferStyle = computed(foundation.getBufferStyle);
  const barStyle = computed(foundation.getBarStyle);
</script>
