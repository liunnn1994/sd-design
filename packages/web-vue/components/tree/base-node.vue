<template>
  <div
    :class="classNames"
    :data-level="level"
    :data-key="nodekey"
    :data-tree-draggable="draggable || undefined"
    :data-drag-sort-key="JSON.stringify(nodekey)"
    :data-key-type="typeof nodekey"
    role="treeitem"
    :tabindex="treeContext.activeKey === nodekey ? 0 : -1"
    :aria-level="level + 1"
    :aria-expanded="isLeaf ? undefined : expanded"
    :aria-selected="selectable ? selected : undefined"
    :aria-disabled="disabled || undefined"
    @keydown="onTreeitemKeydown"
    @keyup="onNodeDomEvent('keyup', $event)"
    @keypress="onNodeDomEvent('keypress', $event)"
  >
    <!-- 缩进 -->
    <span :class="`${prefixCls}-indent`">
      <span
        v-for="i in level"
        :key="i"
        :class="[
          `${prefixCls}-indent-block`,
          {
            [`${prefixCls}-indent-block-lineless`]: lineless[i - 1],
          },
        ]"
      />
    </span>
    <!-- switcher -->
    <span
      v-if="showSwitcher"
      :class="[
        `${prefixCls}-switcher`,
        {
          [`${prefixCls}-switcher-expanded`]: expanded,
        },
      ]"
    >
      <NodeSwitcher
        :prefix-cls="prefixCls"
        :loading="loading"
        :show-line="showLine"
        :tree-node-data="treeNodeData"
        :icons="{
          switcherIcon,
          loadingIcon,
        }"
        :node-status="nodeStatus"
        @click="onSwitcherClick"
      >
        <template v-if="$slots['switcher-icon']" #switcher-icon>
          <!-- @slot 定制 switcher 图标，会覆盖 Tree 的配置 -->
          <slot name="switcher-icon" />
        </template>
        <template v-if="$slots['loading-icon']" #loading-icon>
          <!-- @slot 定制 loading 图标，会覆盖 Tree 的配置 -->
          <slot name="loading-icon" />
        </template>
      </NodeSwitcher>
    </span>
    <!-- checkbox -->
    <Checkbox
      v-if="checkable"
      :disabled="disableCheckbox || disabled"
      :model-value="checked"
      :indeterminate="indeterminate"
      tabindex="-1"
      uninject-group-context
      @change="onCheckboxChange"
    />

    <!-- 内容 -->
    <span
      :data-kubai-trigger="$slots.icon || icon || treeNodeIcon ? '' : undefined"
      :aria-disabled="disabled || undefined"
      ref="refTitle"
      :class="titleClassNames"
      @click="onTitleClick"
      @dblclick="onNodeDomEvent('dblclick', $event)"
      @contextmenu="onNodeDomEvent('contextmenu', $event)"
      @mouseover="onNodeDomEvent('mouseover', $event)"
      @mouseenter="onNodeDomEvent('mouseenter', $event)"
      @mouseleave="onNodeDomEvent('mouseleave', $event)"
      @mousemove="onNodeDomEvent('mousemove', $event)"
      @mouseout="onNodeDomEvent('mouseout', $event)"
      @mousedown="onNodeDomEvent('mousedown', $event)"
      @mouseup="onNodeDomEvent('mouseup', $event)"
      @pointerdown="onNodeDomEvent('pointerdown', $event)"
      @pointermove="onNodeDomEvent('pointermove', $event)"
      @pointerup="onNodeDomEvent('pointerup', $event)"
      @pointerenter="onNodeDomEvent('pointerenter', $event)"
      @pointerleave="onNodeDomEvent('pointerleave', $event)"
      @pointerover="onNodeDomEvent('pointerover', $event)"
      @pointerout="onNodeDomEvent('pointerout', $event)"
      @pointercancel="onNodeDomEvent('pointercancel', $event)"
      @touchstart="onNodeDomEvent('touchstart', $event)"
      @touchmove="onNodeDomEvent('touchmove', $event)"
      @touchend="onNodeDomEvent('touchend', $event)"
      @touchcancel="onNodeDomEvent('touchcancel', $event)"
    >
      <span
        v-if="$slots.icon || icon || treeNodeIcon"
        :class="[`${prefixCls}-icon`, `${prefixCls}-custom-icon`]"
      >
        <!-- 节点图标 -->
        <ParentIcon v-if="$slots.icon"><slot name="icon" v-bind="nodeStatus" /></ParentIcon>
        <NodeIcon v-else />
      </span>
      <span :class="titleTextClassNames">
        <component v-if="treeTitle" :is="treeTitle" />
        <!-- 标题，treeTitle 优先级高于节点的 title -->
        <slot v-else-if="$slots.title" name="title" :title="title">{{ title }}</slot>
        <component
          v-else-if="shouldRenderEllipsis"
          :is="ellipsisComponent"
          :class="`${prefixCls}-title-ellipsis`"
        >
          {{ title }}
        </component>
        <template v-else>{{ title }}</template>

        <span
          v-if="draggable && ($slots['drag-icon'] || dragIcon || treeDragIcon)"
          :class="[`${prefixCls}-icon`, `${prefixCls}-drag-icon`]"
        >
          <!-- 拖拽图标 -->
          <slot v-if="$slots['drag-icon']" name="drag-icon" v-bind="nodeStatus" />
          <component v-else-if="dragIcon" :is="dragIcon" v-bind="nodeStatus" />
          <component
            v-else-if="treeDragIcon"
            :is="treeDragIcon"
            :node="treeNodeData"
            v-bind="nodeStatus"
          />
        </span>
      </span>
    </span>
    <!-- 额外 -->
    <component v-if="extra" :is="extra" />
  </div>
