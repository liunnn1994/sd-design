import type { ComponentPropsWithRef, ComponentPropsWithoutRef, ReactNode } from 'react';

import { normalizeChoiceOptions } from '@sdata/web-core/_utils/choice-options';
import {
  createCheckboxFoundation,
  createCheckboxGroupFoundation,
  getCheckboxChecked,
  getCheckboxDisabled,
  type CheckboxValue,
  type CheckboxModelValue,
} from '@sdata/web-core/checkbox/foundation';
import { createContext, useContext, useLayoutEffect, useRef, useState } from 'react';

import { useChoiceInput } from '../_shared/use-choice-input.js';
import { usePrefix } from '../config-provider/index.js';
import { useFormItem } from '../form/context.js';
import IconCheck from '../icon/icon-check.js';

export type { CheckboxValue, CheckboxModelValue } from '@sdata/web-core/checkbox/foundation';
export interface CheckboxRenderState {
  checked: boolean;
  disabled: boolean;
}
export interface CheckboxOption {
  value: string | number;
  label?: ReactNode | (() => ReactNode);
  disabled?: boolean;
  indeterminate?: boolean;
}
export interface CheckboxProps extends Omit<ComponentPropsWithRef<'label'>, 'onChange'> {
  name?: string;
  modelValue?: CheckboxModelValue | undefined;
  value?: CheckboxValue;
  defaultChecked?: boolean;
  disabled?: boolean | undefined;
  indeterminate?: boolean | undefined;
  tabIndex?: number;
  uninjectGroupContext?: boolean;
  renderCheckbox?: (state: CheckboxRenderState) => ReactNode;
  onValueChange?: (value: CheckboxModelValue) => void;
  onChange?: (value: CheckboxModelValue, event: Event) => void;
  inputAttrs?: ComponentPropsWithoutRef<'input'>;
}
export interface CheckboxGroupProps extends Omit<
  ComponentPropsWithRef<'span'>,
  'onChange' | 'defaultValue'
> {
  name?: string;
  value?: CheckboxValue[];
  defaultValue?: CheckboxValue[];
  min?: number;
  max?: number;
  disabled?: boolean;
  direction?: 'horizontal' | 'vertical';
  options?: (string | number | CheckboxOption)[];
  renderLabel?: (option: CheckboxOption) => ReactNode;
  renderCheckbox?: (state: CheckboxRenderState) => ReactNode;
  onValueChange?: (value: CheckboxValue[]) => void;
  onChange?: (value: CheckboxValue[], event: Event) => void;
}
const GroupContext = createContext<
  | {
      value: CheckboxValue[];
      disabled: boolean;
      name: string | undefined;
      atMin: boolean;
      maxed: boolean;
      change(value: CheckboxValue[], event: Event): void;
      renderCheckbox?: CheckboxProps['renderCheckbox'];
    }
  | undefined
>(undefined);

