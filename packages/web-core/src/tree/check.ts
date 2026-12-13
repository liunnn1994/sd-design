import type { CheckNode, TreeNodeKey } from './types.js';

import { createCheckBatch } from './check-batch.js';

export { isNodeCheckable } from './check-batch.js';

export function getCheckedStateByCheck(options: {
  node: CheckNode;
  checked: boolean;
  checkedKeys: TreeNodeKey[];
  indeterminateKeys: TreeNodeKey[];
  checkStrictly?: boolean;
}) {
  const batch = createCheckBatch(options.checkedKeys, options.indeterminateKeys);
  batch.apply(options.node, options.checked, options.checkStrictly);
  return [[...batch.checked], [...batch.half]];
}

export function getCheckedStateByInitKeys(options: {
  initCheckedKeys: TreeNodeKey[];
  key2TreeNode: Map<TreeNodeKey, CheckNode>;
  checkStrictly?: boolean;
  onlyCheckLeaf?: boolean;
}) {
  const { initCheckedKeys, key2TreeNode, checkStrictly, onlyCheckLeaf } = options;
  if (checkStrictly) return [[...new Set(initCheckedKeys)], []];

  const batch = createCheckBatch([], []);
  const inherited = new Set<TreeNodeKey>();
  for (const key of initCheckedKeys) {
    const node = key2TreeNode.get(key);
    if (!node || inherited.has(key) || (onlyCheckLeaf && node.children?.length)) continue;
    batch.apply(node, true, false, inherited);
  }
  for (const key of inherited) batch.checked.add(key);
  return [[...batch.checked], [...batch.half]];
}