</template>

<script setup lang="ts">
  import { computed, PropType, toRefs, VNode, reactive, ref, useSlots } from 'vue';

  import { createTreeNodeFoundation } from '@sdata/web-core/tree/node';
  import { onLongPress, useSwipe } from '@vueuse/core';

  import ParentIcon, { parentIcon } from '../_components/parent-icon';
  import { getPrefixCls } from '../_utils/global-config';
  import Checkbox from '../checkbox';
  import Ellipsis, { PerformantEllipsis } from '../ellipsis';
  import useDraggable from './hooks/use-draggable';
  import useNodeKey from './hooks/use-node-key';
  import useTreeContext from './hooks/use-tree-context';
  import { Node, TreeNodeSwipeDirection } from './interface';
  import NodeSwitcher from './node-switcher.vue';

  defineOptions({ name: 'BaseTreeNode' });

  const props = defineProps({
    /** 标题 */
    title: {
      type: String,
    },
    /** 是否允许选中  */
    selectable: {
      type: Boolean,
    },
    /** 是否禁用节点 */
    disabled: {
      type: Boolean,
    },
    /** 是否禁用checkbox   */
    disableCheckbox: {
      type: Boolean,
    },
    /** 是否显示多选框   */
    checkable: {
      type: Boolean,
    },
    /** 是否可以拖拽   */
    draggable: {
      type: Boolean,
    },
    /** 是否是叶子节点。动态加载时有效 */
    isLeaf: {
      type: Boolean,
    },
    icon: {
      type: Function as PropType<(status: Record<string, boolean | undefined>) => VNode>,
    },
    switcherIcon: {
      type: Function as PropType<() => VNode>,
    },
    loadingIcon: {
      type: Function as PropType<() => VNode>,
    },
    dragIcon: {
      type: Function as PropType<() => VNode>,
    },
    isTail: {
      type: Boolean,
    },
    blockNode: {
      type: Boolean,
    },
    showLine: {
      type: Boolean,
    },
    level: {
      type: Number,
      default: 0,
    },
    lineless: {
      type: Array as PropType<boolean[]>,
      default: () => [],
    },
  });

  const key = useNodeKey();
  const prefixCls = getPrefixCls('tree-node');
  const treeContext = useTreeContext();
  const slots = useSlots();
  const node = computed(() => treeContext.key2TreeNode?.get(key.value) as Node);
  const treeNodeData = computed(() => node.value.treeNodeData);
  const children = computed(() => node.value.children);
  const foundation = createTreeNodeFoundation(
    {
      get key() {
        return key.value;
      },
      get isLeaf() {
        return isLeaf.value;
      },
      get children() {
        return children.value;
      },
      get expanded(): boolean | undefined {
        return expanded.value;
      },
      get disableCheckbox() {
        return disableCheckbox.value;
      },
      get disabled() {
        return disabled.value;
      },
      get selectable() {
        return selectable.value;
      },
      get actionOnNodeClick(): readonly string[] {
        return actionOnNodeClick.value;
      },
    },
    treeContext,
  );
  const actionOnNodeClick = computed(foundation.getActionOnNodeClick);

  const showSwitcher = computed(() => treeContext.treeProps?.switcher !== false);

  const { isLeaf, isTail, selectable, disabled, disableCheckbox, draggable } = toRefs(props);

  const classNames = computed(() => [
    `${prefixCls}`,
    {
      [`${prefixCls}-selected`]: selected.value,
      [`${prefixCls}-is-leaf`]: isLeaf.value,
      [`${prefixCls}-is-tail`]: isTail.value,
      [`${prefixCls}-expanded`]: expanded.value,
      [`${prefixCls}-disabled-selectable`]:
        !selectable.value && !treeContext.treeProps?.disableSelectActionOnly,
      [`${prefixCls}-disabled`]: disabled.value,
    },
  ]);

  const refTitle = ref<HTMLElement>();
  const swipeState = useSwipe(refTitle, {
    onSwipeStart(event) {
      treeContext.onNodeSwipe?.('swipeStart', key.value, event, { direction: 'none' });
    },
    onSwipe(event) {
      treeContext.onNodeSwipe?.('swipe', key.value, event, {
        direction: swipeState.direction.value as TreeNodeSwipeDirection,
      });
    },
    onSwipeEnd(event, direction) {
      treeContext.onNodeSwipe?.('swipeEnd', key.value, event, { direction });
    },
  });

  onLongPress(refTitle, (event) => {
    treeContext.onNodeLongPress?.(key.value, event);
  });

  const { isDragOver, isDragging, isAllowDrop, dropPosition } = useDraggable(key);

  const titleClassNames = computed(() => [
    `${prefixCls}-title`,
    {
      [`${prefixCls}-title-draggable`]: draggable.value,
      [`${prefixCls}-title-gap-top`]:
        isDragOver.value && isAllowDrop.value && dropPosition.value < 0,
      [`${prefixCls}-title-gap-bottom`]:
        isDragOver.value && isAllowDrop.value && dropPosition.value > 0,
      [`${prefixCls}-title-highlight`]:
        !isDragging.value && isDragOver.value && isAllowDrop.value && dropPosition.value === 0,
      [`${prefixCls}-title-dragging`]: isDragging.value,
      [`${prefixCls}-title-block`]: node.value.blockNode,
      [`${prefixCls}-title-with-ellipsis`]: shouldRenderEllipsis.value,
    },
  ]);

  const checked = computed(foundation.getChecked);

  const indeterminate = computed(foundation.getIndeterminate);

  const selected = computed(foundation.getSelected);

  const expanded = computed(foundation.getExpanded);

  const loading = computed(foundation.getLoading);

  const treeDragIcon = computed(() => treeContext.dragIcon);

  const treeNodeIcon = computed(() => treeContext.nodeIcon);

  const shouldRenderEllipsis = computed(
    () =>
      !treeContext.nodeTitle &&
      !slots.title &&
      (treeContext.treeProps?.ellipsis === true ||
        treeContext.treeProps?.ellipsis === 'performant-ellipsis' ||
        Boolean(treeContext.treeProps?.virtualListProps)),
  );

  const ellipsisComponent = computed(() =>
    treeContext.treeProps?.ellipsis === true && !treeContext.treeProps?.virtualListProps
      ? Ellipsis
      : PerformantEllipsis,
  );

  const titleTextClassNames = computed(() => [
    `${prefixCls}-title-text`,
    {
      [`${prefixCls}-title-text-ellipsis`]: shouldRenderEllipsis.value,
    },
  ]);

  const { onSwitcherClick } = foundation;

  const nodeStatus = reactive({
    loading,
    checked,
    selected,
    indeterminate,
    expanded,
    isLeaf,
  });

  const NodeIcon = () =>
    props.icon
      ? parentIcon(props.icon(nodeStatus))
      : treeNodeIcon.value!({ node: treeNodeData.value, ...nodeStatus }).map(parentIcon);

  const treeTitle = computed(() => {
    if (!treeContext.nodeTitle) {
      return undefined;
    }

    return (_attrs: Record<string, unknown>) => {
      return treeContext.nodeTitle?.(treeNodeData.value, nodeStatus) ?? [];
    };
  });
  const extra = computed(() => {
    if (!treeContext.nodeExtra) {
      return undefined;
    }

    return (_attrs: Record<string, unknown>) => {
      return treeContext.nodeExtra?.(treeNodeData.value, nodeStatus) ?? [];
    };
  });

  const nodekey = key;

  const { onCheckboxChange, onTitleClick, onNodeDomEvent, onTreeitemKeydown } = foundation;
</script>
