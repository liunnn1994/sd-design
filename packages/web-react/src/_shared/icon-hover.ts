import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react';

import { Icon, type IconProps } from '../icon-component/index.js';

export function withIconTrigger(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<IconProps>(child)) return child;
    const { type, props } = child;
    if (type === Fragment || type === 'span')
      return cloneElement(child, {}, withIconTrigger(props.children));
    if (typeof type !== 'function' && typeof type !== 'object') return child;
    if (props.trigger !== undefined && props.trigger !== 'hover') return child;
    // Kubai's named icons are forwardRef components with a displayName.
    const name = 'displayName' in type ? type.displayName : undefined;
    const namedIcon = typeof type === 'object' && 'render' in type && (name || 'icon' in props);
    const generated =
      props.trigger === 'hover' && typeof name === 'string' && name.startsWith('Icon');
    const dynamic = typeof type === 'function' && type.name === 'DynamicIcon';
    if (!namedIcon && !generated && !dynamic && !(type === Icon && props.component)) return child;
    return cloneElement(child, { trigger: props.hover === undefined ? 'parent' : 'none' });
  });
}
