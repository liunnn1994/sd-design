import type { App } from 'vue';

import type { SDOptions, WithForwardedProps } from '../_utils/types';
import type BaseMenu from './base-menu.vue';

import { setGlobalConfig, getComponentPrefix } from '../_utils/global-config';
import _MenuItemGroup from './item-group.vue';
import _MenuItem from './item.vue';
import _Menu from './menu.vue';
import _MenuSubMenu from './sub-menu.vue';

export type {
  MenuData,
  MenuDataItem,
  MenuEllipsisProps,
  MenuItemGroupProps,
  MenuItemProps,
  MenuMode,
  MenuProps,
  MenuTheme,
  PopupMenuMaxHeightType,
  SubMenuChildDataType,
  SubMenuProps,
} from './interface';

export type {
  MenuCollapseTrigger,
  MenuCollapseHandler,
  MenuItemClickHandler,
  MenuSubMenuClickHandler,
  MenuOpenKeys,
  MenuSelectedKeys,
} from '@sdata/web-core/menu/types';

type BaseMenuProps = InstanceType<typeof BaseMenu>['$props'];
type ForwardedMenuProps = Omit<
  BaseMenuProps,
  'prefixCls' | 'inTrigger' | 'siderCollapsed' | 'isRoot'
> & {
  onMenuItemClick?: BaseMenuProps['onMenu-item-click'];
  onSubMenuClick?: BaseMenuProps['onSub-menu-click'];
};

const Menu: WithForwardedProps<typeof _Menu, ForwardedMenuProps> & {
  Item: typeof _MenuItem;
  ItemGroup: typeof _MenuItemGroup;
  SubMenu: typeof _MenuSubMenu;
  install: (app: App, options?: SDOptions) => void;
} = Object.assign(_Menu, {
  Item: _MenuItem,
  ItemGroup: _MenuItemGroup,
  SubMenu: _MenuSubMenu,
  install: (app: App, options?: SDOptions) => {
    setGlobalConfig(app, options);
    const componentPrefix = getComponentPrefix(options);

    app.component(componentPrefix + _Menu.name, _Menu);
    app.component(componentPrefix + _MenuItem.name, _MenuItem);
    app.component(componentPrefix + _MenuItemGroup.name, _MenuItemGroup);
    app.component(componentPrefix + _MenuSubMenu.name, _MenuSubMenu);
  },
});

export type MenuInstance = InstanceType<typeof Menu>;
export type MenuItemInstance = InstanceType<typeof _MenuItem>;
export type MenuItemGroupInstance = InstanceType<typeof _MenuItemGroup>;
export type MenuSubMenuInstance = InstanceType<typeof _MenuSubMenu>;

export { _MenuItem as MenuItem, _MenuItemGroup as MenuItemGroup, _MenuSubMenu as SubMenu };

export default Menu;
