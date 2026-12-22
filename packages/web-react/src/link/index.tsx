import type { ComponentRef as ReactComponentRef } from 'react';
import type { ComponentPropsWithRef, ReactNode, MouseEvent } from 'react';

import { createPressableFoundation } from '@sdata/web-core/interaction/pressable';
import { useRef } from 'react';

import type { EllipsisTooltipProps } from '../ellipsis/index.js';

import { LoadingIcon } from '../_shared/loading-icon.js';
import { parentIcon } from '../_shared/parent-icon.js';
import { usePrefix } from '../config-provider/index.js';
import { PerformantEllipsis } from '../ellipsis/index.js';
import IconLink from '../icon/icon-link.js';
import { Tooltip } from '../tooltip/index.js';

export interface LinkProps extends ComponentPropsWithRef<'a'> {
  status?: 'normal' | 'warning' | 'success' | 'danger';
  underline?: 'always' | 'hover' | 'none';
  hoverable?: boolean;
  icon?: boolean | ReactNode;
  iconTooltip?: string;
  loading?: boolean;
  disabled?: boolean;
  ellipsis?: boolean;
  ellipsisLineClamp?: number | string;
  ellipsisExpandTrigger?: 'click';
  ellipsisTooltip?: boolean | EllipsisTooltipProps;
  tooltipContent?: ReactNode;
}

export function Link({
  status = 'normal',
  underline,
  hoverable,
  icon = false,
  iconTooltip,
  loading = false,
  disabled = false,
  ellipsis = true,
  ellipsisLineClamp,
  ellipsisExpandTrigger,
  ellipsisTooltip = true,
  tooltipContent,
  children,
  href,
  onClick,
  className,
  ...attrs
}: LinkProps) {
  const prefix = usePrefix('link');
  const hasContent = children != null && typeof children !== 'boolean';
  const showIcon = icon !== false && icon != null;
  const iconRef = useRef<HTMLSpanElement>(null);
  const glyph = icon === true ? <IconLink /> : parentIcon(icon, iconRef);
  const { handleClick } = createPressableFoundation<MouseEvent<HTMLAnchorElement>>(
    { disabled, loading },
    (event) => onClick?.(event),
  );
  return (
    <a
      data-kubai-trigger={showIcon ? '' : undefined}
      aria-disabled={disabled || undefined}
      {...attrs}
      href={disabled ? undefined : href}
      onClick={handleClick}
      className={[
        prefix,
        underline && `${prefix}-underline-${underline}`,
        `${prefix}-status-${status}`,
        disabled && `${prefix}-disabled`,
        loading && `${prefix}-loading`,
        !(hoverable ?? hasContent) && `${prefix}-hoverless`,
        (loading || showIcon) && `${prefix}-with-icon`,
        !hasContent && (loading || showIcon) && `${prefix}-icon-only`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {(loading || showIcon) && (
        <span ref={iconRef} className={`${prefix}-icon`}>
          {loading ? (
            <LoadingIcon />
          ) : iconTooltip ? (
            <Tooltip content={iconTooltip}>
              <span>{glyph}</span>
            </Tooltip>
          ) : (
            glyph
          )}
        </span>
      )}
      {hasContent &&
        (ellipsis ? (
          <PerformantEllipsis
            className={`${prefix}-content`}
            lineClamp={ellipsisLineClamp}
            expandTrigger={ellipsisExpandTrigger}
            tooltip={ellipsisTooltip}
            tooltipContent={tooltipContent}
          >
            {children}
          </PerformantEllipsis>
        ) : (
          <span className={`${prefix}-content`}>{children}</span>
        ))}
    </a>
  );
}

export default Link;

export type LinkInstance = ReactComponentRef<typeof Link>;
