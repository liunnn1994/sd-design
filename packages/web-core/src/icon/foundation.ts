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

// Kubai binds hover directly to the SVG. Keep its own pointer and focus counts balanced.
export function bindIconHover(slot: HTMLElement, host = slot.parentElement!) {
  const forward = (event: PointerEvent) => {
    if (event.pointerType !== 'mouse') return;
    for (const icon of slot.querySelectorAll(
      ':scope > svg.kubai-icon, :scope > span > svg.kubai-icon',
    )) {
      icon.dispatchEvent(new PointerEvent(event.type, { pointerType: event.pointerType }));
    }
  };
  host.addEventListener('pointerenter', forward);
  host.addEventListener('pointerleave', forward);
  return () => {
    host.removeEventListener('pointerenter', forward);
    host.removeEventListener('pointerleave', forward);
  };
}

export function bindOuterIconHover(slot: HTMLElement | null) {
  if (!slot) return;
  return bindIconHover(slot, slot.parentElement!.parentElement!);
}
