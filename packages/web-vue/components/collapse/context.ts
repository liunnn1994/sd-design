import type { InjectionKey, Slots } from 'vue';

export interface CollapseContext {
  activeKeys: (string | number)[];
  slots: Slots;
  showExpandIcon?: boolean | undefined;
  expandTrigger: 'header' | 'icon';
  expandIconPosition: string;
  destroyOnHide: boolean;
  handleClick: (key: string | number, e: Event) => void;
}

export const collapseKey: InjectionKey<CollapseContext> = Symbol('collapseCtx');
