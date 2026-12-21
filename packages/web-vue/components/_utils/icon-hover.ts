import { cloneVNode, Fragment, type FunctionalComponent, type VNode } from 'vue';

import { getAllElements, isArrayChildren, isNamedComponent, isComponent } from './vue-utils';

function withIconTrigger(node: VNode): VNode {
  if ((node.type === Fragment || node.type === 'span') && isArrayChildren(node, node.children)) {
    const copy = cloneVNode(node);
    copy.children = node.children.map(withIconTrigger);
    return copy;
  }
  const { trigger, hover, component } = node.props ?? {};
  if (trigger !== undefined && trigger !== 'hover') return node;
  const props = typeof node.type === 'object' && 'props' in node.type && node.type.props;
  const kubai = props && 'trigger' in props && 'hover' in props && 'badgeColor' in props;
  if (
    !kubai &&
    !(trigger === 'hover' && isComponent(node, node.type) && node.type.name?.startsWith('Icon')) &&
    !isNamedComponent(node, 'DynamicIcon') &&
    !(component && isNamedComponent(node, 'Icon'))
  )
    return node;
  return cloneVNode(node, { trigger: hover === undefined ? 'parent' : 'none' });
}

export const IconTrigger: FunctionalComponent = (_, { slots }) => {
  const icons = getAllElements(slots.default!(), true).map(withIconTrigger);
  return icons.length === 1 ? icons[0] : icons;
};
