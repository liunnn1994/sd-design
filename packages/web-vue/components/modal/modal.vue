<template>
  <client-only>
    <teleport :to="teleportContainer" :disabled="!renderToBody">
      <div
        v-if="!unmountOnClose || computedVisible || mounted"
        v-show="computedVisible || mounted"
        :class="`${prefixCls}-container`"
        :style="{ zIndex }"
        v-bind="$attrs"
      >
        <transition :name="maskAnimationName" appear>
          <div
            v-if="mergedMask"
            v-show="computedVisible"
            ref="maskRef"
            :class="`${prefixCls}-mask`"
            :style="mergedMaskStyle"
            @mousedown="handleMaskMouseDown"
            @click="handleMaskClick"
          />
        </transition>
        <div
          ref="wrapperRef"
          :class="wrapperCls"
          @click.self="handleMaskClick"
          @mousedown.self="handleMaskMouseDown"
        >
          <transition
            :name="modalAnimationName"
            appear
            @after-enter="handleOpen"
            @after-leave="handleClose"
          >
            <div
              v-show="computedVisible"
              ref="modalRef"
              :class="modalCls"
              :style="mergedModalStyle"
              role="dialog"
              aria-modal="true"
              :aria-labelledby="hasTitle() ? titleId : undefined"
              :aria-describedby="bodyId"
              tabindex="-1"
            >
              <div
                v-if="!hideTitle && ($slots.title || title || mergedClosable)"
                :class="headerCls"
                @pointerdown="handleMoveDown"
              >
                <div
                  v-if="$slots.title || title"
                  :id="titleId"
                  :class="[
                    `${prefixCls}-title`,
                    `${prefixCls}-title-align-${mergedTitleAlign}`,
                    {
                      [`${prefixCls}-title-with-close`]: showCloseButton,
                    },
                  ]"
                >
                  <div v-if="messageType" :class="`${prefixCls}-title-icon`">
                    <icon-info-circle-fill v-if="messageType === 'info'" />
                    <icon-check-circle-fill v-if="messageType === 'success'" />
                    <icon-exclamation-circle-fill v-if="messageType === 'warning'" />
                    <icon-close-circle-fill v-if="messageType === 'error'" />
                  </div>
                  <Ellipsis
                    :class="`${prefixCls}-title-text`"
                    :tooltip="mergedTitleEllipsisTooltip"
                  >
                    <slot name="title">{{ title }}</slot>
                  </Ellipsis>
                </div>
                <div
                  v-if="!simple && mergedClosable"
                  tabindex="0"
                  role="button"
                  :aria-label="t('a11y.close')"
                  :class="`${prefixCls}-close-btn`"
                  @click="handleCancel"
                  @keydown="handleCancelKeydown"
                >
                  <icon-hover>
                    <icon-close />
                  </icon-hover>
                </div>
              </div>
              <div :id="bodyId" :class="[`${prefixCls}-body`, bodyClass]" :style="bodyStyle">
                <Skeleton v-if="loading" animation><SkeletonLine :rows="4" /></Skeleton>
                <slot v-else />
              </div>
              <div v-if="mergedFooter && !loading" :class="`${prefixCls}-footer`">
                <slot name="footer">
                  <sd-button
                    v-if="!mergedHideCancel"
                    v-bind="mergedCancelButtonProps"
                    @click="handleCancel"
                  >
                    {{ cancelDisplayText }}
                  </sd-button>
                  <sd-button
                    type="primary"
                    v-bind="mergedOkButtonProps"
                    :loading="mergedOkLoading"
                    @click="handleOk"
                  >
                    {{ okDisplayText }}
                  </sd-button>
                </slot>
              </div>
            </div>
          </transition>
        </div>
      </div>
    </teleport>
  </client-only>
</template>

