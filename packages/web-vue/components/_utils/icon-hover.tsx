import {
  cloneVNode,
  defineComponent,
  Fragment,
  getCurrentInstance,
  isVNode,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type FunctionalComponent,
  type VNode,
  type VNodeChild,
} from 'vue';

import { bindIconHover, generatedIcons } from '@sdata/web-core/icon/foundation';

import { isArrayChildren, isComponent, unFragment } from './vue-utils';

const HoverIcon = defineComponent(
  (props: { icon: VNode }) => {
    const hover = ref<boolean>();
    watch(
      () => props.icon.type,
      () => {
        hover.value = undefined;
      },
    );
    const instance = getCurrentInstance()!;
    let unbind: (() => void) | undefined;
    onMounted(() => {
      unbind = bindIconHover(
        instance.subTree.el as Node,
        () => {
          let node = instance.subTree;
          while (node.component) {
            if (node.component.props.trigger && node.component.props.trigger !== 'hover') return;
            node = node.component.subTree;
          }
          return node.el;
        },
        (value) => {
          hover.value = value;
        },
      );
    });
    onBeforeUnmount(() => unbind?.());
    return () =>
      hover.value === undefined ? props.icon : cloneVNode(props.icon, { hover: hover.value });
  },
  { props: ['icon'] },
);

function withIconTrigger(node: VNodeChild): VNodeChild {
  if (!isVNode(node)) return node;
  if ((node.type === Fragment || node.type === 'span') && isArrayChildren(node, node.children)) {
    const copy = cloneVNode(node);
    copy.children = node.children.map(withIconTrigger);
    return copy;
  }
  if (!isComponent(node, node.type)) return node;
  const trigger = node.props?.trigger ?? (generatedIcons.has(node.type) ? 'none' : 'hover');
  if (trigger !== 'hover' || node.props?.hover !== undefined) return node;
  return <HoverIcon {...(node.key !== null && { key: node.key })} icon={node} />;
}

export const IconTrigger: FunctionalComponent = (_, { slots }) => {
  const icons = unFragment(slots.default!()).map(withIconTrigger);
  return icons.length === 1 ? icons[0] : icons;
};
