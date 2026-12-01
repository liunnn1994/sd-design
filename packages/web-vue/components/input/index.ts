import type { App } from 'vue';

import type { SDOptions, WithForwardedProps } from '../_utils/types';

import { setGlobalConfig, getComponentPrefix } from '../_utils/global-config';
import _InputGroup from './input-group.vue';
import _InputPassword from './input-password.vue';
import _InputSearch from './input-search.vue';
import _Input from './input.vue';

const InputPassword: WithForwardedProps<
  typeof _InputPassword,
  Omit<InputInstance['$props'], 'type'>
> = _InputPassword;

const Input = Object.assign(_Input, {
  Search: _InputSearch,
  Password: InputPassword,
  Group: _InputGroup,
  install: (app: App, options?: SDOptions) => {
    setGlobalConfig(app, options);
    const componentPrefix = getComponentPrefix(options);

    app.component(componentPrefix + _Input.name, _Input);
    app.component(componentPrefix + _InputGroup.name, _InputGroup);
    app.component(componentPrefix + _InputSearch.name, _InputSearch);
    app.component(componentPrefix + _InputPassword.name, _InputPassword);
  },
});

export type InputInstance = InstanceType<typeof _Input>;
export type InputSearchInstance = InstanceType<typeof _InputSearch>;
export type InputPasswordInstance = InstanceType<typeof InputPassword>;
export type InputGroupInstance = InstanceType<typeof _InputGroup>;

export { _InputSearch as InputSearch, InputPassword, _InputGroup as InputGroup };

export default Input;
