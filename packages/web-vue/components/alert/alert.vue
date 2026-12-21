<template>
  <transition name="zoom-in-top" @after-leave="handleAfterLeave">
    <div
      v-if="visible"
      role="alert"
      :class="[cls, { [`${prefixCls}-with-title`]: Boolean(title || $slots.title) }]"
    >
      <div
        v-if="showIcon && !(type === 'normal' && !$slots.icon)"
        aria-hidden="true"
        :class="`${prefixCls}-icon`"
      >
        <slot name="icon">
          <icon-info-circle-fill v-if="type === 'info'" />
          <icon-check-circle-fill v-else-if="type === 'success'" />
          <icon-exclamation-circle-fill v-else-if="type === 'warning'" />
          <icon-close-circle-fill v-else-if="type === 'error'" />
        </slot>
      </div>
      <div :class="`${prefixCls}-body`">
        <div v-if="title || $slots.title" :class="`${prefixCls}-title`">
          <slot name="title">
            {{ title }}
          </slot>
        </div>
        <div :class="`${prefixCls}-content`">
          <slot />
        </div>
      </div>
      <div v-if="$slots.action" :class="`${prefixCls}-action`">
        <slot name="action" />
      </div>
      <div
        v-if="closable"
        tabindex="0"
        role="button"
        :aria-label="t('a11y.close')"
        :class="`${prefixCls}-close-btn`"
        @click="handleClose"
        @keydown="onCloseKeydown"
      >
        <slot name="close-element">
          <icon-hover>
            <icon-close />
          </icon-hover>
        </slot>
      </div>
    </div>
  </transition>
</template>

<script setup lang="ts">
  import type { PropType } from 'vue';
  import { computed, ref } from 'vue';

  import { createAlertFoundation } from '@sdata/web-core/alert/foundation';

  import IconHover from '../_components/icon-hover.vue';
  import { MessageType } from '../_utils/constant';
  import { getPrefixCls } from '../_utils/global-config';
  import IconCheckCircleFill from '../icon/icon-check-circle-fill';
  import IconClose from '../icon/icon-close';
  import IconCloseCircleFill from '../icon/icon-close-circle-fill';
  import IconExclamationCircleFill from '../icon/icon-exclamation-circle-fill';
  import IconInfoCircleFill from '../icon/icon-info-circle-fill';
  import { useI18n } from '../locale';

  defineOptions({ name: 'Alert' });

  const props = defineProps({
    beforeClose: Function as PropType<(event: Event) => boolean | Promise<boolean>>,
    /**
     * @zh 警告提示的类型。2.41.0 新增 `normal` 类型
     * @en Type of the alert. 2.41.0 Added `normal` type
     * @values info, success, warning, error, normal
     */
    type: {
      type: String as PropType<MessageType | 'normal'>,
      default: 'info',
    },
    /**
     * @zh 是否展示图标
     * @en Whether to show the icon
     */
    showIcon: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 是否展示关闭按钮
     * @en Whether to show the close button
     */
    closable: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 警告提示的标题
     * @en The title of the alert
     */
    title: String,
    /**
     * @zh 是否作为顶部公告使用（去除边框和圆角）
     * @en Whether to use as the top announcement (remove the border and rounded corners)
     */
    banner: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 内容是否居中显示
     * @en Whether the content is displayed in the center
     */
    center: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits<{
    /**
     * @zh 点击关闭按钮时触发
     * @en Triggered when the close button is clicked
     * @param {Event} ev
     */
    close: [_ev: Event];
    /**
     * @zh 关闭动画结束后触发
     * @en Triggered after the close animation ends
     */
    afterClose: [];
  }>();

  /**
   * @zh 标题
   * @en Title
   * @slot title
   */
  /**
   * @zh 图标
   * @en Icon
   * @slot icon
   */
  /**
   * @zh 操作项
   * @en Actions
   * @slot action
   */
  /**
   * @zh 关闭元素
   * @en Close element
   * @slot close-element
   * @version 2.36.0
   */

  const { t } = useI18n();

  const prefixCls = getPrefixCls('alert');
  const visible = ref(true);

  const { handleClose, onCloseKeydown, handleAfterLeave } = createAlertFoundation(
    {
      get beforeClose() {
        return props.beforeClose;
      },
      get visible() {
        return visible.value;
      },
      set visible(value) {
        visible.value = value;
      },
    },
    (ev) => emit('close', ev),
    () => emit('afterClose'),
  );

  const cls = computed(() => [
    prefixCls,
    `${prefixCls}-${props.type}`,
    {
      [`${prefixCls}-banner`]: props.banner,
      [`${prefixCls}-center`]: props.center,
    },
  ]);
</script>
