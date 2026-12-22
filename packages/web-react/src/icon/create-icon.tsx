import type { IconStrokeProps } from '@sdata/web-core/icon/types';
import type { KubaiIconComponent } from 'kubai-icons-react';
import type { ComponentPropsWithRef } from 'react';

import { generatedIcons, getIconStyle } from '@sdata/web-core/icon/foundation';

import { usePrefix } from '../config-provider/index.js';

export interface GeneratedIconProps
  extends
    Omit<ComponentPropsWithRef<KubaiIconComponent>, keyof IconStrokeProps | 'children'>,
    IconStrokeProps {}
export type GeneratedIconInstance = SVGSVGElement;

export function createIcon(name: string, displayName: string, Glyph: KubaiIconComponent) {
  function GeneratedIcon({
    size,
    rotate,
    spin,
    strokeWidth = 2,
    strokeLinecap = 'round',
    strokeLinejoin = 'round',
    className,
    style,
    ...attrs
  }: GeneratedIconProps) {
    const prefix = usePrefix('icon');
    return (
      <Glyph
        size="1em"
        trigger="none"
        variant={name.endsWith('-fill') ? 'fill' : 'outline'}
        aria-hidden={!(attrs['aria-label'] || attrs.title)}
        strokeWidth={strokeWidth}
        strokeLinecap={strokeLinecap}
        strokeLinejoin={strokeLinejoin as ComponentPropsWithRef<'svg'>['strokeLinejoin']}
        {...attrs}
        className={[prefix, `${prefix}-${name}`, spin && `${prefix}-spin`, className]
          .filter(Boolean)
          .join(' ')}
        style={{
          ...getIconStyle({ size, rotate: rotate ?? (name === 'oblique-line' ? -60 : 0) }),
          ...style,
        }}
      />
    );
  }
  GeneratedIcon.displayName = displayName;
  generatedIcons.add(GeneratedIcon);
  return GeneratedIcon;
}
