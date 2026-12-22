import type { ComponentRef as ReactComponentRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

import { onActivate } from '@sdata/web-core/_utils/keyboard';

import { parentIcon } from '../_shared/parent-icon.js';
import { usePrefix } from '../config-provider/index.js';
import IconLeft from '../icon/icon-left.js';
import { useI18n } from '../locale/index.js';

export interface PageHeaderProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  title?: ReactNode;
  subtitle?: ReactNode;
  showBack?: boolean;
  avatar?: ReactNode;
  footer?: ReactNode;
  backIcon?: ReactNode;
  breadcrumb?: ReactNode;
  extra?: ReactNode;
  onBack?: (event: Event) => void;
}

export function PageHeader({
  title,
  subtitle,
  showBack = true,
  avatar,
  footer,
  backIcon,
  breadcrumb,
  extra,
  onBack,
  children,
  className,
  ...attrs
}: PageHeaderProps) {
  const prefix = usePrefix('page-header');
  const hoverPrefix = usePrefix('icon-hover');
  const { t } = useI18n();
  const back = (event: Event) => onBack?.(event);
  const backKeydown = onActivate(back);
  return (
    <div
      {...attrs}
      className={[
        prefix,
        breadcrumb != null && `${prefix}-with-breadcrumb`,
        children != null && `${prefix}-with-content`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <div className={`${prefix}-wrapper`}>
        {breadcrumb != null && <div className={`${prefix}-breadcrumb`}>{breadcrumb}</div>}
        <div className={`${prefix}-header`}>
          <span className={`${prefix}-main`}>
            {showBack && (
              <span
                data-kubai-trigger={backIcon ? '' : undefined}
                className={`${hoverPrefix} ${prefix}-icon-hover ${prefix}-back-btn`}
                role="button"
                tabIndex={0}
                aria-label={t('a11y.back')}
                onClick={(event) => back(event.nativeEvent)}
                onKeyDown={(event) => backKeydown(event.nativeEvent)}
              >
                {backIcon === undefined ? <IconLeft /> : parentIcon(backIcon)}
              </span>
            )}
            {avatar != null && <span className={`${prefix}-avatar`}>{avatar}</span>}
            <span className={`${prefix}-title`}>{title}</span>
            {Boolean(subtitle) && (
              <>
                <span className={`${prefix}-divider`} aria-hidden="true" />
                <span className={`${prefix}-subtitle`}>{subtitle}</span>
              </>
            )}
          </span>
          {extra != null && <span className={`${prefix}-extra`}>{extra}</span>}
        </div>
      </div>
      {children != null && <div className={`${prefix}-content`}>{children}</div>}
      {footer != null && <div className={`${prefix}-footer`}>{footer}</div>}
    </div>
  );
}

export default PageHeader;

export type PageHeaderInstance = ReactComponentRef<typeof PageHeader>;
