import { cloneVNode, Fragment, isVNode, type FunctionalComponent, type VNode } from 'vue';

import { isComponent, PatchFlags } from '../_utils/vue-utils';

export function parentIcon(node: VNode): VNode {
  const { type, props, children } = node;
  if (typeof type === 'string' || type === Fragment) {
    if (!Array.isArray(children)) return node;
    const copy = cloneVNode(node);
    // Vue's compiled block still points at the original children.
    copy.patchFlag = PatchFlags.BAIL;
    copy.children = children.map((child) => (isVNode(child) ? parentIcon(child) : child));
    return copy;
  }
  if (!isComponent(node)) return node;
  if (props?.hover !== undefined || (props?.trigger !== undefined && props.trigger !== 'hover'))
    return node;
  return cloneVNode(node, { trigger: 'parent' });
}

const ParentIcon: FunctionalComponent = (_, { slots }) => slots.default!().map(parentIcon);
export default ParentIcon;
