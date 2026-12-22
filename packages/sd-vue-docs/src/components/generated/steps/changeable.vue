<template>
  <div class="sd:grid sd:gap-4">
    <sd-steps changeable :current="current" @change="setCurrent">
      <sd-step description="这是一段描述">已成功</sd-step>
      <sd-step description="这是一段描述">处理中</sd-step>
      <sd-step description="这是一段描述">等待中</sd-step>
    </sd-steps>
    <div
      class="sd:w-full sd:h-50 sd:text-center"
      :style="{ backgroundColor: `var(${getCssVarToken('--color-bg-2')})`, color: '#c2c7cc' }"
    >
      <div class="sd:leading-40">步骤{{ current }} 内容</div>
      <sd-space size="large">
        <sd-button type="secondary" :disabled="current <= 1" @click="onPrev">
          <template #icon><IconLeft trigger="parent" /></template>
          返回
        </sd-button>
        <sd-button type="primary" :disabled="current >= 3" @click="onNext" icon-placement="end">
          <template #icon><IconRight trigger="parent" /></template>
          下一步
        </sd-button>
      </sd-space>
    </div>
  </div>
</template>
<script setup lang="ts">
  import type { StepsChangeHandler } from '@sdata/web-vue';

  import { shallowRef } from 'vue';

  import { getCssVarToken } from '@sdata/web-vue';

  const current = shallowRef(1);

  function onPrev() {
    current.value = Math.max(1, current.value - 1);
  }

  function onNext() {
    current.value = Math.min(3, current.value + 1);
  }

  const setCurrent: StepsChangeHandler = (step) => {
    current.value = step;
  };
</script>
