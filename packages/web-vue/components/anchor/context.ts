import { InjectionKey } from 'vue';

export interface AnchorContext {
  currentLink: string;
  addLink: (hash: string, node: HTMLElement) => void;
  removeLink: (hash: string) => void;
  handleClick: (e: MouseEvent, hash?: string, replace?: boolean) => void;
}

export const anchorInjectionKey: InjectionKey<AnchorContext> = Symbol('SDAnchor');
