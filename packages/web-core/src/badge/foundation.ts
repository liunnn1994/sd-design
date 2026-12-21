import type { Properties } from 'csstype';

import { COLORS, type ColorType } from './constants.js';

type BadgeStyle = Properties<string | number> & {
  [name: `--${string}`]: string | number | undefined;
};

export function getBadgeCount(count: number | undefined, maxCount: number, showZero = false) {
  const value = Math.max(Number(count) || 0, 0);
  const overflow = Boolean(maxCount && value > maxCount);
  return {
    hasCount: count != null,
    visible: value > 0 || (showZero && count === 0),
    value,
    display: overflow ? maxCount : value,
    suffix: overflow ? '+' : undefined,
  };
}

export interface BadgeAnchorOrigin {
  vertical?: 'top' | 'bottom';
  horizontal?: 'left' | 'right';
}

export function getBadgeDotStyle(
  dotStyle: BadgeStyle | undefined,
  offset: number[],
  rtl: boolean,
  anchor?: BadgeAnchorOrigin,
  overlap?: 'rectangular' | 'circular',
) {
  const style: BadgeStyle = { ...dotStyle };
  const [leftOffset, topOffset] = offset;
  const left = anchor?.horizontal ? anchor.horizontal === 'left' : rtl;
  const bottom = anchor?.vertical === 'bottom';
  if (anchor || overlap) {
    const inset = overlap === 'circular' ? '14%' : '0';
    Object.assign(
      style,
      {
        top: bottom ? 'auto' : inset,
        bottom: bottom ? inset : 'auto',
        left: left ? inset : 'auto',
        right: left ? 'auto' : inset,
        transform: `translate(${left ? '-50%' : '50%'}, ${bottom ? '50%' : '-50%'})`,
      },
      dotStyle,
    );
  }
  if (leftOffset) style[left ? 'marginLeft' : 'marginRight'] = `${-leftOffset}px`;
  if (topOffset)
    style[bottom ? 'marginBottom' : 'marginTop'] = `${bottom ? -topOffset : topOffset}px`;
  return style;
}

export function getBadgeStyle<T extends Properties<string | number>>(
  color: string | undefined,
  dotStyle: T,
) {
  return {
    ...(!color || COLORS.includes(color as ColorType) ? {} : { backgroundColor: color }),
    ...dotStyle,
  };
}
