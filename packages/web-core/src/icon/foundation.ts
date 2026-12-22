import type { IconBaseProps } from './types.js';

export function bindLineIcon(svg: SVGSVGElement, play: () => void) {
  const host = svg.closest<HTMLElement>('[data-kubai-trigger]');
  if (!host) return;
  const start = () => {
    if (!host.matches(':disabled, [aria-disabled="true"]')) play();
  };
  const enter = (event: PointerEvent) => {
    if (event.pointerType === 'mouse') start();
  };
  const focus = () => {
    if (!host.matches(':hover') && host.matches(':focus-visible')) start();
  };
  const tap = (event: MouseEvent) => {
    if ('pointerType' in event && event.pointerType && event.pointerType !== 'mouse') start();
  };
  // DynamicIcon replaces the SVG contents without remounting the SVG.
  const observer = new MutationObserver((records) => {
    if (host.matches(':hover') && records.some((r) => r.removedNodes.length && r.addedNodes.length))
      start();
  });
  observer.observe(svg, { childList: true });
  host.addEventListener('pointerenter', enter);
  host.addEventListener('focus', focus);
  host.addEventListener('click', tap);
  if (host.matches(':hover, :focus-visible')) start();
  return () => {
    observer.disconnect();
    host.removeEventListener('pointerenter', enter);
    host.removeEventListener('focus', focus);
    host.removeEventListener('click', tap);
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
