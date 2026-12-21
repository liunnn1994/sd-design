<template>
  <span role="radiogroup" :class="cls">
    <template v-if="options.length > 0">
      <Radio
        v-for="option in options"
        :key="option.value"
        :value="option.value"
        :disabled="option.disabled"
        :model-value="computedValue === option.value"
      >
        <slot v-if="$slots.label" name="label" :data="option" />
        <RenderOptionLabel v-else :option="option" />
      </Radio>
    </template>
    <slot v-else />
  </span>
</template>

<script setup lang="ts">
  import type { RadioValue } from '@sdata/web-core/radio/types';

  import type { PropType, VNode } from 'vue';
  import { computed, defineComponent, provide, reactive, ref, toRef, useId, watch } from 'vue';

  import { normalizeChoiceOptions } from '@sdata/web-core/_utils/choice-options';
  import { createRadioGroupFoundation } from '@sdata/web-core/radio/foundation';

  import type { Direction, Size } from '../_utils/constant';
  import type { RadioType } from './context';
  import type { RadioOption } from './interface';

  import { useFormItem } from '../_hooks/use-form-item';
  import { useSize } from '../_hooks/use-size';
  import { getPrefixCls } from '../_utils/global-config';
  import { isFunction } from '../_utils/is';
  import { radioGroupKey } from './context';
  import Radio from './radio.vue';

  defineOptions({ name: 'RadioGroup' });

  const props = withDefaults(
    defineProps<{
      name?: string;
      /**
       * @zh 绑定值
       * @en Value
       * @vModel
       */
      modelValue?: RadioValue | undefined;
      /**
       * @zh 默认值（非受控状态）
       * @en Default value (uncontrolled state)
       */
      defaultValue?: RadioValue;
      /**
       * @zh 单选框组的类型
       * @en Types of radio group
       */
      type?: RadioType;
      /**
       * @zh 单选框组的尺寸
       * @en The size of the radio group
       */
      size?: Size;
      /**
       * @zh 选项
       * @en Options
       * @version 2.27.0
       */
      options?: Array<string | number | RadioOption>;
      /**
       * @zh 单选框组的方向
       * @en The direction of the radio group
       */
      direction?: Direction;
      /**
       * @zh 是否禁用
       * @en Whether to disable
       */
      disabled?: boolean;
    }>(),
    {
      modelValue: undefined,
      defaultValue: '',
      type: 'radio',
      direction: 'horizontal',
      disabled: false,
    },
  );

  const emit = defineEmits<{
    'update:modelValue': [value: RadioValue];
    /**
     * @zh 值改变时触发
     * @en Trigger when the value changes
     */
    'change': [value: RadioValue, ev: Event];
  }>();
  const slots = defineSlots<{
    default?: () => VNode[];
    /**
     * @zh radio 文案内容
     * @en radio label content
     * @version 2.27.0
     */
    label?: (props: { data: RadioOption }) => VNode[];
    /**
     * @zh 自定义单选框
     * @en Custom radio
     * @version 2.27.0
     */
    radio?: (props: { checked: boolean; disabled: boolean }) => VNode[];
  }>();
  const RenderOptionLabel = defineComponent({
    name: 'RadioGroupRenderOptionLabel',
    props: {
      option: {
        type: Object as PropType<RadioOption>,
        required: true,
      },
    },
    setup(renderProps) {
      return () =>
        isFunction(renderProps.option.label)
          ? renderProps.option.label()
          : renderProps.option.label;
    },
  });
  const prefixCls = getPrefixCls('radio-group');
  const {
    mergedDisabled,
    mergedSize: formItemSize,
    eventHandlers,
  } = useFormItem({
    size: toRef(props, 'size'),
    disabled: toRef(props, 'disabled'),
  });
  const { mergedSize } = useSize(formItemSize);
  const internalValue = ref(props.defaultValue);
  const changeCount = ref(0);
  const foundation = createRadioGroupFoundation<Event>({
    getModel: () => props.modelValue,
    getInternal: () => internalValue.value,
    setInternal: (value) => {
      internalValue.value = value;
    },
    incrementChangeCount: () => {
      changeCount.value++;
    },
    onUpdate: (value) => emit('update:modelValue', value),
    onChange: (value, event) => emit('change', value, event),
    onFormChange: (event) => eventHandlers.value?.onChange?.(event),
  });
  const computedValue = computed(foundation.getValue);
  const options = computed(() => normalizeChoiceOptions(props.options) as RadioOption[]);
  const cls = computed(() => [
    `${prefixCls}${props.type === 'button' ? '-button' : ''}`,
    `${prefixCls}-size-${mergedSize.value}`,
    `${prefixCls}-direction-${props.direction}`,
    {
      [`${prefixCls}-disabled`]: mergedDisabled.value,
    },
  ]);
  const handleChange = foundation.change;

  const generatedName = `${prefixCls}-${useId()}`;
  provide(
    radioGroupKey,
    reactive({
      name: 'SDRadioGroup' as const,
      inputName: computed(() => props.name ?? generatedName),
      value: computedValue,
      size: mergedSize,
      type: toRef(props, 'type'),
      disabled: mergedDisabled,
      changeCount,
      slots,
      handleChange,
    }),
  );

  watch(computedValue, foundation.syncValue);
  watch(() => props.modelValue, foundation.syncModel);
</script>
