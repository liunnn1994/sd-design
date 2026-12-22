import { Children, cloneElement, Fragment, isValidElement, type ReactNode } from 'react';

interface IconProps {
  children?: ReactNode;
  trigger?: string;
  hover?: boolean;
}

export function parentIcon(icon: ReactNode): ReactNode {
  if (Array.isArray(icon)) return Children.map(icon, parentIcon);
  if (!isValidElement<IconProps>(icon)) return icon;
  const { children, trigger, hover } = icon.props;
  if (icon.type === Fragment || typeof icon.type === 'string') {
    return children == null ? icon : cloneElement(icon, { children: parentIcon(children) });
  }
  if (hover !== undefined || (trigger !== undefined && trigger !== 'hover')) return icon;
  return cloneElement(icon, { trigger: 'parent' });
}
