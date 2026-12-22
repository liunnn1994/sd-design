<template>
  <a
    :data-kubai-trigger="showIcon ? '' : undefined"
    :aria-disabled="disabled || undefined"
    :href="disabled ? undefined : href"
    :class="cls"
    @click="handleClick"
  >
    <Tooltip v-if="showIcon && !loading && iconTooltip" :content="iconTooltip">
      <span :class="`${prefixCls}-icon`">
        <ParentIcon
          ><slot name="icon"><icon-link trigger="none" /></slot
        ></ParentIcon>
      </span>
    </Tooltip>
    <span v-else-if="loading || showIcon" :class="`${prefixCls}-icon`">
      <icon-loading v-if="loading" />
      <ParentIcon v-else
        ><slot name="icon"><icon-link trigger="none" /></slot
      ></ParentIcon>
    </span>

    <PerformantEllipsis
      v-if="shouldRenderEllipsis"
      :class="`${prefixCls}-content`"
      :line-clamp="ellipsisLineClamp"
      :expand-trigger="ellipsisExpandTrigger"
      :tooltip="ellipsisTooltip"
    >
      <slot />
      <template v-if="$slots.tooltip" #tooltip>
        <slot name="tooltip" />
      </template>
    </PerformantEllipsis>
    <span v-else-if="hasDefaultSlot" :class="`${prefixCls}-content`">
      <slot />
    </span>
  </a>
</template>

<script setup lang="ts">
  import { computed, onBeforeUpdate, reactive, useSlots } from 'vue';

  import { createPressableFoundation } from '@sdata/web-core/interaction/pressable';

  import type { LinkProps } from './interface';

  import ParentIcon from '../_components/parent-icon';
  import { getPrefixCls } from '../_utils/global-config';
  import { PerformantEllipsis } from '../ellipsis';
  import IconLink from '../icon/icon-link';
  import IconLoading from '../icon/icon-loading';
  import Tooltip from '../tooltip';

  defineOptions({
    name: 'Link',
  });

  const emit = defineEmits<{
    /**
     * @zh 点击时触发
     * @en Emitted when the link is clicked
     * @property {MouseEvent} ev
     */
    click: [ev: MouseEvent];
  }>();

  const props = withDefaults(defineProps<LinkProps>(), {
    status: 'normal',
    hoverable: undefined,
    icon: false,
    ellipsis: true,
    ellipsisLineClamp: undefined,
    ellipsisExpandTrigger: undefined,
    ellipsisTooltip: true,
    iconTooltip: undefined,
    loading: false,
    disabled: false,
  });

  const slots = useSlots();
  const slotPresence = reactive({ default: Boolean(slots.default), icon: Boolean(slots.icon) });
  onBeforeUpdate(() => {
    slotPresence.default = Boolean(slots.default);
    slotPresence.icon = Boolean(slots.icon);
  });
  const prefixCls = getPrefixCls('link');
  const showIcon = computed(() => props.icon || slotPresence.icon);
  const hasDefaultSlot = computed(() => slotPresence.default);
  const resolvedHoverable = computed(() => props.hoverable ?? hasDefaultSlot.value);
  const shouldRenderEllipsis = computed(() => props.ellipsis && hasDefaultSlot.value);

  const { handleClick } = createPressableFoundation<MouseEvent>(
    {
      get disabled() {
        return props.disabled;
      },
      get loading() {
        return props.loading;
      },
    },
    (ev) => emit('click', ev),
  );

  const cls = computed(() => [
    prefixCls,
    props.underline && `${prefixCls}-underline-${props.underline}`,
    `${prefixCls}-status-${props.status}`,
    {
      [`${prefixCls}-disabled`]: props.disabled,
      [`${prefixCls}-loading`]: props.loading,
      [`${prefixCls}-hoverless`]: !resolvedHoverable.value,
      [`${prefixCls}-with-icon`]: props.loading || showIcon.value,
      [`${prefixCls}-icon-only`]: !hasDefaultSlot.value && (props.loading || showIcon.value),
    },
  ]);
</script>
