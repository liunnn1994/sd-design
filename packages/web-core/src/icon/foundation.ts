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
