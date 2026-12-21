<template>
  <Trigger
    trigger="hover"
    :class="triggerClassNames"
    :position="needPopOnBottom ? 'bl' : 'rt'"
    show-arrow
    animation-class="fade-in"
    :mouse-enter-delay="50"
    :mouse-leave-delay="50"
    :popup-offset="4"
    :auto-fit-popup-min-width="true"
    :duration="100"
    v-bind="triggerProps"
    :floating-options="menuContext.floatingOptions ?? triggerProps.floatingOptions"
    :unmount-on-close="false"
    :popup-visible="popVisible"
    @popupVisibleChange="onVisibleChange"
  >
    <div
      :class="[
        classNames,
        {
          [`${menuPrefixCls}-has-icon`]: $slots.icon,
          [`${menuPrefixCls}-ellipsis-enabled`]: menuContext.ellipsis,
        },
      ]"
      :data-kubai-trigger="$slots.icon ? '' : undefined"
      aria-haspopup="true"
      v-bind="$attrs"
      @click="onClick"
    >
      <!-- header -->
      <MenuIndent :level="level" />
      <template v-if="$slots.icon">
        <span :class="`${menuPrefixCls}-icon`">
          <IconTrigger><slot name="icon"></slot></IconTrigger>
        </span>
        <span
          v-if="menuContext.ellipsis"
          :class="[
            `${menuPrefixCls}-item-inner`,
            `${menuPrefixCls}-title`,
            `${menuPrefixCls}-ellipsis-wrapper`,
          ]"
        >
          <Ellipsis :class="`${menuPrefixCls}-ellipsis`" v-bind="menuContext.ellipsisProps">
            <slot name="title">{{ title }}</slot>
          </Ellipsis>
        </span>
        <span v-else :class="`${menuPrefixCls}-title`">
          <slot name="title">{{ title }}</slot>
        </span>
      </template>
      <template v-else>
        <span
          v-if="menuContext.ellipsis"
          :class="[`${menuPrefixCls}-item-inner`, `${menuPrefixCls}-ellipsis-wrapper`]"
        >
          <Ellipsis :class="`${menuPrefixCls}-ellipsis`" v-bind="menuContext.ellipsisProps">
            <slot name="title">{{ title }}</slot>
          </Ellipsis>
        </span>
        <slot v-else name="title">{{ title }}</slot>
      </template>
      <!-- suffix -->
      <span :class="`${menuPrefixCls}-icon-suffix`">
        <slot v-if="needPopOnBottom" name="expand-icon-down" />
        <slot v-else name="expand-icon-right" />
      </span>
      <div v-if="isSelected && mode === 'horizontal'" :class="`${menuPrefixCls}-selected-label`" />
    </div>
    <!-- content -->
    <template #content>
      <Menu
        in-trigger
        :prefix-cls="`${triggerPrefixCls}-menu`"
        :selected-keys="selectedKeys"
        :theme="menuContext.theme"
        :trigger-props="menuContext.triggerProps"
        :floating-options="menuContext.floatingOptions"
        :ellipsis="menuContext.ellipsis"
        :ellipsis-props="menuContext.ellipsisProps"
        :style="popupMenuStyles"
        @menuItemClick="onMenuItemClick"
      >
        <slot />
        <template v-if="menuContext.expandIconDown" #expand-icon-down>
          <component :is="menuContext.expandIconDown" />
        </template>
        <template v-if="menuContext.expandIconRight" #expand-icon-right>
          <component :is="menuContext.expandIconRight" />
        </template>
      </Menu>
    </template>
  </Trigger>
</template>

<script setup lang="ts">
  import { computed, ref, toRefs } from 'vue';

  import {
    activatePopupMenu,
    selectPopupMenuItem,
    getMenuPopupMaxHeight,
  } from '@sdata/web-core/menu/foundation';

  import { getPrefixCls } from '../_utils/global-config';
  import { IconTrigger } from '../_utils/icon-hover';
  import { omit } from '../_utils/omit';
  import Ellipsis from '../ellipsis';
  import Trigger, { type TriggerProps } from '../trigger';
  import Menu from './base-menu.vue';
  import useLevel from './hooks/use-level';
  import useMenu from './hooks/use-menu';
  import useMenuContext from './hooks/use-menu-context';
  import MenuIndent from './indent.vue';

  defineOptions({ name: 'SubMenuPop', inheritAttrs: false });

  const props = defineProps({
    title: {
      type: String,
    },
    selectable: {
      type: Boolean,
    },
    isChildrenSelected: {
      type: Boolean,
    },
    popupMaxHeight: {
      type: [Boolean, Number],
      default: undefined,
    },
  });

  const { key } = useMenu();
  const { level } = useLevel();
  const { selectable, isChildrenSelected, popupMaxHeight } = toRefs(props);
  const menuContext = useMenuContext();
  const { onSubMenuClick, onMenuItemClick: contextMenuItemClick } = menuContext;

  const menuPrefixCls = computed(() => menuContext.prefixCls);
  const mode = computed(() => menuContext.mode);
  const selectedKeys = computed(() => menuContext.selectedKeys || []);

  const prefixCls = computed(() => `${menuPrefixCls.value}-pop`);
  const isSelected = computed(
    () => (selectable.value && selectedKeys.value.includes(key.value)) || isChildrenSelected.value,
  );
  const classNames = computed(() => [
    `${prefixCls.value}`,
    `${prefixCls.value}-header`,
    {
      [`${menuPrefixCls.value}-selected`]: isSelected.value,
    },
  ]);
  const needPopOnBottom = computed(() => mode.value === 'horizontal' && !menuContext.inTrigger);
  const popVisible = ref(false);
  const setPopVisible = (val: boolean) => {
    popVisible.value = val;
  };
  const triggerPrefixCls = getPrefixCls('trigger');
  const triggerClassNames = computed(() => [
    `${prefixCls.value}-trigger`,
    {
      [`${prefixCls.value}-trigger-dark`]: menuContext.theme === 'dark',
    },
    (menuContext.triggerProps as Record<string, unknown> | undefined)?.class,
  ]);
  const triggerProps = computed<Partial<TriggerProps>>(
    () =>
      omit((menuContext.triggerProps || {}) as Record<string, unknown>, [
        'class',
      ]) as Partial<TriggerProps>,
  );

  const popupMenuStyles = computed(() =>
    getMenuPopupMaxHeight(popupMaxHeight!.value ?? menuContext.popupMaxHeight),
  );
  const popupActivation = {
    get key() {
      return key.value;
    },
    get level() {
      return level.value;
    },
    get selectable() {
      return selectable.value;
    },
    onSubmenu: onSubMenuClick,
    onSelect: contextMenuItemClick,
  };
  const onClick = () => activatePopupMenu(popupActivation);
  const onMenuItemClick = (key: string) =>
    selectPopupMenuItem(key, contextMenuItemClick, setPopVisible);
  const onVisibleChange = (visible: boolean) => {
    setPopVisible(visible);
  };
</script>
