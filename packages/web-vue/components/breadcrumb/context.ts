import { InjectionKey, Slots } from 'vue';

export interface BreadcrumbContext {
  total: number;
  maxCount: number;
  itemsBeforeCollapse: number;
  separator?: string | number | undefined;
  needHide: boolean;
  slots: Slots;
}

export const breadcrumbInjectKey: InjectionKey<BreadcrumbContext> = Symbol('SDBreadcrumb');
