import type { App } from 'vue';

import type { SDOptions } from '../_utils/types';

import { getComponentPrefix, setGlobalConfig } from '../_utils/global-config';
import _Sweep from './sweep.vue';

const Sweep = Object.assign(_Sweep, {
  install(app: App, options?: SDOptions) {
    setGlobalConfig(app, options);
    app.component(getComponentPrefix(options) + _Sweep.name, _Sweep);
  },
});

export type SweepInstance = InstanceType<typeof _Sweep>;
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
  RunSweepOptions,
  SweepWave,
  SweepDirection,
  SweepOptions,
  SweepPlaybackOptions,
  SweepTuning,
  SweepProps,
  SweepRun,
} from '@sdata/web-core/sweep/foundation';
export default Sweep;
