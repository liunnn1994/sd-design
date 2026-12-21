<template>
  <Trigger
    :class="[prefixCls, { [`${prefixCls}-mouse-through`]: mouseThrough && !overflowing }]"
    :trigger="['hover', 'focus']"
    :position="position"
    :popup-visible="computedPopupVisible"
    :disabled="disabled"
    :popup-offset="10"
    :show-arrow="showArrow"
    :content-class="contentCls"
    :content-style="computedContentStyle"
    :arrow-class="arrowCls"
    :arrow-style="computedArrowStyle"
    :popup-container="popupContainer"
    :floating-options="floatingOptions"
    animation-name="zoom-in-fade-out"
    auto-fit-transform-origin
    auto-fit-popup-size
    role="tooltip"
    aria-describedby-popup
    @popup-visible-change="handlePopupVisibleChange"
  >
    <slot />
    <template #content>
      <Scrollbar
        :outer-class="`${prefixCls}-scrollbar`"
        :events="{ initialized: updateOverflow, updated: updateOverflow }"
      >
        <slot name="content">{{ content }}</slot>
      </Scrollbar>
    </template>
  </Trigger>
</template>

<script setup lang="ts">
  import type { OverlayScrollbars } from 'overlayscrollbars';

  import { computed, CSSProperties, ref } from 'vue';

  import { createPopupWrapperFoundation } from '@sdata/web-core/trigger/compat-state';

  import type { TooltipProps } from './interface';

  import { getPrefixCls } from '../_utils/global-config';
  import Scrollbar from '../scrollbar';
  import Trigger from '../trigger';

  defineOptions({ name: 'Tooltip' });

  const props = withDefaults(defineProps<TooltipProps>(), {
    popupVisible: undefined,
    defaultPopupVisible: false,
    showArrow: true,
    disabled: false,
    mouseThrough: true,
    position: 'top',
    mini: false,
  });

  const emit = defineEmits<{
    'update:popupVisible': [_visible: boolean];
    /**
     * @zh 文字气泡显示状态改变时触发
     * @en Emitted when the tooltip display status changes
     * @param {boolean} visible
     */
    'popupVisibleChange': [_visible: boolean];
  }>();
  /**
   * @zh 内容
   * @en Content
   * @slot content
   */

  const prefixCls = getPrefixCls('tooltip');
  const overflowing = ref(false);
  const updateOverflow = (instance: OverlayScrollbars) => {
    const { hasOverflow } = instance.state();
    overflowing.value = hasOverflow.x || hasOverflow.y;
  };

  const _popupVisible = ref(props.defaultPopupVisible);
  const foundation = createPopupWrapperFoundation(
    {
      get popupVisible() {
        return props.popupVisible;
      },
      get localVisible() {
        return _popupVisible.value;
      },
      set localVisible(value) {
        _popupVisible.value = value;
      },
    },
    (visible) => emit('update:popupVisible', visible),
    (visible) => emit('popupVisibleChange', visible),
  );
  const computedPopupVisible = computed(foundation.getVisible);

  const handlePopupVisibleChange = foundation.handlePopupVisibleChange;

  const contentCls = computed(() => [
    `${prefixCls}-content`,
    props.contentClass,
    { [`${prefixCls}-mini`]: props.mini },
  ]);

  const computedContentStyle = computed<CSSProperties | undefined>(() => {
    if (props.backgroundColor || props.contentStyle) {
      return {
        backgroundColor: props.backgroundColor,
        ...props.contentStyle,
      };
    }
    return undefined;
  });

  const arrowCls = computed(() => [`${prefixCls}-popup-arrow`, props.arrowClass]);

  const computedArrowStyle = computed<CSSProperties | undefined>(() => {
    if (props.backgroundColor || props.arrowStyle) {
      return {
        backgroundColor: props.backgroundColor,
        ...props.arrowStyle,
      };
    }
    return undefined;
  });
</script>
