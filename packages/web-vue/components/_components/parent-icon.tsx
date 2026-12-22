import {
  cloneVNode,
  computed,
  defineComponent,
  Fragment,
  isVNode,
  nextTick,
  ref,
  shallowRef,
  watchEffect,
  withDirectives,
  type Directive,
  type FunctionalComponent,
  type VNode,
} from 'vue';

import { bindLineIcon } from '@sdata/web-core/icon/foundation';

import { isComponent, PatchFlags } from '../_utils/vue-utils';

const ParentGlyph = defineComponent(
  (props: { node: VNode }) => {
    const hover = ref(false);
    const svg = shallowRef<SVGSVGElement>();
    const enabled = computed(() => {
      const attrs = props.node.props;
      return (
        attrs?.hover === undefined && (attrs?.trigger === undefined || attrs.trigger === 'hover')
      );
    });
    watchEffect((cleanup) => {
      if (!enabled.value || !svg.value) return;
      const unbind = bindLineIcon(svg.value, () => {
        hover.value = true;
        void nextTick(() => (hover.value = false));
      });
      if (unbind) cleanup(unbind);
    });
    // DynamicIcon replaces its placeholder SVG after the component has mounted.
    const line: Directive = {
      mounted(el) {
        if (el instanceof SVGSVGElement && el.classList.contains('kubai-line')) svg.value = el;
      },
      beforeUnmount() {
        svg.value = undefined;
      },
    };
    return () =>
      withDirectives(
        cloneVNode(
          props.node,
          !enabled.value
            ? null
            : svg.value
              ? { trigger: 'none', hover: hover.value }
              : { trigger: 'parent' },
        ),
        [[line]],
      );
  },
  { props: ['node'] },
);

export function parentIcon(node: VNode): VNode {
  const { type, children } = node;
  if (typeof type === 'string' || type === Fragment) {
    if (!Array.isArray(children)) return node;
    const copy = cloneVNode(node);
    // Vue's compiled block still points at the original children.
    copy.patchFlag = PatchFlags.BAIL;
    copy.children = children.map((child) => (isVNode(child) ? parentIcon(child) : child));
    return copy;
  }
  if (!isComponent(node)) return node;
  return node.key === null ? (
    <ParentGlyph node={node} />
  ) : (
    <ParentGlyph key={node.key} node={node} />
  );
}

const ParentIcon: FunctionalComponent = (_, { slots }) => slots.default!().map(parentIcon);
export default ParentIcon;
