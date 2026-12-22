import { bindLineIcon } from '@sdata/web-core/icon/foundation';
import {
  Children,
  cloneElement,
  Fragment,
  isValidElement,
  useEffect,
  useId,
  useState,
  type ReactElement,
  type ReactNode,
  type RefObject,
} from 'react';

interface IconProps {
  'children'?: ReactNode;
  'trigger'?: string;
  'hover'?: boolean | undefined;
  'data-sd-glyph'?: string;
}

type IconSlot = RefObject<HTMLSpanElement | null>;

function ParentGlyph({
  icon,
  slot,
  enabled,
}: {
  icon: ReactElement<IconProps>;
  slot: IconSlot;
  enabled: boolean;
}) {
  const id = useId();
  const [svg, setSvg] = useState<SVGSVGElement | null>(null);
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (!enabled) return;
    // DynamicIcon replaces its placeholder. Keep user refs on the original component.
    const container = slot.current!;
    const sync = () =>
      setSvg(container.querySelector<SVGSVGElement>(`svg.kubai-line[data-sd-glyph="${id}"]`));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(container, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [id, slot, enabled]);
  useEffect(
    () => (enabled && svg ? bindLineIcon(svg, () => setHover(true)) : undefined),
    [svg, enabled],
  );
  useEffect(() => {
    if (hover) setHover(false);
  }, [hover]);
  if (!enabled) return icon;
  return cloneElement(icon, {
    'data-sd-glyph': id,
    ...(svg ? { trigger: 'none', hover } : { trigger: 'parent' }),
  });
}

export function parentIcon(icon: ReactNode, slot?: IconSlot): ReactNode {
  if (Array.isArray(icon)) return Children.map(icon, (child) => parentIcon(child, slot));
  if (!isValidElement<IconProps>(icon)) return icon;
  const { children, trigger, hover } = icon.props;
  if (icon.type === Fragment || typeof icon.type === 'string') {
    return children == null ? icon : cloneElement(icon, { children: parentIcon(children, slot) });
  }
  const enabled = hover === undefined && (trigger === undefined || trigger === 'hover');
  if (!slot) return enabled ? cloneElement(icon, { trigger: 'parent' }) : icon;
  return <ParentGlyph key={icon.key} icon={icon} slot={slot} enabled={enabled} />;
}
