<template>
  <sd-verification-code
    class="sd:w-100"
    :length="9"
    :separator="renderSeparator"
    @finish="handleFinish"
  />
</template>

<script setup lang="tsx">
  import { Message } from '@sdata/web-vue';

  const handleFinish = (value: string) => Message.info(`验证码：${value}`);
  const renderSeparator = (index: number) =>
    (index + 1) % 3 || index > 7 ? <span /> : <span>-</span>;
</script>
