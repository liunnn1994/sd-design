import { bindIconHover, generatedIcons } from '@sdata/web-core/icon/foundation';
import Plus from 'kubai-icons-react/line/icons/plus';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  type ReactElement,
  type ReactNode,
  useCallback,
  useState,
  useRef,
} from 'react';

import type { IconProps } from '../icon-component/index.js';

// Kubai's named forwardRefs share one factory render function, even after minification.
function isCustomRef(type: object) {
  return 'render' in type && 'render' in Plus && String(type.render) !== String(Plus.render);
}

function HoverIcon({ icon }: { icon: ReactElement<IconProps> }) {
  const [hover, setHover] = useState<boolean>();
  const ref = icon.props.ref;
  const detach = useRef<() => void>(undefined);
  const attach = useCallback(
    (node: SVGSVGElement | null) => {
      detach.current?.();
      detach.current = undefined;
      if (!node) return;
      const unbind =
        node instanceof SVGSVGElement ? bindIconHover(node, () => node, setHover) : undefined;
      const cleanup = typeof ref === 'function' ? ref(node) : undefined;
      if (ref && typeof ref !== 'function') ref.current = node;
      detach.current = () => {
        unbind?.();
        if (typeof cleanup === 'function') cleanup();
        else if (typeof ref === 'function') ref(null);
        else if (ref) ref.current = null;
      };
    },
    [ref],
  );
  return cloneElement(icon, hover === undefined ? { ref: attach } : { ref: attach, hover });
}

export function withIconTrigger(children: ReactNode): ReactNode {
  return Children.map(children, (child) => {
    if (!isValidElement<IconProps>(child)) return child;
    const { type, props } = child;
    if (type === Fragment || type === 'span')
      return cloneElement(child, {}, withIconTrigger(props.children));
    if (typeof type !== 'function' && typeof type !== 'object') return child;
    const trigger = props.trigger ?? (generatedIcons.has(type) ? 'none' : 'hover');
    if (trigger !== 'hover' || props.hover !== undefined) return child;
    if (!('icon' in props) && isCustomRef(type)) return child;
    return <HoverIcon icon={child} />;
  });
}