function CheckboxRoot(props: CheckboxProps) {
  const {
    modelValue,
    value,
    defaultChecked = false,
    disabled: _disabled,
    indeterminate = false,
    tabIndex,
    uninjectGroupContext,
    renderCheckbox,
    onValueChange: _onValueChange,
    onChange: _onChange,
    name,
    inputAttrs,
    children,
    className,
    ...attributes
  } = props;
  const inherited = useContext(GroupContext);
  const group = uninjectGroupContext ? undefined : inherited;
  const form = useFormItem(props);
  const prefix = usePrefix('checkbox');
  const hover = usePrefix('icon-hover');
  const [inner, setInner] = useState(defaultChecked);
  const current = useRef({ props, group, form, inner, restore: () => {} });
  current.current = { props, group, form, inner, restore: current.current.restore };
  const getValue = () =>
    current.current.group?.value ?? current.current.props.modelValue ?? current.current.inner;
  const checked = !!getCheckboxChecked(getValue(), value ?? true);
  const nativeDisabled = getCheckboxDisabled(
    group?.disabled,
    form.mergedDisabled,
    checked,
    group?.maxed,
  );
  const disabled = nativeDisabled || (checked && !!group?.atMin);
  const native = useChoiceInput(checked, indeterminate);
  current.current.restore = native.restore;
  const [foundation] = useState(() =>
    createCheckboxFoundation<Event>({
      getValue,
      getResolvedValue: () => current.current.props.value ?? true,
      isGroup: () => !!current.current.group,
      setInternalChecked: setInner,
      onGroupChange: (value, event) => current.current.group?.change(value, event),
      onUpdate: (value) => current.current.props.onValueChange?.(value),
      onChange: (value, event) => current.current.props.onChange?.(value, event),
      onFormChange: (event) => current.current.form.eventHandlers?.onChange?.(event),
      afterChange: () => current.current.restore(),
    }),
  );
  const previous = useRef(modelValue);
  useLayoutEffect(() => {
    if (!Object.is(previous.current, modelValue)) {
      previous.current = modelValue;
      foundation.syncModel(modelValue);
    }
  });
  const custom = renderCheckbox ?? group?.renderCheckbox;
  return (
    <label
      {...attributes}
      aria-disabled={disabled}
      className={[
        prefix,
        checked && `${prefix}-checked`,
        indeterminate && `${prefix}-indeterminate`,
        disabled && `${prefix}-disabled`,
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <input
        {...inputAttrs}
        ref={native.input}
        type="checkbox"
        name={group?.name ?? name ?? inputAttrs?.name}
        tabIndex={tabIndex ?? inputAttrs?.tabIndex}
        checked={checked}
        value={value === undefined ? undefined : String(value)}
        disabled={nativeDisabled}
        aria-disabled={disabled || inputAttrs?.['aria-disabled']}
        className={[`${prefix}-target`, inputAttrs?.className].filter(Boolean).join(' ')}
        onClick={(event) => {
          if (disabled) event.preventDefault();
          inputAttrs?.onClick?.(event);
          event.stopPropagation();
        }}
        onChange={(event) => {
          if (disabled) return;
          inputAttrs?.onChange?.(event);
          foundation.change(event.currentTarget.checked, event.nativeEvent);
        }}
        onFocus={(event) => {
          inputAttrs?.onFocus?.(event);
          form.eventHandlers?.onFocus?.(event.nativeEvent);
        }}
        onBlur={(event) => {
          inputAttrs?.onBlur?.(event);
          form.eventHandlers?.onBlur?.(event.nativeEvent);
        }}
      />
      {custom ? (
        custom({ checked, disabled })
      ) : (
        <span
          className={[hover, `${prefix}-icon-hover`, (disabled || checked) && `${hover}-disabled`]
            .filter(Boolean)
            .join(' ')}
        >
          <span className={`${prefix}-icon`}>
            {checked && <IconCheck focusable="false" className={`${prefix}-icon-check`} />}
          </span>
        </span>
      )}
      {children != null && children !== false && (
        <span className={`${prefix}-label`}>{children}</span>
      )}
    </label>
  );
}

export function CheckboxGroup(props: CheckboxGroupProps) {
  const {
    value,
    defaultValue = [],
    min: _min,
    max: _max,
    disabled: _disabled,
    name: inputName,
    direction = 'horizontal',
    options,
    renderLabel,
    renderCheckbox,
    onValueChange: _onValueChange,
    onChange: _onChange,
    children,
    className,
    ...attributes
  } = props;
  const form = useFormItem(props);
  const prefix = usePrefix('checkbox-group');
  const [inner, setInner] = useState(defaultValue);
  const current = useRef({ props, form, inner });
  current.current = { props, form, inner };
  const [foundation] = useState(() =>
    createCheckboxGroupFoundation<Event>({
      getModel: () => current.current.props.value,
      getInternal: () => current.current.inner,
      getMin: () => current.current.props.min,
      getMax: () => current.current.props.max,
      setInternal: setInner,
      onUpdate: (value) => current.current.props.onValueChange?.(value),
      onChange: (value, event) => current.current.props.onChange?.(value, event),
      onFormChange: (event) => current.current.form.eventHandlers?.onChange?.(event),
    }),
  );
  const previous = useRef(value);
  useLayoutEffect(() => {
    if (previous.current !== value) {
      previous.current = value;
      foundation.syncModel(value);
    }
  });
  const normalized: CheckboxOption[] = normalizeChoiceOptions<CheckboxOption>(options);
  return (
    <GroupContext.Provider
      value={{
        value: foundation.getValue(),
        disabled: form.mergedDisabled,
        name: inputName,
        atMin: foundation.atMin(),
        maxed: foundation.isMaxed(),
        change: foundation.change,
        renderCheckbox,
      }}
    >
      <span
        {...attributes}
        role="group"
        className={[prefix, `${prefix}-direction-${direction}`, className]
          .filter(Boolean)
          .join(' ')}
      >
        {normalized.length
          ? normalized.map((option) => (
              <CheckboxRoot
                key={`${typeof option.value}:${option.value}`}
                value={option.value}
                disabled={option.disabled}
                indeterminate={option.indeterminate}
              >
                {renderLabel
                  ? renderLabel(option)
                  : typeof option.label === 'function'
                    ? option.label()
                    : option.label}
              </CheckboxRoot>
            ))
          : children}
      </span>
    </GroupContext.Provider>
  );
}
export const Checkbox = Object.assign(CheckboxRoot, { Group: CheckboxGroup });
export default Checkbox;

export type CheckboxInstance = HTMLLabelElement;
export type CheckboxGroupInstance = HTMLSpanElement;
