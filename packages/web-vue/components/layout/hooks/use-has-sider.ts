import { computed, type ComputedRef, type Ref, type VNode } from 'vue';

import { resolveHasSider } from '@sdata/web-core/layout/layout';

import { isFunction } from '../../_utils/is';

const SIDER_COMPONENT_NAME = 'LayoutSider';

/**
 * @zh 归一化 vnode 的 children 为 vnode 列表，供静态扫描递归：
 *     - 数组：直接返回；
 *     - 函数：调用单个插槽函数，获取其子节点列表；
 *     - 对象：编译模板的 slots 对象（调用 default 插槽），否则视为单个 vnode。
 * @en Normalize a vnode children into a vnode list for static scanning:
 *     - array: returned as is;
 *     - function: invoke the single slot to get its child nodes;
 *     - object: compiled-template slots object (default slot invoked), otherwise treated as a single vnode.
 */
function normalizeChildren(vnode: VNode): VNode[] | undefined {
  const children: unknown = vnode.children;
  if (Array.isArray(children)) {
    return children as VNode[];
  }
  if (isFunction(children)) {
    return children() as VNode[];
  }
  if (children && typeof children === 'object') {
    const { default: defaultSlot } = children as { default?: unknown };
    if (isFunction(defaultSlot)) {
      return defaultSlot() as VNode[];
    }
    return [children as unknown as VNode];
  }
  return undefined;
}

/**
 * @zh 递归判断 VNode 列表中是否存在 Sider 组件
 * @en Recursively detect whether a Sider component exists in the VNode list
 */
function hasSiderInVNodes(vnodes: VNode[] | undefined): boolean {
  if (!vnodes) {
    return false;
  }

  for (const vnode of vnodes) {
    if (!vnode) {
      continue;
    }

    const { type } = vnode;
    if (
      type &&
      typeof type === 'object' &&
      'name' in type &&
      (type as { name?: string }).name === SIDER_COMPONENT_NAME
    ) {
      return true;
    }

    // A nested Layout owns its own Siders and must not change this Layout's direction.
    if (type && typeof type === 'object' && 'name' in type && type.name === 'Layout') {
      continue;
    }

    const childVNodes = normalizeChildren(vnode);
    if (childVNodes && hasSiderInVNodes(childVNodes)) {
      return true;
    }
  }

  return false;
}

/**
 * @zh 计算当前 Layout 是否包含 Sider，对齐 antd useHasSider 的优先级：
 *     1. hasSider 为布尔值时直接采用；
 *     2. 已有 Sider 通过上下文注册时为 true；
 *     3. 否则回退到对默认插槽的静态扫描。
 * @en Compute whether the current Layout contains a Sider, aligned with antd
 *     useHasSider precedence:
 *     1. use hasSider when it is a boolean;
 *     2. true when any Sider has registered via context;
 *     3. otherwise fallback to static scan of the default slot.
 */
export function useHasSider(
  siders: Ref<string[]>,
  slotVNodes: ComputedRef<VNode[] | undefined>,
  hasSider: Ref<boolean | undefined>,
): ComputedRef<boolean> {
  return computed(() =>
    resolveHasSider(
      hasSider.value,
      () => siders.value.length,
      () => hasSiderInVNodes(slotVNodes.value),
    ),
  );
}
