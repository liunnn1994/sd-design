<template>
  <div
    class="sd:relative sd:isolate sd:mx-auto sd:flex sd:h-[22rem] sd:w-full sd:max-w-xl sd:flex-col sd:items-center sd:justify-center sd:gap-6 sd:overflow-hidden sd:text-center"
  >
    <div
      aria-hidden="true"
      class="sd:absolute sd:top-1/2 sd:left-1/2 sd:-z-10 sd:grid sd:-translate-x-1/2 sd:-translate-y-1/2 sd:grid-cols-[repeat(13,40px)]"
    >
      <span
        v-for="(opacity, index) in grid"
        :key="index"
        class="sd:relative sd:size-10"
        :style="{ opacity }"
      >
        <span
          class="sd:absolute sd:inset-x-0 sd:top-0 sd:h-px sd:bg-[var(--sd-color-text-1)] sd:opacity-10"
        ></span>
        <span
          class="sd:absolute sd:inset-y-0 sd:left-0 sd:w-px sd:bg-[var(--sd-color-text-1)] sd:opacity-10"
        ></span>
      </span>
    </div>
    <p
      class="sd:flex sd:h-10 sd:items-end sd:text-4xl sd:font-semibold sd:tabular-nums"
      aria-live="polite"
    >
      {{ paid ? '已支付' : '$48.00' }}
    </p>
    <Button
      size="large"
      shape="round"
      :loading="status === 'pending'"
      :aria-busy="status === 'pending'"
      class="sd:min-w-36"
      :style="status === 'success' ? successStyle : buttonStyle"
      @click="pay"
    >
      <template #icon>
        <IconCheck v-if="status === 'success'" />
        <IconArrowUp v-else />
      </template>
      {{ status === 'success' ? '支付完成' : status === 'pending' ? '支付中' : '立即支付' }}
    </Button>
    <div class="sd:h-10 sd:text-sm sd:text-[color:var(--sd-color-text-2)]">
      <Button v-if="paid" type="text" @click="reset">返回订单</Button>
      <span v-else>两张门票，周五 20:00。</span>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { nextTick, ref } from 'vue';

  import { Button, sweepFrom, sweepPage } from '@sdata/web-vue';
  import { IconArrowUp, IconCheck } from '@sdata/web-vue/es/icon/index.js';

  const columns = 13;
  const rows = 7;
  const grid = Array.from({ length: columns * rows }, (_, index) => {
    const x = ((index % columns) - (columns - 1) / 2) / (columns / 2);
    const y = (Math.floor(index / columns) - (rows - 1) / 2) / (rows / 2);
    return Math.min(1, Math.max(0, (1 - Math.hypot(x, y)) / 0.45));
  });

  const colors = ['#009646', '#35ba00', '#8ceb5a', '#c4ff78'];
  const buttonStyle = {
    background: 'var(--sd-color-text-1)',
    color: 'var(--sd-color-bg-2)',
    borderColor: 'transparent',
  };
  const successStyle = {
    background: '#30d158',
    color: '#06170a',
    borderColor: 'transparent',
    boxShadow: '0 0 26px rgb(48 209 88 / 40%)',
  };
  const status = ref<'idle' | 'pending' | 'success'>('idle');
  const paid = ref(false);

  function pay(event: MouseEvent) {
    if (status.value !== 'idle') return;
    status.value = 'pending';
    const trigger = event.currentTarget as Element;
    const work = new Promise<void>((resolve) => setTimeout(resolve, 600));
    const change = async () => {
      status.value = 'success';
      paid.value = true;
      await nextTick();
    };
    if (!sweepPage({ ...sweepFrom(trigger, 'center'), colors, work, change }))
      void work.then(change);
  }

  function reset() {
    status.value = 'idle';
    paid.value = false;
  }
</script>
