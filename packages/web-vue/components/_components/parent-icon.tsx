import {
  cloneVNode,
  defineComponent,
  Fragment,
  isVNode,
  nextTick,
  ref,
  withDirectives,
  type Directive,
  type FunctionalComponent,
  type VNode,
} from 'vue';

import { bindLineIcon } from '@sdata/web-core/icon/foundation';

import { isComponent, PatchFlags } from '../_utils/vue-utils';

const ParentGlyph = defineComponent(
  (props: { node: VNode }) => {
    const hover = ref<boolean>();
    let unbind: (() => void) | undefined;
    // DynamicIcon replaces its placeholder SVG after the component has mounted.
    const line: Directive = {
      mounted(el) {
        if (!(el instanceof SVGSVGElement && el.classList.contains('kubai-line'))) return;
        hover.value = false;
        unbind = bindLineIcon(el, () => {
          hover.value = true;
          void nextTick(() => (hover.value = false));
        });
      },
      beforeUnmount() {
        unbind?.();
        hover.value = undefined;
      },
    };
    return () =>
      withDirectives(
        cloneVNode(
          props.node,
          hover.value === undefined
            ? { trigger: 'parent' }
            : { trigger: 'none', hover: hover.value },
        ),
        [[line]],
      );
  },
  { props: ['node'] },
);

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
  return node.key === null ? (
    <ParentGlyph node={node} />
  ) : (
    <ParentGlyph key={node.key} node={node} />
  );
}

const ParentIcon: FunctionalComponent = (_, { slots }) => slots.default!().map(parentIcon);
export default ParentIcon;
