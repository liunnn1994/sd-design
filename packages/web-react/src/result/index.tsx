import type { ResultStatus } from '@sdata/web-core/result/utils';
import type { ComponentRef as ReactComponentRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

import { getResultIllustration } from '@sdata/web-core/result/illustrations';
import { resolveResultStatus } from '@sdata/web-core/result/utils';
import { useId } from 'react';

import { usePrefix } from '../config-provider/index.js';
import IconCheck from '../icon/icon-check.js';
import IconClose from '../icon/icon-close.js';
import IconExclamation from '../icon/icon-exclamation.js';
import IconInfo from '../icon/icon-info.js';

export type { ResultStatus } from '@sdata/web-core/result/utils';
export interface ResultProps extends Omit<ComponentPropsWithRef<'div'>, 'title'> {
  size?: 'small' | 'medium' | 'large' | 'huge';
  status?: ResultStatus;
  title?: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  extra?: ReactNode;
}

function ResultIcon({ status }: { status: ResultStatus }) {
  const id = useId();
  if (status === null) return null;
  if (status === '403' || status === '404' || status === '500') {
    return (
      <svg
        width="100%"
        height="100%"
        viewBox="0 0 213 213"
        style={{
          fillRule: 'evenodd',
          clipRule: 'evenodd',
          strokeLinejoin: 'round',
          strokeMiterlimit: 2,
        }}
        dangerouslySetInnerHTML={{ __html: getResultIllustration(status, id) }}
      />
    );
  }
  const Glyph = { info: IconInfo, success: IconCheck, warning: IconExclamation, error: IconClose }[
    status
  ];
  return <Glyph />;
}

export function Result({
  size,
  status = 'info',
  title,
  subtitle,
  icon,
  extra,
  children,
  className,
  ...attrs
}: ResultProps) {
  const prefix = usePrefix('result');
  const resolved = resolveResultStatus(status);
  return (
    <div
      {...attrs}
      className={[prefix, size && `${prefix}-${size}`, className].filter(Boolean).join(' ')}
    >
      <div
        aria-hidden="true"
        className={`${prefix}-icon ${prefix}-icon-${resolved === null ? 'custom' : resolved}`}
      >
        <div className={`${prefix}-icon-tip`}>
          {icon === undefined ? <ResultIcon status={resolved} /> : icon}
        </div>
      </div>
      {Boolean(title) && <div className={`${prefix}-title`}>{title}</div>}
      {Boolean(subtitle) && <div className={`${prefix}-subtitle`}>{subtitle}</div>}
      {extra != null && <div className={`${prefix}-extra`}>{extra}</div>}
      {children != null && <div className={`${prefix}-content`}>{children}</div>}
    </div>
  );
}

export default Result;

export type ResultInstance = ReactComponentRef<typeof Result>;
