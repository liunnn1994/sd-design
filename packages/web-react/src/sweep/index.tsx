import {
  runSweep,
  type SweepChange,
  type SweepProps as CoreProps,
  type SweepHandle,
  type SweepRun,
} from '@sdata/web-core/sweep/foundation';
import {
  useImperativeHandle,
  type Ref,
  useInsertionEffect,
  useRef,
  type ComponentPropsWithoutRef,
  type ReactNode,
} from 'react';
import { flushSync } from 'react-dom';

import { usePrefix } from '../config-provider/index.js';

export {
  SWEEP,
  SWEEP_CSS,
  pullPage,
  runSweep,
  sweepFrom,
  sweepPage,
  sweepThemeTune,
  warmSweep,
} from '@sdata/web-core/sweep/foundation';
export type {
  SweepChange,
  SweepColors,
  SweepFrom,
  SweepLook,
  SweepHandle,
  RunSweepOptions,
  SweepWave,
  SweepDirection,
  SweepOptions,
  SweepPlaybackOptions,
  SweepTuning,
  SweepRun,
} from '@sdata/web-core/sweep/foundation';

export interface SweepProps
  extends CoreProps, Omit<ComponentPropsWithoutRef<'div'>, 'children' | 'onChange'> {
  ref?: Ref<SweepHandle>;
  children?: ReactNode | ((run: SweepRun) => ReactNode);
  onChange?: () => void;
  onFinish?: () => void;
}

function flushChange(change?: SweepChange): SweepChange {
  return (runNested) =>
    flushSync(() => change?.((child, options) => runNested(flushChange(child), options)));
}

export function Sweep({
  scope = 'element',
  from,
  colors,
  duration,
  at,
  keep,
  under,
  above,
  span,
  tune,
  work,
  ref,
  onChange,
  onFinish,
  className,
  children,
  ...rest
}: SweepProps) {
  const prefix = usePrefix('sweep');
  const surface = useRef<HTMLDivElement>(null);
  const lifetime = useRef<AbortController | null>(null);

  // Establish the lifetime before descendants can call run from a layout effect.
  useInsertionEffect(() => {
    const controller = new AbortController();
    lifetime.current = controller;
    return () => controller.abort();
  }, []);

  const run: SweepRun = (update, trigger, playback) =>
    runSweep(
      flushChange((nested) => {
        onChange?.();
        return update?.(nested);
      }),
      {
        // Child layout effects can run before React attaches the parent DOM ref.
        get target() {
          return scope === 'element' ? surface.current : null;
        },
        trigger: trigger ?? null,
        ...(onFinish && { onFinish }),
        ...(lifetime.current && { signal: lifetime.current.signal }),
        ...(from !== undefined && { from }),
        ...(colors !== undefined && { colors }),
        ...(duration !== undefined && { duration }),
        ...(at !== undefined && { at }),
        ...(keep !== undefined && { keep }),
        ...(under !== undefined && { under }),
        ...(above !== undefined && { above }),
        ...(span !== undefined && { span }),
        ...(tune !== undefined && { tune }),
        ...(work !== undefined && { work }),
        ...playback,
      },
    );

  useImperativeHandle(ref, () => ({
    run: (trigger, playback) => run(undefined, trigger, playback),
  }));

  return (
    <div {...rest} ref={surface} className={className ? `${prefix} ${className}` : prefix}>
      {typeof children === 'function' ? children(run) : children}
    </div>
  );
}
