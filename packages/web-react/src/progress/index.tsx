import type { Size, Status } from '@sdata/web-core/_utils/constant';
import type { ProgressType } from '@sdata/web-core/progress/foundation';
import type { ComponentPropsWithRef, CSSProperties, ReactNode } from 'react';

import {
  createProgressFoundation,
  createProgressLineFoundation,
  createProgressCircleFoundation,
  createProgressStepsFoundation,
  getProgressPercent,
  getProgressText,
} from '@sdata/web-core/progress/foundation';
import { useId } from 'react';

import { useConfig, usePrefix } from '../config-provider/index.js';
import IconCheck from '../icon/icon-check.js';
import IconExclamationCircleFill from '../icon/icon-exclamation-circle-fill.js';
import IconExclamation from '../icon/icon-exclamation.js';

export type { ProgressType };
export interface ProgressProps extends Omit<ComponentPropsWithRef<'div'>, 'children' | 'color'> {
  type?: ProgressType;
  size?: Size;
  percent?: number | undefined;
  steps?: number;
  indeterminate?: boolean;
  animation?: boolean;
  strokeWidth?: number;
  width?: number | string;
  color?: string | Record<string, unknown>;
  trackColor?: string;
  bufferPercent?: number;
  bufferColor?: string | Record<string, unknown>;
  showText?: boolean;
  status?: Status;
  text?: ReactNode | ((context: { percent: number }) => ReactNode);
}
export type ProgressInstance = HTMLDivElement;

function StatusIcon({
  kind,
  style,
}: {
  kind: 'check' | 'exclamation' | 'exclamation-circle-fill';
  style?: CSSProperties;
}) {
  const Glyph = {
    'check': IconCheck,
    'exclamation': IconExclamation,
    'exclamation-circle-fill': IconExclamationCircleFill,
  }[kind];
  return <Glyph style={style} focusable="false" />;
}

export function Progress({
  type = 'line',
  size: providedSize,
  percent: providedPercent = 0,
  steps = 0,
  indeterminate = false,
  animation = false,
  strokeWidth,
  width,
  color,
  trackColor,
  bufferColor,
  bufferPercent,
  showText: providedText = true,
  status,
  text,
  className,
  ...attrs
}: ProgressProps) {
  const cls = usePrefix('progress');
  const config = useConfig();
  const size = providedSize ?? config.size ?? 'medium';
  const id = `${cls}-linear-gradient-${useId()}`;
  const foundation = createProgressFoundation({
    type,
    steps,
    percent: providedPercent,
    indeterminate,
    status,
    width,
    strokeWidth,
  });
  const busy = foundation.isIndeterminate();
  const percent = busy ? 0.4 : providedPercent;
  const showText = !busy && providedText;
  const mode = foundation.getType();
  const resolvedStatus = foundation.getStatus();
  const aria = {
    'role': 'progressbar',
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': busy ? undefined : getProgressPercent(percent),
  };
  const customText = () => (typeof text === 'function' ? text({ percent }) : text);
  const regularText = (
    <>
      {getProgressText(percent)}
      {resolvedStatus === 'danger' && <StatusIcon kind="exclamation-circle-fill" />}
    </>
  );
  let content: ReactNode;
  if (steps > 0) {
    const api = createProgressStepsFoundation({
      steps,
      percent,
      size,
      strokeWidth,
      color,
      trackColor,
    });
    content = (
      <div {...aria} className={`${cls}-steps-wrapper`}>
        <div className={`${cls}-steps`} style={{ height: `${api.getStrokeWidth()}px` }}>
          {api.getSteps().map((active, index) => (
            <div
              key={index}
              className={[`${cls}-steps-item`, active && `${cls}-steps-item-active`]
                .filter(Boolean)
                .join(' ')}
              style={api.getStepStyle(active)}
            />
          ))}
        </div>
        {showText && (
          <div className={`${cls}-steps-text`}>
            {text === undefined ? regularText : customText()}
          </div>
        )}
      </div>
    );
  } else if (mode === 'line' && size !== 'mini') {
    const api = createProgressLineFoundation({
      bufferPercent,
      bufferColor,
      size,
      strokeWidth,
      percent,
      width: width ?? '100%',
      color,
      trackColor,
    });
    content = (
      <div {...aria} className={`${cls}-line-wrapper`}>
        <div className={`${cls}-line`} style={api.getStyle()}>
          <div className={`${cls}-line-bar-buffer`} style={api.getBufferStyle()} />
          <div
            className={[`${cls}-line-bar`, animation && !busy && `${cls}-line-bar-animate`]
              .filter(Boolean)
              .join(' ')}
            style={api.getBarStyle()}
          />
        </div>
        {showText && (
          <div className={`${cls}-line-text`}>
            {text === undefined ? regularText : customText()}
          </div>
        )}
      </div>
    );
  } else {
    const circleStrokeWidth = foundation.getCircleStrokeWidth();
    const api = createProgressCircleFoundation(
      {
        size,
        width: foundation.getCircleWidth(),
        strokeWidth: circleStrokeWidth,
        pathStrokeWidth: circleStrokeWidth,
        percent,
        color,
        trackColor,
      },
      () => id,
    );
    const w = api.getWidth();
    content = (
      <div
        {...aria}
        className={`${cls}-circle-wrapper`}
        style={{ width: `${w}px`, height: `${w}px` }}
      >
        {mode === 'circle' && size === 'mini' && resolvedStatus === 'success' ? (
          <StatusIcon kind="check" style={api.getIconStyle()} />
        ) : (
          <svg viewBox={`0 0 ${w} ${w}`} className={`${cls}-circle-svg`}>
            {api.isLinearGradient() && (
              <defs>
                <linearGradient id={id} x1="0" y1="1" x2="0" y2="0">
                  {api.getGradientStops().map(([offset, stopColor]) => (
                    <stop key={offset} offset={offset} stopColor={stopColor} />
                  ))}
                </linearGradient>
              </defs>
            )}
            <circle
              className={`${cls}-circle-bg`}
              fill="none"
              cx={api.getCenter()}
              cy={api.getCenter()}
              r={api.getRadius()}
              strokeWidth={api.getPathStrokeWidth()}
              style={api.getTrackStyle()}
            />
            <circle
              className={`${cls}-circle-bar`}
              fill="none"
              cx={api.getCenter()}
              cy={api.getCenter()}
              r={api.getRadius()}
              strokeWidth={api.getStrokeWidth()}
              style={api.getCircleStyle()}
            />
          </svg>
        )}
        {showText && size !== 'mini' && (
          <div className={`${cls}-circle-text`}>
            {text !== undefined ? (
              customText()
            ) : resolvedStatus === 'danger' ? (
              <StatusIcon kind="exclamation" />
            ) : resolvedStatus === 'success' ? (
              <StatusIcon kind="check" />
            ) : (
              getProgressText(percent)
            )}
          </div>
        )}
      </div>
    );
  }
  return (
    <div
      {...attrs}
      className={[
        cls,
        busy && `${cls}-indeterminate`,
        `${cls}-type-${mode}`,
        `${cls}-size-${size}`,
        `${cls}-status-${resolvedStatus}`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      {content}
    </div>
  );
}
export default Progress;
