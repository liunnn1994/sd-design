<template>
  <li
    role="alert"
    @mouseenter="timer.enter"
    @mouseleave="timer.leave"
    :class="[prefixCls, `${prefixCls}-${type}`, { [`${prefixCls}-closable`]: closable }]"
  >
    <div v-if="showIcon" :class="`${prefixCls}-left`">
      <div :class="`${prefixCls}-icon`">
        <slot name="icon">
          <icon-info-circle-fill v-if="type === 'info'" />
          <icon-check-circle-fill v-else-if="type === 'success'" />
          <icon-exclamation-circle-fill v-else-if="type === 'warning'" />
          <icon-close-circle-fill v-else-if="type === 'error'" />
        </slot>
      </div>
    </div>
    <div :class="`${prefixCls}-right`">
      <div v-if="$slots.default" :class="`${prefixCls}-title`">
        <slot />
      </div>
      <div v-if="$slots.content" :class="`${prefixCls}-content`">
        <slot name="content" />
      </div>
      <div v-if="$slots.footer" :class="`${prefixCls}-footer`">
        <slot name="footer" />
      </div>
    </div>
    <div
      v-if="closable"
      :class="`${prefixCls}-close-btn`"
      role="button"
      tabindex="0"
      :aria-label="t('a11y.close')"
      @click="handleClose"
      @keydown="handleCloseKeydown"
    >
      <slot name="closeIconElement">
        <a-icon-hover>
          <slot name="closeIcon">
            <icon-close />
          </slot>
        </a-icon-hover>
      </slot>
    </div>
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
  import { useI18n } from '../locale';

  defineOptions({ name: 'Notification' });

  const props = defineProps({
    type: {
      type: String as PropType<MessageType>,
      default: 'info',
    },
    showIcon: {
      type: Boolean as PropType<boolean | undefined>,
      default: true,
    },
    closable: {
      type: Boolean as PropType<boolean | undefined>,
      default: false,
    },
    pauseOnHover: { type: Boolean as PropType<boolean | undefined>, default: true },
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
  });

  const emit = defineEmits<{ close: [] }>();

  const prefixCls = getPrefixCls('notification');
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
    resetOnHover: false,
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
</script>
