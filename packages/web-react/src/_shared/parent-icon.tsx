import { bindLineIcon } from '@sdata/web-core/icon/foundation';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useImperativeHandle,
  useState,
  type ReactElement,
  type ReactNode,
  type Ref,
} from 'react';

interface IconProps {
  children?: ReactNode;
  trigger?: string;
  hover?: boolean | undefined;
  ref?: Ref<Element>;
}

function ParentGlyph({ icon }: { icon: ReactElement<IconProps> }) {
  const [element, setElement] = useState<Element | null>(null);
  // Kubai recreates its internal ref on every render and discards callback cleanups.
  useImperativeHandle(element ? icon.props.ref : null, () => element!, [element]);
  const svg =
    element && element instanceof SVGSVGElement && element.classList.contains('kubai-line')
      ? element
      : null;
  const [hover, setHover] = useState(false);
  useEffect(() => (svg ? bindLineIcon(svg, () => setHover(true)) : undefined), [svg]);
  useEffect(() => {
    if (hover) setHover(false);
  }, [hover]);
  return cloneElement(
    icon,
    svg ? { trigger: 'none', hover, ref: setElement } : { trigger: 'parent', ref: setElement },
  );
}

export function parentIcon(icon: ReactNode): ReactNode {
  if (Array.isArray(icon)) return Children.map(icon, parentIcon);
  if (!isValidElement<IconProps>(icon)) return icon;
  const { children, trigger, hover } = icon.props;
  if (icon.type === Fragment || typeof icon.type === 'string') {
    return children == null ? icon : cloneElement(icon, { children: parentIcon(children) });
  }
  if (hover !== undefined || (trigger !== undefined && trigger !== 'hover')) return icon;
  return <ParentGlyph key={icon.key} icon={icon} />;
}
