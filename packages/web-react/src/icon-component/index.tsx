import type { IconBaseProps } from '@sdata/web-core/icon/types';
import type { KubaiIconComponent } from 'kubai-icons-react';
import type { ComponentPropsWithRef } from 'react';

import { getIconStyle } from '@sdata/web-core/icon/foundation';

import { usePrefix } from '../config-provider/index.js';

export interface IconProps
  extends Omit<ComponentPropsWithRef<KubaiIconComponent>, keyof IconBaseProps>, IconBaseProps {
  component?: KubaiIconComponent;
  type?: string;
}
export type IconInstance = SVGSVGElement;

export function Icon({
  component: Glyph,
  type,
  size,
  rotate,
  spin,
  className,
  style,
  children,
  ...attrs
}: IconProps) {
  const prefix = usePrefix('icon');
  const classes = [prefix, spin && `${prefix}-loading`, type, className].filter(Boolean).join(' ');
  const iconStyle = { ...getIconStyle({ size, rotate }), ...style };
  if (Glyph) {
    return (
      <Glyph
        size="1em"
        aria-hidden={!(attrs['aria-label'] || attrs.title)}
        {...attrs}
        className={classes}
        style={iconStyle}
      />
    );
  }
  return (
    <svg fill="currentColor" {...attrs} className={classes} style={iconStyle}>
      {children}
    </svg>
  );
}

export default Icon;