<script setup lang="ts">
  import type { CSSProperties, PropType, StyleValue } from 'vue';
  import {
    computed,
    ref,
    watch,
    onMounted,
    onBeforeUnmount,
    toRefs,
    nextTick,
    getCurrentInstance,
    useSlots,
  } from 'vue';

  import { createConfirmationFoundation } from '@sdata/web-core/dialog/confirmation';
  import { createDialogFoundation, createDialogMask } from '@sdata/web-core/dialog/foundation';
  import { applyModalLayout } from '@sdata/web-core/dialog/layout';

  import type { EllipsisTooltipProps } from '../ellipsis';

  import ClientOnly from '../_components/client-only.vue';
  import IconHover from '../_components/icon-hover.vue';
  import { useConfigProviderProp } from '../_hooks/use-config-provider-prop';
  import { getFocusableElements, useFocusTrap } from '../_hooks/use-focus-trap';
  import { useOverflow } from '../_hooks/use-overflow';
  import usePopupManager from '../_hooks/use-popup-manager';
  import { useTeleportContainer } from '../_hooks/use-teleport-container';
  import { MessageType } from '../_utils/constant';
  import { getElement, off, on } from '../_utils/dom';
  import { getPrefixCls } from '../_utils/global-config';
  import { onActivate } from '../_utils/keyboard';
  import SdButton, { ButtonProps } from '../button';
  import Ellipsis from '../ellipsis';
  import IconCheckCircleFill from '../icon/icon-check-circle-fill';
  import IconClose from '../icon/icon-close';
  import IconCloseCircleFill from '../icon/icon-close-circle-fill';
  import IconExclamationCircleFill from '../icon/icon-exclamation-circle-fill';
  import IconInfoCircleFill from '../icon/icon-info-circle-fill';
  import { useI18n } from '../locale';
  import Skeleton, { SkeletonLine } from '../skeleton';
  import { useDraggable } from './hooks/use-draggable';

  defineOptions({ name: 'Modal', inheritAttrs: false });

  const props = defineProps({
    loading: Boolean,
    /**
     * @zh 对话框是否可见
     * @en Whether the modal is visible
     * @vModel
     */
    visible: {
      type: Boolean,
      default: undefined,
    },
    /**
     * @zh 对话框默认是否可见（非受控状态）
     * @en Whether the modal is visible by default (uncontrolled state)
     */
    defaultVisible: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 对话框的宽度，不设置的情况下会使用样式中的宽度值
     * @en The width of the dialog box, if not set, the width value in the style will be used
     * @version 2.12.0
     */
    width: {
      type: [Number, String],
    },
    /**
     * @zh 对话框的距离顶部的高度，居中显示开启的情况下不生效
     * @en The height from the top of the dialog box. It does not take effect when the center display is turned on.
     * @version 2.12.0
     */
    top: {
      type: [Number, String],
    },
    /**
     * @zh 是否显示遮罩层
     * @en Whether to show the mask
     */
    mask: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 标题
     * @en Title
     */
    title: {
      type: String,
    },
    /**
     * @zh 标题省略时的提示方式，默认使用组件 Tooltip，传 `false` 时使用浏览器原生 title。
     * @en Tooltip behavior when the title is ellipsized. Uses the component tooltip by default, or falls back to the native browser title when set to false.
     * @version 2.58.0
     */
    titleEllipsisTooltip: {
      type: [Boolean, Object] as PropType<boolean | EllipsisTooltipProps>,
      default: true,
    },
    /**
     * @zh 标题的水平对齐方向
     * @en horizontal alignment of the title
     * @version 2.17.0
     */
    titleAlign: {
      type: String as PropType<'start' | 'center'>,
      default: 'center',
    },
    /**
     * @zh 对话框是否居中显示
     * @en Whether the dialog box is displayed in the center
     */
    alignCenter: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 关闭时是否卸载节点
     * @en Whether to uninstall the node when close
     */
    unmountOnClose: Boolean,
    /**
     * @zh 是否点击遮罩层可以关闭对话框
     * @en Whether to close the modal when click the mask
     */
    maskClosable: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 是否隐藏取消按钮
     * @en Whether to hide the cancel button
     */
    hideCancel: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否开启简单模式
     * @en Whether to enable simple mode
     */
    simple: {
      type: Boolean,
      default: (props: { simple: boolean; notice: boolean }) => {
        return props.notice;
      },
    },
    /**
     * @zh 是否显示关闭按钮
     * @en Whether to show the close button
     */
    closable: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 确认按钮的内容
     * @en The content of the confirm button
     */
    okText: String,
    /**
     * @zh 取消按钮的内容
     * @en The content of the cancel button
     */
    cancelText: String,
    /**
     * @zh 确认按钮是否为加载中状态
     * @en Whether the confirm button is in the loading state
     */
    okLoading: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 确认按钮的Props
     * @en Props of confirm button
     */
    okButtonProps: {
      type: Object as PropType<ButtonProps>,
    },
    /**
     * @zh 取消按钮的Props
     * @en Props of cancel button
     */
    cancelButtonProps: {
      type: Object as PropType<ButtonProps>,
    },
    /**
     * @zh 是否展示页脚部分
     * @en Whether to show the footer
     */
    footer: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 对话框是否挂载在 `body` 元素下
     * @en Whether the modal is mounted under the `body` element
     */
    renderToBody: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 弹出框的挂载容器
     * @en Mount container for modal
     */
    popupContainer: {
      type: [String, Object] as PropType<string | HTMLElement>,
      default: 'body',
    },
    /**
     * @zh 蒙层的样式
     * @en Mask style
     */
    maskStyle: {
      type: Object as PropType<CSSProperties>,
    },
    /**
     * @zh 对话框的类名
     * @en The classname of the modal
     */
    modalClass: {
      type: [String, Array] as PropType<string | string[]>,
    },
    /**
     * @zh 对话框的样式
     * @en Modal style
     */
    modalStyle: {
      type: Object as PropType<CSSProperties>,
    },
    /**
     * @zh 触发 ok 事件前的回调函数。如果返回 false 则不会触发后续事件，也可使用 done 进行异步关闭。
     * @en The callback function before the ok event is triggered. If false is returned, subsequent events will not be triggered, and done can also be used to close asynchronously.
     * @version 2.7.0
     */
    onBeforeOk: {
      type: Function as PropType<
        (done: (closed: boolean) => void) => void | boolean | Promise<void | boolean>
      >,
    },
    /**
     * @zh 触发 cancel 事件前的回调函数。如果返回 false 则不会触发后续事件。
     * @en The callback function before the cancel event is triggered. If it returns false, no subsequent events will be triggered.
     * @version 2.7.0
     */
    onBeforeCancel: {
      type: Function as PropType<() => boolean>,
    },
    /**
     * @zh 是否支持 ESC 键关闭对话框
     * @en Whether to support the ESC key to close the dialog
     * @version 2.15.0
     */
    escToClose: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 是否支持拖动
     * @en Whether to support drag
     * @version 2.19.0
     */
    draggable: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否开启全屏
     * @en Whether to enable full screen
     * @version 2.19.0
     */
    fullscreen: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 遮罩层动画名字
     * @en Mask layer animation name
     * @defaultValue -
     * @version 2.24.0
     */
    maskAnimationName: {
      type: String,
      default: (props: Record<string, unknown>) => {
        if (props.fullscreen) {
          return 'fade-in-standard';
        }
        return 'fade-modal';
      },
    },
    /**
     * @zh 对话框动画名字
     * @en Modal animation name
     * @defaultValue -
     * @version 2.24.0
     */
    modalAnimationName: {
      type: String,
      default: (props: Record<string, unknown>) => {
        if (props.fullscreen) {
          return 'zoom-in';
        }
        return 'zoom-modal';
      },
    },
    /**
     * @zh 对话框内容部分的类名
     * @en The classname of the modal
     * @version 2.31.0
     */
    bodyClass: {
      type: [String, Array] as PropType<string | string[]>,
    },
    /**
     * @zh 对话框内容部分的样式
     * @en Modal style
     * @version 2.31.0
     */
    bodyStyle: {
      type: [String, Object, Array] as PropType<StyleValue>,
    },
    // private
    messageType: {
      type: String as PropType<MessageType>,
    },
    /**
     * @zh 是否隐藏标题
     * @en Whether to hide the title
     * @defaultValue false
     * @version 2.50.0
     */
    hideTitle: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits<{
    'update:visible': [_visible: boolean];
    /**
     * @zh 点击确定按钮时触发
     * @en Triggered when the OK button is clicked
     * @property {MouseEvent} ev
     */
    'ok': [_e: Event];
    /**
     * @zh 点击取消、关闭按钮时触发
     * @en Triggered when the cancel/close button is clicked
     * @property {MouseEvent | KeyboardEvent} ev
     */
    'cancel': [_e: Event];
    /**
     * @zh 对话框打开后（动画结束）触发
     * @en Triggered after the modal is opened (the animation ends)
     */
    'open': [];
    /**
     * @zh 对话框关闭后（动画结束）触发
     * @en Triggered after the modal is closed (the animation ends)
     */
    'close': [];
    /**
     * @zh 对话框打开前触发
     * @en Triggered before dialog is opened
     * @version 2.16.0
     */
    'beforeOpen': [];
    /**
     * @zh 对话框关闭前触发
     * @en Triggered before dialog is closed
     * @version 2.16.0
     */
    'beforeClose': [];
  }>();

  /**
   * @zh 标题
   * @en Title
   * @slot title
   */
  /**
   * @zh 页脚
   * @en Footer
   * @slot footer
   */
  const {
    fullscreen,
    popupContainer,
    alignCenter,
    mask,
    maskClosable,
    maskStyle,
    closable,
    titleAlign,
    top,
    footer,
    hideCancel,
    escToClose,
    draggable,
    okText,
    cancelText,
    okButtonProps,
    cancelButtonProps,
    titleEllipsisTooltip,
    width,
  } = toRefs(props);
  const prefixCls = getPrefixCls('modal');
  const { t } = useI18n();
  const slots = useSlots();
  const wrapperRef = ref<HTMLElement>();
  const modalRef = ref<HTMLElement>();
  const maskRef = ref<HTMLElement>();

  const titleId = `sd-modal-title-${getCurrentInstance()!.uid}`;
  const bodyId = `sd-modal-body-${getCurrentInstance()!.uid}`;
  const hasTitle = () => !props.hideTitle && (Boolean(props.title) || Boolean(slots.title));
  const { activate: activateFocusTrap, deactivate: deactivateFocusTrap } = useFocusTrap(modalRef, {
    // 打开时聚焦首个「非 close」可聚焦元素（close 按钮已在 Tab 序列中，但不作首焦，避免一打开就停在 X 上）
    initialFocus: (c) => getFocusableElements(c).find((el) => !el.closest('.sd-modal-close-btn')),
  });

  const { mergedValue: mergedMask } = useConfigProviderProp(mask!, {
    propNames: ['mask'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.mask,
  });
  const { mergedValue: mergedMaskClosable } = useConfigProviderProp(maskClosable!, {
    propNames: ['maskClosable', 'mask-closable'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.maskClosable,
  });
  const { mergedValue: mergedMaskStyle } = useConfigProviderProp(maskStyle!, {
    propNames: ['maskStyle', 'mask-style'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.maskStyle,
  });
  const { mergedValue: mergedAlignCenter } = useConfigProviderProp(alignCenter!, {
    propNames: ['alignCenter', 'align-center'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.alignCenter,
  });
  const { mergedValue: mergedEscToClose } = useConfigProviderProp(escToClose!, {
    propNames: ['escToClose', 'esc-to-close'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.escToClose,
  });
  const { mergedValue: mergedDraggableBase } = useConfigProviderProp(draggable!, {
    propNames: ['draggable'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.draggable,
  });
  const { mergedValue: mergedClosable } = useConfigProviderProp(closable!, {
    propNames: ['closable'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.closable,
  });
  const { mergedValue: mergedTitleAlign } = useConfigProviderProp(titleAlign!, {
    propNames: ['titleAlign', 'title-align'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.titleAlign,
  });
  const { mergedValue: mergedTop } = useConfigProviderProp(top!, {
    propNames: ['top'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.top,
  });
  const { mergedValue: mergedFooter } = useConfigProviderProp(footer!, {
    propNames: ['footer'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.footer,
  });
  const { mergedValue: mergedHideCancel } = useConfigProviderProp(hideCancel!, {
    propNames: ['hideCancel', 'hide-cancel'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.hideCancel,
  });
  const { mergedValue: mergedOkText } = useConfigProviderProp(okText!, {
    propNames: ['okText', 'ok-text'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.okText,
  });
  const { mergedValue: mergedCancelText } = useConfigProviderProp(cancelText!, {
    propNames: ['cancelText', 'cancel-text'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.cancelText,
  });
  const { mergedValue: mergedOkButtonProps } = useConfigProviderProp(okButtonProps!, {
    propNames: ['okButtonProps', 'ok-button-props'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.okButtonProps,
  });
  const { mergedValue: mergedCancelButtonProps } = useConfigProviderProp(cancelButtonProps!, {
    propNames: ['cancelButtonProps', 'cancel-button-props'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.cancelButtonProps,
  });
  const { mergedValue: mergedTitleEllipsisTooltip } = useConfigProviderProp(titleEllipsisTooltip!, {
    propNames: ['titleEllipsisTooltip', 'title-ellipsis-tooltip'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.titleEllipsisTooltip,
  });
  const { mergedValue: mergedWidth } = useConfigProviderProp(width!, {
    propNames: ['width'],
    getGlobalValue: (configProviderCtx) => configProviderCtx?.modal?.width,
  });

  const _visible = ref(props.defaultVisible);
  const computedVisible = computed(() => props.visible ?? _visible.value);
  const _okLoading = ref(false);
  const mergedOkLoading = computed(() => props.okLoading || _okLoading.value);
  const mergedDraggable = computed(() => Boolean(mergedDraggableBase.value) && !props.fullscreen);
  const mergedAlignCenterBoolean = computed(() => Boolean(mergedAlignCenter.value));
  const showCloseButton = computed(() => !props.simple && mergedClosable.value);

  const { teleportContainer, containerRef } = useTeleportContainer({
    popupContainer,
    visible: computedVisible,
  });

  const mounted = ref(computedVisible.value);

  const okDisplayText = computed(() => mergedOkText.value || t('modal.okText'));
  const cancelDisplayText = computed(() => mergedCancelText.value || t('modal.cancelText'));

  const {
    zIndex,
    isLastDialog,
    close: releasePopup,
  } = usePopupManager('dialog', {
    visible: computedVisible,
  });

  let globalKeyDownListener = false;

  const handleGlobalKeyDown = (ev: KeyboardEvent) => dialog.escape(ev);

  const addGlobalKeyDownListener = () => {
    if (mergedEscToClose.value && !globalKeyDownListener) {
      globalKeyDownListener = true;
      on(document.documentElement, 'keydown', handleGlobalKeyDown);
    }
  };

  const removeGlobalKeyDownListener = () => {
    globalKeyDownListener = false;
    off(document.documentElement, 'keydown', handleGlobalKeyDown);
  };

  const { position, handleMoveDown } = useDraggable({
    wrapperRef,
    modalRef,
    draggable: mergedDraggable,
    alignCenter: mergedAlignCenterBoolean,
  });

  const confirmation = createConfirmationFoundation<[Event]>({
    callbacks: props,
    get loading() {
      return _okLoading.value;
    },
    setLoading(value) {
      _okLoading.value = value;
    },
    setVisible(value) {
      _visible.value = value;
    },
    onVisibleChange(value) {
      emit('update:visible', value);
    },
    onOk(event) {
      emit('ok', event);
    },
    onCancel(event) {
      emit('cancel', event);
    },
  });
  const handleOk = confirmation.ok;
  const handleCancel = confirmation.cancel;

  const handleCancelKeydown = onActivate(handleCancel);

  const maskFoundation = createDialogMask({
    get mask() {
      return mergedMask.value;
    },
    get closable() {
      return mergedMaskClosable.value;
    },
    isMaskTarget: (event) => event.target === maskRef.value,
    isWrapperTarget: (event) => event.target === wrapperRef.value,
    cancel: handleCancel,
  });
  const handleMaskMouseDown = maskFoundation.down;
  const handleMaskClick = maskFoundation.click;

  const { setOverflowHidden, resetOverflow } = useOverflow(containerRef);

  const dialog = createDialogFoundation({
    get visible() {
      return computedVisible.value;
    },
    get inner() {
      return _visible.value;
    },
    get escToClose() {
      return mergedEscToClose.value;
    },
    setInner(value) {
      _visible.value = value;
    },
    setMounted(value) {
      mounted.value = value;
    },
    isLastDialog,
    cancel: handleCancel,
    invalidate: confirmation.invalidate,
    onBeforeOpen() {
      emit('beforeOpen');
    },
    onBeforeClose() {
      emit('beforeClose');
    },
    onOpen() {
      emit('open');
    },
    onClose() {
      emit('close');
    },
    beforeOpening() {
      maskFoundation.reset();
    },
    beforeClosed() {
      if (mergedDraggable.value) position.value = undefined;
    },
    lockOverflow: setOverflowHidden,
    resetOverflow,
    addKeyListener: addGlobalKeyDownListener,
    removeKeyListener: removeGlobalKeyDownListener,
    activateFocus() {
      void nextTick(() => activateFocusTrap());
    },
    deactivateFocus: deactivateFocusTrap,
    releasePopup,
  });
  const handleOpen = dialog.opened;
  const handleClose = dialog.closed;

  onMounted(() => {
    containerRef.value = getElement(props.popupContainer);
    dialog.mount();
  });
  onBeforeUnmount(dialog.dispose);
  watch(computedVisible, dialog.syncVisible);
  watch(mergedEscToClose, dialog.syncEsc);

  watch(fullscreen, () => {
    if (position.value) {
      position.value = undefined;
    }
  });

  const wrapperCls = computed(() => [
    `${prefixCls}-wrapper`,
    {
      [`${prefixCls}-wrapper-align-center`]: mergedAlignCenterBoolean.value && !props.fullscreen,
      [`${prefixCls}-wrapper-moved`]: Boolean(position.value),
    },
  ]);

  const headerCls = computed(() => [
    `${prefixCls}-header`,
    {
      [`${prefixCls}-header-with-close`]: showCloseButton.value,
    },
  ]);

  const modalCls = computed(() => [
    `${prefixCls}`,
    props.modalClass,
    {
      [`${prefixCls}-simple`]: props.simple,
      [`${prefixCls}-draggable`]: mergedDraggable.value,
      [`${prefixCls}-fullscreen`]: props.fullscreen,
    },
  ]);

  const mergedModalStyle = computed(() => {
    const style: CSSProperties = {
      ...props.modalStyle,
    };
    return applyModalLayout(style, {
      width: mergedWidth.value,
      fullscreen: props.fullscreen,
      alignCenter: mergedAlignCenterBoolean.value,
      top: mergedTop.value,
      position: position.value,
    });
  });
</script>
