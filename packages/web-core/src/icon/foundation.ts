import type { IconBaseProps } from './types.js';

export function getIconStyle({ size, rotate }: IconBaseProps) {
  const style: { 'fontSize'?: string; 'transform'?: string; '--icon-rotate'?: string } = {};
  if (size !== undefined) style.fontSize = typeof size === 'number' ? `${size}px` : size;
  if (rotate) {
    style.transform = `rotate(${rotate}deg)`;
    style['--icon-rotate'] = `${rotate}deg`;
  }
  return style;
}

// Generated SD glyphs default to none, while Kubai glyphs default to hover.
export const generatedIcons = new WeakSet<object>();

// Kubai binds click and focus to the same trigger. Leave those on the SVG.
export function bindIconHover(
  root: Node,
  getSvg: () => unknown,
  setHover: (hover: boolean) => void,
) {
  const host = root.parentElement?.closest<HTMLElement>('[data-sd-icon-host]');
  if (!host) return;
  const sync = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const svg = getSvg();
    if (!(svg instanceof SVGSVGElement) || !svg.classList.contains('kubai-icon')) return;
    if (event.target === host) setHover(event.type === 'pointerenter');
    // Only the host drives hover. Kubai would otherwise close on the way to the label.
    if (event.target === svg) event.stopPropagation();
  };
  host.addEventListener('pointerenter', sync, true);
  host.addEventListener('pointerleave', sync, true);
  return () => {
    host.removeEventListener('pointerenter', sync, true);
    host.removeEventListener('pointerleave', sync, true);
  };
}
