<template>
  <li
    :data-kubai-trigger="$slots.icon ? '' : undefined"
    ref="liRef"
    :class="[cls, { [`${prefixCls}-has-suffix`]: Boolean($slots.suffix) }]"
    role="menuitem"
    :aria-disabled="disabled || undefined"
    :tabindex="disabled ? undefined : -1"
    @click="handleClick"
  >
    <span v-if="$slots.icon" :class="`${prefixCls}-icon`">
      <IconTrigger><slot name="icon" /></IconTrigger>
    </span>
    <span :class="`${prefixCls}-content`">
      <slot />
    </span>
    <span v-if="$slots.suffix" :class="`${prefixCls}-suffix`">
      <slot name="suffix" />
    </span>
  </li>
</template>

<script setup lang="ts">
  import { computed, inject, ref } from 'vue';

  import { createDropdownOptionFoundation } from '@sdata/web-core/dropdown/foundation';

  import { getPrefixCls } from '../_utils/global-config';
  import { IconTrigger } from '../_utils/icon-hover';
  import { dropdownInjectionKey } from './context';

  defineOptions({ name: 'Doption' });

  const props = defineProps({
    /**
     * @zh 选项值
     * @en Value
     */
    value: {
      type: [String, Number, Object],
    },
    /**
     * @zh 是否禁用
     * @en Whether to disable
     */
    disabled: {
      type: Boolean,
      default: false,
    },
    // private
    active: Boolean,
    uninjectContext: Boolean,
  });

  const emit = defineEmits<{
    /**
     * @zh 点击按钮时触发
     * @en Emitted when the button is clicked
     * @param {MouseEvent} ev
     */
    click: [_ev: MouseEvent];
  }>();
  /**
   * @zh 图标
   * @en Icon
   * @slot icon
   */

  const prefixCls = getPrefixCls('dropdown-option');
  const liRef = ref<HTMLElement>();

  const dropdownCtx = !props.uninjectContext ? inject(dropdownInjectionKey, undefined) : undefined;

  const { handleClick } = createDropdownOptionFoundation(
    {
      get disabled() {
        return props.disabled;
      },
      get value() {
        return props.value;
      },
      get context() {
        return dropdownCtx;
      },
    },
    () => liRef.value?.textContent,
    (ev) => emit('click', ev),
  );

  const cls = computed(() => [
    prefixCls,
    {
      [`${prefixCls}-disabled`]: props.disabled,
      [`${prefixCls}-active`]: props.active,
    },
  ]);
</script>
