<template>
  <Trigger
    :popup-visible="computedPopupVisible"
    animation-name="slide-dynamic-origin"
    auto-fit-transform-origin
    :trigger="trigger"
    :position="position"
    :popup-offset="4"
    :popup-container="popupContainer"
    :virtual-reference="virtualReference"
    :floating-options="floatingOptions"
    :opened-class="`${prefixCls}-open`"
    esc-to-close
    aria-has-popup="menu"
    @popup-visible-change="handlePopupVisibleChange"
  >
    <slot />
    <template #content>
      <DropdownPanel
        :trigger="trigger"
        :is-empty="isEmpty"
        @scroll="handlePanelScroll"
        @reach-bottom="handlePanelReachBottom"
      >
        <template v-if="$slots.header" #header>
          <slot name="header" />
        </template>
        <slot name="content" />
        <template v-if="$slots.footer" #footer>
          <slot name="footer" />
        </template>
      </DropdownPanel>
    </template>
  </Trigger>
</template>

<script setup lang="ts">
  import { PropType, provide, reactive, toRefs } from 'vue';

  import { createDropdownFoundation } from '@sdata/web-core/dropdown/foundation';

  import type { FloatingOptions } from '../_utils/floating';

  import { useTrigger } from '../_hooks/use-trigger';
  import { TriggerEvent } from '../_utils/constant';
  import { getPrefixCls } from '../_utils/global-config';
  import Trigger from '../trigger';
  import { dropdownInjectionKey } from './context';
  import DropdownPanel from './dropdown-panel.vue';
  import { DropdownPosition } from './interface';

  defineOptions({ name: 'Dropdown' });

  const props = defineProps({
    /**
     * @zh 弹出框是否可见
     * @en Whether the popup is visible
     * @vModel
     */
    popupVisible: {
      type: Boolean,
      default: undefined,
    },
    /**
     * @zh 弹出框默认是否可见（非受控模式）
     * @en Whether the popup is visible by default (uncontrolled mode)
     */
    defaultPopupVisible: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 触发方式
     * @en Trigger method
     * @values 'hover','click','focus','contextMenu'
     */
    trigger: {
      type: [String, Array] as PropType<TriggerEvent | TriggerEvent[]>,
      default: 'click',
    },
    /**
     * @zh 弹出位置
     * @en Popup position
     * @values 'top','tl','tr','bottom','bl','br'
     */
    position: {
      type: String as PropType<DropdownPosition>,
      default: 'bottom',
    },
    /**
     * @zh 弹出框的挂载容器
     * @en Mount container for popup
     */
    popupContainer: {
      type: [String, Object] as PropType<string | HTMLElement | undefined>,
    },
    virtualReference: Object as PropType<import('@floating-ui/vue').VirtualElement>,
    floatingOptions: {
      type: Object as PropType<FloatingOptions | undefined>,
    },
    /**
     * @zh 弹出框最大高度
     * @en Maximum height of the popup
     * @version 2.29.0
     */
    popupMaxHeight: {
      type: [Boolean, Number],
      default: true,
    },
    /**
     * @zh 是否在用户选择后隐藏弹出框
     * @en Whether to hide popup when the user selects
     * @version 2.43.0
     */
    hideOnSelect: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 下拉内容是否为空（为空时面板显示空态、隐藏页脚）
     * @en Whether the dropdown content is empty (shows the empty state and hides the footer)
     */
    isEmpty: {
      type: Boolean,
      default: false,
    },
  });

  const emit = defineEmits<{
    'update:popupVisible': [_visible: boolean];
    /**
     * @zh 下拉框显示状态发生改变时触发
     * @en Triggered when the display status of the drop-down box changes
     * @param {boolean} visible
     */
    'popupVisibleChange': [_visible: boolean];
    /**
     * @zh 用户选择时触发
     * @en Triggered when the user selects
     * @param {string | number | Record<string, unknown> | undefined } value
     * @param {Event} ev
     */
    'select': [_value: string | number | Record<string, unknown> | undefined, _ev: Event];
    /**
     * @zh 面板滚动时触发
     * @en Triggered when the panel scrolls
     * @param {Event} ev
     */
    'scroll': [_e: Event];
    /**
     * @zh 面板滚动到底部时触发
     * @en Triggered when the panel is scrolled to the bottom
     * @param {Event} ev
     */
    'reachBottom': [_e: Event];
  }>();
  /**
   * @zh 页眉
   * @en Header
   * @slot header
   */
  /**
   * @zh 内容
   * @en Content
   * @slot content
   */
  /**
   * @zh 页脚
   * @en Footer
   * @slot footer
   * @version 2.10.0
   */

  const { defaultPopupVisible, popupVisible, popupMaxHeight } = toRefs(props);
  const prefixCls = getPrefixCls('dropdown');

  const emitVisibleChange = (
    event: 'update:popupVisible' | 'popupVisibleChange' | 'update:show' | 'showChange',
    visible: boolean,
  ) => {
    if (event === 'update:popupVisible') {
      emit('update:popupVisible', visible);
    } else if (event === 'popupVisibleChange') {
      emit('popupVisibleChange', visible);
    }
  };

  const { computedPopupVisible, handlePopupVisibleChange } = useTrigger({
    defaultPopupVisible,
    popupVisible,
    emit: emitVisibleChange,
  });

  const { handleOptionClick } = createDropdownFoundation(
    {
      get hideOnSelect() {
        return props.hideOnSelect;
      },
    },
    (value, ev) => emit('select', value, ev),
    handlePopupVisibleChange,
  );

  // 面板的 isEmpty / scroll / reachBottom 通过 Dropdown 本体透出
  const handlePanelScroll = (ev: Event) => {
    emit('scroll', ev);
  };

  const handlePanelReachBottom = (ev: Event) => {
    emit('reachBottom', ev);
  };

  provide(
    dropdownInjectionKey,
    reactive({
      popupMaxHeight,
      onOptionClick: handleOptionClick,
    }),
  );
</script>
