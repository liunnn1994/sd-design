import type { ObjectDirective } from 'vue';

import { bindIconHover, bindOuterIconHover } from '@sdata/web-core/icon/foundation';

const cleanup = new WeakMap<HTMLElement, () => void>();

export const vIconHover: ObjectDirective<HTMLElement> = {
  mounted(slot, { arg }) {
    cleanup.set(slot, arg === 'outer' ? bindOuterIconHover(slot)! : bindIconHover(slot));
  },
  beforeUnmount(slot) {
    cleanup.get(slot)!();
    cleanup.delete(slot);
  },
};
