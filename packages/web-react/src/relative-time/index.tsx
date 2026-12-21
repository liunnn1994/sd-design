import type {
  RelativeTimeOptions,
  RelativeTimeUpdatedEvent,
} from '@sdata/web-core/relative-time/foundation';

import {
  connectRelativeTime,
  displayedTimeEvent,
  type RelativeTimeDisplay,
} from '@sdata/web-core/relative-time/driver';
import { relativeTimeDatetime } from '@sdata/web-core/relative-time/foundation';
import { relativeTimeRuns } from '@sdata/web-core/relative-time/numbers';
import {
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type ComponentPropsWithRef,
} from 'react';

import { usePrefix } from '../config-provider/index.js';
import { NumberFlow } from '../number-flow/index.js';
import { Tooltip } from '../tooltip/index.js';

export { RelativeTimeUpdatedEvent } from '@sdata/web-core/relative-time/foundation';
export type RelativeTimeInstance = HTMLTimeElement & { update(): void };
export interface RelativeTimeProps
  extends
    Omit<ComponentPropsWithRef<'time'>, keyof RelativeTimeOptions | 'dateTime' | 'ref'>,
    RelativeTimeOptions {
  ref?: React.Ref<RelativeTimeInstance>;
  onRelativeTimeUpdated?: (event: RelativeTimeUpdatedEvent) => void;
}

const formatKeys = [
  'showTooltip',
  'second',
  'minute',
  'hour',
  'weekday',
  'day',
  'month',
  'year',
  'timeZoneName',
  'threshold',
  'precision',
  'format',
  'formatStyle',
  'absoluteFormat',
  'noTitle',
  'unix',
  'to',
  'datetime',
  'date',
  'tense',
  'prefix',
  'lang',
  'timeZone',
  'hourCycle',
  'title',
] as const satisfies readonly (keyof RelativeTimeOptions)[];

export function RelativeTime(props: RelativeTimeProps) {
  const { animated = true, children, className, ref, onRelativeTimeUpdated, ...attributes } = props;
  const { date, datetime, lang, timeZone, hourCycle, format, title } = props;
  for (const key of formatKeys) delete attributes[key];
  const prefixCls = usePrefix('relative-time');
  const root = useRef<HTMLTimeElement>(null);
  const current = useRef(props);
  const driver = useRef<ReturnType<typeof connectRelativeTime> | undefined>(undefined);
  const [display, setDisplay] = useState<RelativeTimeDisplay>();
  useLayoutEffect(() => {
    const changed = formatKeys.some((key) => current.current[key] !== props[key]);
    current.current = props;
    if (changed) driver.current?.update();
  });
  useLayoutEffect(() => {
    driver.current = connectRelativeTime(root.current!, () => current.current, setDisplay);
    return () => driver.current?.disconnect();
  }, []);
  useImperativeHandle(
    ref,
    () => Object.assign(root.current!, { update: () => driver.current?.update() }),
    [],
  );
  const tooltip = props.showTooltip === false ? undefined : (title ?? display?.title);
  const previous = useRef<RelativeTimeDisplay>(undefined);
  useLayoutEffect(() => {
    if (previous.current === display) return;
    const event = displayedTimeEvent(root.current!, display, previous.current, tooltip);
    previous.current = display;
    if (event) {
      root.current!.dispatchEvent(event);
      onRelativeTimeUpdated?.(event);
    }
  }, [display, onRelativeTimeUpdated, tooltip]);
  return (
    <Tooltip content={tooltip} disabled={!tooltip}>
      <time
        aria-label={animated ? display?.text : undefined}
        tabIndex={tooltip ? 0 : undefined}
        {...attributes}
        ref={root}
        dateTime={relativeTimeDatetime(date, datetime, props.unix)}
        lang={lang}
        time-zone={timeZone}
        hour-cycle={hourCycle}
        data-format={format}
        className={[prefixCls, className].filter(Boolean).join(' ')}
      >
        {display ? (
          <span aria-hidden={animated || undefined}>
            {relativeTimeRuns(display.text, display.locale).map((run, index) => (
              <span key={index} dir={run.numeric ? 'ltr' : undefined}>
                {run.parts.map((part, partIndex) =>
                  part.value === undefined ? (
                    part.text
                  ) : (
                    <span
                      key={partIndex}
                      data-relative-time-number=""
                      data-number-width={animated ? part.text : undefined}
                      data-gap-before={part.gapBefore || undefined}
                      data-gap-after={part.gapAfter || undefined}
                    >
                      {animated ? (
                        <NumberFlow value={part.value} locales={part.locale} format={part.format} />
                      ) : (
                        part.text
                      )}
                    </span>
                  ),
                )}
              </span>
            ))}
          </span>
        ) : (
          children
        )}
      </time>
    </Tooltip>
  );
}
export default RelativeTime;
