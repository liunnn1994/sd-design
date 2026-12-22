<template>
  <component :is="tooltipWrapper" v-bind="tooltipBindings">
    <a
      v-if="href"
      :data-kubai-trigger="$slots.icon ? '' : undefined"
      :aria-disabled="mergedDisabled || undefined"
      v-bind="$attrs"
      ref="buttonRef"
      :class="[cls, { [`${prefixCls}-only-icon`]: $slots.icon && !$slots.default }]"
      :href="mergedDisabled || loading ? undefined : href"
      @click="handleClick"
      @focus="ellipsisRef?.setFocused(true)"
      @blur="ellipsisRef?.setFocused(false)"
    >
      <span v-if="loading || $slots.icon" ref="iconRef" :class="`${prefixCls}-icon`">
        <icon-loading v-if="loading" spin />
        <ParentIcon v-else><slot name="icon" /></ParentIcon>
      </span>
      <PerformantEllipsis
        v-if="ellipsis && $slots.default"
        ref="ellipsisRef"
        :class="`${prefixCls}-content`"
        :line-clamp="ellipsisLineClamp"
        :expand-trigger="ellipsisExpandTrigger"
        :tooltip="hasTooltip ? false : ellipsisTooltip"
        :title="hasTooltip ? '' : undefined"
      >
        <slot />
        <template v-if="$slots['ellipsis-tooltip']" #tooltip>
          <slot name="ellipsis-tooltip" />
        </template>
      </PerformantEllipsis>
      <slot v-else-if="!isTwoCNChar" />
      <span v-else><slot /></span>
      <span v-if="$slots['sr-only']" :class="`${prefixCls}-sr-only`">
        <slot name="sr-only" />
      </span>
    </a>
    <button
      v-else
      :data-kubai-trigger="$slots.icon ? '' : undefined"
      v-bind="$attrs"
      ref="buttonRef"
      :class="[cls, { [`${prefixCls}-only-icon`]: $slots.icon && !$slots.default }]"
      :type="htmlType"
      :disabled="mergedDisabled"
      :autofocus="autofocus"
      @click="handleClick"
      @focus="ellipsisRef?.setFocused(true)"
      @blur="ellipsisRef?.setFocused(false)"
    >
      <span v-if="loading || $slots.icon" ref="iconRef" :class="`${prefixCls}-icon`">
        <icon-loading v-if="loading" :spin="true" />
        <ParentIcon v-else><slot name="icon" /></ParentIcon>
      </span>
      <PerformantEllipsis
        v-if="ellipsis && $slots.default"
        ref="ellipsisRef"
        :class="`${prefixCls}-content`"
        :line-clamp="ellipsisLineClamp"
        :expand-trigger="ellipsisExpandTrigger"
        :tooltip="hasTooltip ? false : ellipsisTooltip"
        :title="hasTooltip ? '' : undefined"
      >
        <slot />
        <template v-if="$slots['ellipsis-tooltip']" #tooltip>
          <slot name="ellipsis-tooltip" />
        </template>
      </PerformantEllipsis>
      <slot v-else-if="!isTwoCNChar" />
      <span v-else><slot /></span>
      <span v-if="$slots['sr-only']" :class="`${prefixCls}-sr-only`">
        <slot name="sr-only" />
      </span>
    </button>
    <template v-if="$slots.tooltip" #content>
      <slot name="tooltip" />
    </template>
  </component>
</template>

