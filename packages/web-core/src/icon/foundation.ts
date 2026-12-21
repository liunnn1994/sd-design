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

// Kubai binds click and focus to the trigger too. Only drive hover outside the SVG.
export function bindIconHover(
  getSvg: () => unknown,
  setHover: (hover: boolean | undefined) => void,
) {
  const root = getSvg();
  if (!(root instanceof SVGSVGElement)) return;
  const host = root.closest<HTMLElement>('[data-sd-icon-host]');
  if (!host) return;
  const sync = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    const svg = getSvg();
    if (!(svg instanceof SVGSVGElement) || !svg.classList.contains('kubai-icon')) return;
    if (event.target !== host && event.target !== svg) return;
    setHover(svg.matches(':hover') ? undefined : host.matches(':hover'));
  };
  host.addEventListener('pointerenter', sync, true);
  host.addEventListener('pointerleave', sync, true);
  return () => {
    host.removeEventListener('pointerenter', sync, true);
    host.removeEventListener('pointerleave', sync, true);
  };
}
