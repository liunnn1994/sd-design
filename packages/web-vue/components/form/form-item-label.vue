<template>
  <ResizeObserver @resize="handleResize">
    <component :is="component" ref="labelRef" :class="prefixCls" v-bind="attrs">
      <strong
        v-if="required && asteriskPosition === 'start'"
        :class="`${prefixCls}-required-symbol`"
      >
        <Asterisk size="1em" trigger="none" />
      </strong>
      <slot />
      <Tooltip v-if="tooltip" :content="tooltip">
        <icon-question-circle :class="`${prefixCls}-tooltip`" />
      </Tooltip>
      <strong v-if="required && asteriskPosition === 'end'" :class="`${prefixCls}-required-symbol`">
        <Asterisk size="1em" trigger="none" />
      </strong>
      {{ showColon ? ':' : '' }}
    </component>
  </ResizeObserver>
</template>

<script setup lang="ts">
  import { getCurrentInstance, inject, onBeforeUnmount, onMounted, ref } from 'vue';

  import Asterisk from 'kubai-icons-vue/line/icons/asterisk';

  import ResizeObserver from '../_components/resize-observer-v2';
  import { getPrefixCls } from '../_utils/global-config';
  import { isNumber } from '../_utils/is';
  import IconQuestionCircle from '../icon/icon-question-circle';
  import Tooltip from '../tooltip';
  import { formInjectionKey } from './context';

  defineOptions({ name: 'FormItemLabel' });

  defineProps({
    required: {
      type: Boolean,
      default: false,
    },
    showColon: {
      type: Boolean,
      default: false,
    },
    component: {
      type: String,
      default: 'label',
    },
    asteriskPosition: {
      type: String,
      default: 'start',
    },
    tooltip: {
      type: String as import('vue').PropType<string | undefined>,
    },
    attrs: Object,
  });

  const prefixCls = getPrefixCls('form-item-label');
  const formCtx = inject(formInjectionKey, undefined);
  const instance = getCurrentInstance();
  const labelRef = ref<HTMLElement>();

  const handleResize = () => {
    // TODO: There is no effective?
    if (labelRef.value && isNumber(labelRef.value.offsetWidth)) {
      formCtx?.setLabelWidth(labelRef.value.offsetWidth, instance?.uid);
    }
  };

  onMounted(() => {
    if (labelRef.value && isNumber(labelRef.value.offsetWidth)) {
      formCtx?.setLabelWidth(labelRef.value.offsetWidth, instance?.uid);
    }
  });

  onBeforeUnmount(() => {
    formCtx?.removeLabelWidth(instance?.uid);
  });
</script>