<script setup lang="ts">
  import type { PropType } from 'vue';
  import {
    cloneVNode,
    computed,
    defineComponent,
    toRefs,
    inject,
    ref,
    onMounted,
    onUpdated,
    onBeforeUpdate,
    watchPostEffect,
    watchEffect,
    useSlots,
  } from 'vue';

  import {
    createButtonTextFoundation,
    getButtonText,
    observeButtonIconSpacing,
  } from '@sdata/web-core/button/text';
  import { createPressableFoundation } from '@sdata/web-core/interaction/pressable';

  import type { EllipsisTooltipProps } from '../ellipsis';
  import type { TooltipProps } from '../tooltip';

  import ParentIcon from '../_components/parent-icon';
  import { useFormItem } from '../_hooks/use-form-item';
  import { useSize } from '../_hooks/use-size';
  import { Status, Size, BorderShape } from '../_utils/constant';
  import { getPrefixCls } from '../_utils/global-config';
  import { isString } from '../_utils/is';
  import { configProviderInjectionKey } from '../config-provider/context';
  import { PerformantEllipsis } from '../ellipsis';
  import IconLoading from '../icon/icon-loading';
  import Tooltip from '../tooltip';
  import { ButtonTypes } from './constants';
  import { buttonGroupInjectionKey } from './context';

  defineOptions({ name: 'Button', inheritAttrs: false });

  const props = defineProps({
    iconPlacement: String as PropType<'start' | 'end'>,
    /**
     * @zh 按钮的类型，分为五种：次要按钮、主要按钮、虚框按钮、线性按钮、文字按钮。
     * @en Button types are divided into five types: secondary, primary, dashed, outline and text.
     * @defaultValue 'secondary'
     */
    type: {
      type: String as PropType<ButtonTypes | undefined>,
    },
    /**
     * @zh 按钮的形状
     * @en Button shape
     */
    shape: {
      type: String as PropType<BorderShape | undefined>,
    },
    /**
     * @zh 按钮的状态
     * @en Button state
     * @values 'normal','warning','success','danger'
     * @defaultValue 'normal'
     */
    status: {
      type: String as PropType<Status | undefined>,
    },
    /**
     * @zh 按钮的尺寸
     * @en Button size
     * @values 'mini','small','medium','large'
     * @defaultValue 'medium'
     */
    size: {
      type: String as PropType<Size | undefined>,
    },
    /**
     * @zh 按钮的宽度是否随容器自适应。
     * @en Whether the width of the button adapts to the container.
     */
    long: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 按钮是否为加载中状态
     * @en Whether the button is in the loading state
     */
    loading: {
      type: Boolean as PropType<boolean | undefined>,
      default: false,
    },
    /**
     * @zh 当 loading 的时候，不改变按钮的宽度。
     * @en The width of the button remains unchanged on loading.
     */
    loadingFixedWidth: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 按钮是否禁用
     * @en Whether the button is disabled
     * @defaultValue false
     */
    disabled: {
      type: Boolean as PropType<boolean | undefined>,
    },
    /**
     * @zh 设置 `button` 的原生 `type` 属性，可选值参考 [HTML标准](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#attr-type "_blank")
     * @en Set the native `type` attribute of `button`, optional values refer to [HTML](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#attr-type "_blank")
     */
    htmlType: {
      type: String as PropType<HTMLButtonElement['type']>,
      default: 'button',
    },
    /**
     * @zh 设置 `button` 的原生 `autofocus` 属性，可选值参考 [HTML标准](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#attr-type "_blank")
     * @en Set the native `autofocus` attribute of `button`, optional values refer to [HTML](https://developer.mozilla.org/en-US/docs/Web/HTML/Element/button#attr-type "_blank")
     */
    autofocus: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 设置跳转链接。设置此属性时，按钮渲染为a标签。
     * @en Set up a jump link. When this property is set, the button is rendered as `<a>`
     */
    href: String,
    /**
     * @zh 是否开启默认内容省略
     * @en Whether to enable ellipsis for the default slot content
     */
    ellipsis: { type: Boolean as PropType<boolean | undefined>, default: true },
    /**
     * @zh 默认内容省略的最大显示行数
     * @en Maximum number of displayed lines for ellipsis content
     */
    ellipsisLineClamp: { type: [Number, String] as PropType<number | string>, default: undefined },
    /**
     * @zh 省略内容的展开触发方式
     * @en Trigger mode for ellipsis expansion
     */
    ellipsisExpandTrigger: { type: String as PropType<'click'>, default: undefined },
    /**
     * @zh 省略时是否展示提示。可传入 Tooltip 属性。
     * @en Whether to show a tooltip when ellipsis is active. Tooltip props are supported.
     */
    ellipsisTooltip: {
      type: [Boolean, Object] as PropType<boolean | EllipsisTooltipProps | undefined>,
      default: true,
    },
    /**
     * @zh 按钮的文字气泡配置。传入字符串时作为气泡内容；传入对象时可完整继承 Tooltip 的所有属性。
     * @en Tooltip configuration for the button. A string is used as the tooltip content; an object inherits all Tooltip props.
     */
    tooltip: {
      type: [String, Object] as PropType<string | TooltipProps | undefined>,
    },
  });

  const emit = defineEmits<{
    /**
     * @zh 点击按钮时触发
     * @en Emitted when the button is clicked
     * @property {MouseEvent} ev
     */
    click: [_ev: MouseEvent];
  }>();

  /**
   * @zh 图标
   * @en Icon
   * @slot icon
   */
  /**
   * @zh 自定义省略提示内容
   * @en Custom ellipsis tooltip content
   * @slot ellipsis-tooltip
   */
  /**
   * @zh 仅供屏幕阅读器读取的按钮文本
   * @en Button text for screen readers only
   * @slot sr-only
   */
  const { size, disabled } = toRefs(props);
  const prefixCls = getPrefixCls('btn');

  // 未设置 tooltip 时透传默认插槽，避免引入 Tooltip/Trigger 的额外开销。
  // 以单根 vnode 形式克隆插槽首个子节点并显式合并 attrs：返回数组会被当作
  // fragment，导致透传 attrs（class、aria-label 等）丢失，且 $el 指向注释
  // 节点，破坏依赖它的父组件（Affix/Mention 的 ResizeObserver、Copy/Tour
  // 的 class 透传）。inheritAttrs:false 避免与手动合并重复应用。
  const PassThrough = defineComponent({
    name: 'ButtonPassThrough',
    inheritAttrs: false,
    setup:
      (_, { slots, attrs }) =>
      () => {
        const vnodes = slots.default?.();
        return vnodes?.length ? cloneVNode(vnodes[0], attrs) : undefined;
      },
  });

  const slots = useSlots();
  const hasTooltip = ref(false);
  const syncTooltip = () => {
    hasTooltip.value = props.tooltip != null || Boolean(slots.tooltip);
  };
  watchEffect(syncTooltip);
  onBeforeUpdate(syncTooltip);
  const tooltipWrapper = computed(() => (hasTooltip.value ? Tooltip : PassThrough));
  const tooltipBindings = computed(() => {
    if (!hasTooltip.value) {
      return undefined;
    }
    const tooltip = props.tooltip;
    if (isString(tooltip)) {
      return { content: tooltip };
    }
    return tooltip ?? {};
  });
  const configContext = inject(configProviderInjectionKey, undefined);
  const groupContext = inject(buttonGroupInjectionKey, undefined);
  const autoInsertSpaceInButton = computed(() => Boolean(configContext?.autoInsertSpaceInButton));
  const _size = computed(() => size!.value ?? groupContext?.size);
  const _disabled = computed(() => Boolean(disabled?.value || groupContext?.disabled));
  const { mergedSize: _mergedSize, mergedDisabled } = useFormItem({
    size: _size,
    disabled: _disabled,
  });
  const { mergedSize } = useSize(_mergedSize);
  const buttonRef = ref<HTMLAnchorElement | HTMLButtonElement>();
  const iconRef = ref<HTMLSpanElement>();
  const ellipsisRef = ref<InstanceType<typeof PerformantEllipsis>>();
  const isTwoCNChar = ref(false);

  watchPostEffect((onCleanup) => {
    if (!iconRef.value || !ellipsisRef.value) return;
    onCleanup(
      observeButtonIconSpacing(
        iconRef.value,
        `${prefixCls}-content`,
        getPrefixCls('ellipsis-content'),
      ),
    );
  });

  const { updateIsTwoCNChar } = createButtonTextFoundation(
    {
      get autoInsertSpace() {
        return autoInsertSpaceInButton.value;
      },
      get isTwoCNChar() {
        return isTwoCNChar.value;
      },
      set isTwoCNChar(value) {
        isTwoCNChar.value = value;
      },
    },
    () => getButtonText(buttonRef.value),
  );

  onMounted(updateIsTwoCNChar);
  onUpdated(updateIsTwoCNChar);

  const cls = computed(() => [
    prefixCls,
    `${prefixCls}-${props.type ?? groupContext?.type ?? 'secondary'}`,
    `${prefixCls}-shape-${props.shape ?? groupContext?.shape ?? 'square'}`,
    `${prefixCls}-size-${mergedSize.value}`,
    `${prefixCls}-status-${props.status ?? groupContext?.status ?? 'normal'}`,
    {
      [`${prefixCls}-long`]: props.long,
      [`${prefixCls}-loading`]: props.loading,
      [`${prefixCls}-icon-end`]: props.iconPlacement === 'end',
      [`${prefixCls}-loading-fixed-width`]: props.loadingFixedWidth,
      [`${prefixCls}-disabled`]: mergedDisabled.value,
      [`${prefixCls}-link`]: isString(props.href),
      [`${prefixCls}-two-chinese-chars`]: autoInsertSpaceInButton.value && isTwoCNChar.value,
    },
  ]);

  const { handleClick } = createPressableFoundation<MouseEvent>(
    {
      get disabled() {
        return mergedDisabled.value;
      },
      get loading() {
        return props.loading;
      },
    },
    (ev) => emit('click', ev),
  );
</script>
