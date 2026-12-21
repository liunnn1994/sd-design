export interface BreadcrumbRoute {
  /** @zh 面包屑名称 @en Breadcrumb name */
  label: string;
  /** @zh 跳转路径 (`a`标签的`href`) @en Jump path (`a` tag `href` value) */
  path: string;
  /** @zh 下拉菜单展示项 @en Dropdown menu items */
  children?: { label: string; path: string }[];
}

export interface BreadcrumbContext {
  readonly total: number;
  readonly maxCount: number;
  readonly itemsBeforeCollapse?: number;
  readonly needHide: boolean;
}
export function getBreadcrumbNeedHide(state: Pick<BreadcrumbContext, 'total' | 'maxCount'>) {
  return state.maxCount > 0 && state.total > state.maxCount + 1;
}
export function getBreadcrumbRouteEntries<Route extends { path: string }>(props: {
  readonly routes?: Route[] | undefined;
  readonly customUrl?: ((paths: string[]) => string) | undefined;
}) {
  if (!props.routes?.length) {
    return [];
  }

  const paths: string[] = [];
  return props.routes.map((route, index, origin) => {
    paths.push((route.path || '').replace(/^\//, ''));
    const currentPaths = [...paths];
    return {
      route,
      index,
      paths: currentPaths,
      last: index === origin.length - 1,
      href: props.customUrl?.(currentPaths) ?? `#/${currentPaths.join('/').replace(/^\//, '')}`,
    };
  });
}
export function createBreadcrumbItemFoundation(
  props: { readonly index: number },
  breadcrumbCtx: BreadcrumbContext | undefined,
) {
  const before = (ctx: BreadcrumbContext) =>
    Math.max(0, Math.min(ctx.maxCount, Math.trunc(ctx.itemsBeforeCollapse ?? 1)));
  const getShow = () => {
    if (breadcrumbCtx && breadcrumbCtx.needHide) {
      const start = before(breadcrumbCtx);
      if (
        props.index > start &&
        props.index < breadcrumbCtx.total - breadcrumbCtx.maxCount + start
      ) {
        return false;
      }
    }
    return true;
  };
  const getDisplayMore = () => {
    if (breadcrumbCtx && breadcrumbCtx.needHide) {
      return props.index === before(breadcrumbCtx);
    }
    return false;
  };
  const getShowSeparator = () => {
    if (!breadcrumbCtx) return false;
    if (getDisplayMore()) return props.index < breadcrumbCtx.maxCount;
    return props.index < breadcrumbCtx.total - 1;
  };
  return { getShow, getDisplayMore, getShowSeparator };
}
