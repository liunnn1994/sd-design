import type { IconBaseProps } from './types.js';

// Kubai line effects finish the current cycle when hover is released.
export function bindLineIcon(svg: SVGSVGElement, setHover: (value: boolean | undefined) => void) {
  const host = svg.closest('[data-kubai-trigger]');
  if (!host) return;
  const release = () => setHover(false);
  const reset = () => setHover(undefined);
  host.addEventListener('pointerenter', release);
  host.addEventListener('pointerleave', reset);
  host.addEventListener('focusin', release);
  host.addEventListener('focusout', reset);
  if (host.matches(':hover:not(:disabled):not([aria-disabled="true"])')) setHover(true);
  return () => {
    host.removeEventListener('pointerenter', release);
    host.removeEventListener('pointerleave', reset);
    host.removeEventListener('focusin', release);
    host.removeEventListener('focusout', reset);
  };
}

export function getIconStyle({ size, rotate }: IconBaseProps) {
  const style: { 'fontSize'?: string; 'transform'?: string; '--icon-rotate'?: string } = {};
  if (size !== undefined) style.fontSize = typeof size === 'number' ? `${size}px` : size;
  if (rotate) {
    style.transform = `rotate(${rotate}deg)`;
    style['--icon-rotate'] = `${rotate}deg`;
  }
  return style;
}
