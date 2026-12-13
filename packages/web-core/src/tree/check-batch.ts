import type { CheckNode, TreeNodeKey } from './types.js';

export function isNodeCheckable(node: CheckNode) {
  if (node.disabled || node.disableCheckbox) return false;
  return !!node.checkable;
}

export function createCheckBatch(checkedKeys: TreeNodeKey[], halfKeys: TreeNodeKey[]) {
  const checked = new Set(checkedKeys);
  const half = new Set(halfKeys);
  // A partial child contributes between zero and one, so only all-full children reach total.
  const counts = new Map<CheckNode, { total: number; score: number }>();
  const score = (key: TreeNodeKey) => (checked.has(key) ? 1 : half.has(key) ? 0.5 : 0);

  function set(node: CheckNode, value: number) {
    const { key, parent } = node;
    const count = parent && counts.get(parent);
    if (count && isNodeCheckable(node)) count.score += value - score(key);
    if (value === 1) checked.add(key);
    else checked.delete(key);
    if (value === 0.5) half.add(key);
    else half.delete(key);
  }

  function descend(node: CheckNode, value: number, inherited?: Set<TreeNodeKey>) {
    node.children?.forEach((child) => {
      if (!isNodeCheckable(child)) return;
      if (inherited) {
        // Initialization publishes inherited keys after explicit and derived keys.
        inherited.add(child.key);
        if (half.has(child.key)) set(child, 0);
      } else {
        set(child, value);
      }
      descend(child, value, inherited);
    });
  }

  function apply(node: CheckNode, select: boolean, strict?: boolean, inherited?: Set<TreeNodeKey>) {
    const value = select ? 1 : 0;
    set(node, value);
    if (strict) return;
    descend(node, value, inherited);
    for (let parent = node.parent; parent; parent = parent.parent) {
      if (!isNodeCheckable(parent)) continue;
      let count = counts.get(parent);
      if (!count) {
        count = { total: 0, score: 0 };
        for (const child of parent.children ?? []) {
          if (!isNodeCheckable(child)) continue;
          count.total++;
          count.score += score(child.key);
        }
        counts.set(parent, count);
      }
      set(parent, count.score === 0 ? 0 : count.score === count.total ? 1 : 0.5);
    }
  }
  return { checked, half, apply };
}
