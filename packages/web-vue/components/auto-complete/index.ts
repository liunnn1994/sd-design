import type { App } from 'vue';

import type { SDOptions, WithForwardedProps } from '../_utils/types';
import type { InputInstance } from '../input';

import { setGlobalConfig, getComponentPrefix } from '../_utils/global-config';
import _AutoComplete from './auto-complete.vue';

export type {
  AutoCompleteData,
  AutoCompleteFilterOption,
  AutoCompleteChangeHandler,
  AutoCompleteSearchHandler,
  AutoCompleteSelectHandler,
  AutoCompleteClearHandler,
  AutoCompleteDropdownScrollHandler,
  AutoCompleteDropdownReachBottomHandler,
} from '@sdata/web-core/auto-complete/types';

const AutoCompleteInput: WithForwardedProps<
  typeof _AutoComplete,
  Omit<InputInstance['$props'], 'defaultValue' | 'inputAttrs'>
> = _AutoComplete;

const AutoComplete = Object.assign(AutoCompleteInput, {
  install: (app: App, options?: SDOptions) => {
    setGlobalConfig(app, options);
    const componentPrefix = getComponentPrefix(options);

    app.component(componentPrefix + _AutoComplete.name, _AutoComplete);
  },
});

export type AutoCompleteInstance = InstanceType<typeof AutoComplete>;

export default AutoComplete;
