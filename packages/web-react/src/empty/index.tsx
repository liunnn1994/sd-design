import type { ComponentRef as ReactComponentRef } from 'react';
import type { ComponentPropsWithRef, ReactNode } from 'react';

import { useConfig, usePrefix } from '../config-provider/index.js';
import IconEmpty from '../icon/icon-empty.js';
import { useI18n } from '../locale/index.js';

export interface EmptyProps extends ComponentPropsWithRef<'div'> {
  description?: string;
  imgSrc?: string;
  image?: ReactNode;
  inConfigProvider?: boolean;
}

export function Empty({
  description,
  imgSrc,
  image,
  inConfigProvider = false,
  children,
  className,
  ...attributes
}: EmptyProps) {
  const config = useConfig();
  const prefix = usePrefix('empty');
  const { t } = useI18n();
  if (
    !inConfigProvider &&
    config.renderEmpty &&
    children == null &&
    image == null &&
    !imgSrc &&
    !description
  ) {
    const custom = config.renderEmpty({ component: 'empty' });
    if (custom != null)
      return (
        <div {...attributes} className={className}>
          {custom}
        </div>
      );
  }
  return (
    <div {...attributes} className={[prefix, className].filter(Boolean).join(' ')}>
      <div className={`${prefix}-image`}>
        {image ?? (imgSrc ? <img src={imgSrc} alt={description || 'empty'} /> : <IconEmpty />)}
      </div>
      <div className={`${prefix}-description`}>
        {children ?? (description || t('empty.description'))}
      </div>
    </div>
  );
}

export default Empty;

export type EmptyInstance = ReactComponentRef<typeof Empty>;
