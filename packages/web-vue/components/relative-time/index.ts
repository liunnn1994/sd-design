import type { App } from 'vue';

import type { SDOptions } from '../_utils/types';

import { setGlobalConfig, getComponentPrefix } from '../_utils/global-config';
import _RelativeTime from './relative-time.vue';

const RelativeTime = Object.assign(_RelativeTime, {
  install: (app: App, options?: SDOptions) => {
    setGlobalConfig(app, options);
    const componentPrefix = getComponentPrefix(options);

    app.component(componentPrefix + _RelativeTime.name, _RelativeTime);
  },
});

export type RelativeTimeInstance = InstanceType<typeof _RelativeTime>;

export default RelativeTime;

export {
  type RelativeTimeOptions as RelativeTimeProps,
  RelativeTimeUpdatedEvent,
} from '@sdata/web-core/relative-time/foundation';
