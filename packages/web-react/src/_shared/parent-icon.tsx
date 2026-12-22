import { bindLineIcon } from '@sdata/web-core/icon/foundation';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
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
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const [hover, setHover] = useState<boolean>();
  useEffect(() => (svg ? bindLineIcon(svg, setHover) : undefined), [svg]);
  useEffect(() => {
    if (hover) setHover(false);
  }, [hover]);
  const { ref } = icon.props;
  return cloneElement(icon, {
    trigger: 'parent',
    hover,
    ref(el) {
      setSvg(el instanceof SVGSVGElement && el.classList.contains('kubai-line') ? el : null);
      if (typeof ref === 'function') return ref(el);
      if (ref) ref.current = el;
    },
  });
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
