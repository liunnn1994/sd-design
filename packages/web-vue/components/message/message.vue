<template>
  <li
    role="alert"
    :class="[prefixCls, `${prefixCls}-${type}`, { [`${prefixCls}-closable`]: closable }]"
    @mouseenter="handleMouseEnter"
    @mouseleave="handleMouseLeave"
  >
    <span v-if="showIcon && !(type === 'normal' && !$slots.icon)" :class="`${prefixCls}-icon`">
      <slot name="icon">
        <icon-info-circle-fill v-if="type === 'info'" />
        <icon-check-circle-fill v-else-if="type === 'success'" />
        <icon-exclamation-circle-fill v-else-if="type === 'warning'" />
        <icon-close-circle-fill v-else-if="type === 'error'" />
        <icon-loading v-else-if="type === 'loading'" />
      </slot>
    </span>
    <span :class="`${prefixCls}-content`">
      <slot />
    </span>
    <span
      v-if="closable"
      :class="`${prefixCls}-close-btn`"
      role="button"
      tabindex="0"
      :aria-label="t('a11y.close')"
      @click="handleClose"
      @keydown="handleCloseKeydown"
    >
      <a-icon-hover>
        <icon-close />
      </a-icon-hover>
    </span>
  </li>
</template>

<script setup lang="ts">
  import type { PropType } from 'vue';
  import { onMounted, onUnmounted, onUpdated, watch } from 'vue';

  import { createNoticeTimer } from '@sdata/web-core/notice/timer';

  import AIconHover from '../_components/icon-hover.vue';
  import { MessageType } from '../_utils/constant';
  import { getPrefixCls } from '../_utils/global-config';
  import { onActivate } from '../_utils/keyboard';
  import IconCheckCircleFill from '../icon/icon-check-circle-fill';
  import IconClose from '../icon/icon-close';
  import IconCloseCircleFill from '../icon/icon-close-circle-fill';
  import IconExclamationCircleFill from '../icon/icon-exclamation-circle-fill';
  import IconInfoCircleFill from '../icon/icon-info-circle-fill';
  import IconLoading from '../icon/icon-loading';
  import { useI18n } from '../locale';

  defineOptions({ name: 'Message' });

  const props = defineProps({
    type: {
      type: String as PropType<MessageType | 'loading' | 'normal' | undefined>,
      default: 'info',
    },
    closable: {
      type: Boolean as PropType<boolean | undefined>,
      default: false,
    },
    showIcon: {
      type: Boolean as PropType<boolean | undefined>,
      default: true,
    },
    pauseOnHover: { type: Boolean as PropType<boolean | undefined>, default: false },
    duration: {
      type: Number as PropType<number | undefined>,
      default: 3000,
    },
    timerVersion: {
      type: Number as PropType<number | undefined>,
      default: 0,
    },
    resetOnUpdate: {
      type: Boolean as PropType<boolean | undefined>,
      default: false,
    },
    resetOnHover: {
      type: Boolean as PropType<boolean | undefined>,
      default: true,
    },
  });

  const emit = defineEmits<{ close: [] }>();

  const prefixCls = getPrefixCls('message');
  const { t } = useI18n();
  const timer = createNoticeTimer({
    get pauseOnHover() {
      return props.pauseOnHover;
    },
    get duration() {
      return props.duration;
    },
    get resetOnUpdate() {
      return props.resetOnUpdate;
    },
    get resetOnHover() {
      return props.resetOnHover;
    },
    schedule: (callback, duration) => window.setTimeout(callback, duration),
    cancel: (handle) => window.clearTimeout(handle),
    onClose() {
      emit('close');
    },
  });
  const handleClose = timer.close;
  const handleCloseKeydown = onActivate(handleClose);
  watch(() => props.timerVersion, timer.restart);
  onMounted(timer.start);
  onUpdated(timer.updated);
  onUnmounted(timer.clear);
  const handleMouseEnter = timer.enter;
  const handleMouseLeave = timer.leave;
</script>
