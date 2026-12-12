<template>
  <div
    class="sd:relative sd:isolate sd:mx-auto sd:grid sd:min-h-[27rem] sd:w-full sd:max-w-xl sd:grid-cols-1 sd:grid-rows-[1fr_auto_1fr] sd:justify-items-center sd:overflow-hidden sd:text-center"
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
    <div class="sd:flex sd:max-w-full sd:flex-col sd:items-center sd:justify-end sd:gap-3 sd:pb-6">
      <RadioGroup
        v-model="from"
        type="button"
        size="small"
        aria-label="扫带方向"
        :options="directions"
      />
      <RadioGroup
        type="button"
        size="small"
        aria-label="配色预设"
        class="sd:max-w-full sd:flex-wrap sd:justify-center"
        :options="paletteOptions"
        :model-value="paletteIndex"
        @update:model-value="colors = palettes[Number($event)].colors"
      />
      <Space role="group" aria-label="从波尾至波前的颜色">
        <ColorPicker
          v-for="(color, index) in colors ?? kit"
          :key="index"
          :trigger-props="dialogProps(index)"
          format="HEX"
          :model-value="color"
          @update:model-value="editColor(index, $event)"
        >
          <template #trigger>
            <Button
              shape="circle"
              size="small"
              :aria-label="`颜色 ${index + 1}`"
              :id="`${pickerId}-${index}`"
              :style="{ backgroundColor: color, borderColor: 'var(--sd-color-border-2)' }"
            />
          </template>
        </ColorPicker>
      </Space>
    </div>
    <Button size="large" shape="round" type="primary" @click="play">播放扫带</Button>
    <div class="sd:px-4 sd:pt-6">
      <code class="sd:max-w-full sd:text-xs sd:break-all sd:text-[color:var(--sd-color-text-2)]">{{
        call
      }}</code>
    </div>
  </div>
</template>

<script setup lang="ts">
  import { computed, ref, useId } from 'vue';

  import {
    Button,
    ColorPicker,
    RadioGroup,
    Space,
    sweepFrom,
    sweepPage,
    type SweepFrom,
  } from '@sdata/web-vue';

  const pickerId = useId();
  const columns = 13;
  const rows = 9;
  const grid = Array.from({ length: columns * rows }, (_, index) => {
    const x = ((index % columns) - (columns - 1) / 2) / (columns / 2);
    const y = (Math.floor(index / columns) - (rows - 1) / 2) / (rows / 2);
    return Math.min(1, Math.max(0, (1 - Math.hypot(x, y)) / 0.45));
  });

  const directions: { value: SweepFrom; label: string }[] = [
    { value: 'top', label: '上' },
    { value: 'bottom', label: '下' },
    { value: 'left', label: '左' },
    { value: 'right', label: '右' },
    { value: 'center', label: '按钮' },
  ];
  const palettes: { name: string; colors: string[] | null }[] = [
    { name: '默认', colors: null },
    { name: '青绿', colors: ['#0d4d1e', '#3fae2a', '#86d44a', '#e4f5dc'] },
    { name: '海洋', colors: ['#18c8ff', '#2f6bff', '#5b3dff', '#19e0c4'] },
    { name: '日落', colors: ['#ffc233', '#ff7a2f', '#ff3d6e', '#b45cff'] },
    { name: '糖果', colors: ['#ff5ac8', '#ffc233', '#30d5ff', '#8a5cff'] },
    { name: '单色', colors: ['#f0f0f5', '#b9bcc8', '#f0f0f5', '#8f93a3'] },
  ];
  const kit = ['#35d6f2', '#2f7dff', '#5a4bff', '#9a4dff'];
  const from = ref<SweepFrom>('top');
  const colors = ref<string[] | null>(palettes[2].colors);
  const paletteOptions = palettes.map(({ name }, value) => ({ label: name, value }));
  const paletteIndex = computed(() =>
    palettes.findIndex((p) => String(p.colors) === String(colors.value)),
  );
  const call = computed(
    () =>
      `sweepPage({ ...sweepFrom(button, '${from.value}'), colors: ${JSON.stringify(colors.value)}, tune: { look: 'band' }, work: Promise.resolve(), change: () => {} })`,
  );

  function editColor(index: number, value: string) {
    colors.value = (colors.value ?? kit).map((color, i) => (i === index ? value : color));
  }

  function dialogProps(index: number) {
    const id = `${pickerId}-${index}`;
    return {
      'role': 'dialog',
      'aria-labelledby': id,
      'ariaHasPopup': 'dialog' as const,
      'escToClose': true,
      'onShow'() {
        const trigger = document.getElementById(id);
        if (!trigger?.matches(':focus-visible')) return;
        const panel = document.getElementById(trigger.getAttribute('aria-controls')!);
        panel?.querySelector<HTMLInputElement>('.sd-color-picker-format-input input')?.focus();
      },
      'onHide'() {
        const active = document.activeElement;
        if (
          active === document.body ||
          active?.closest('[role="dialog"]')?.getAttribute('aria-labelledby') === id
        )
          document.getElementById(id)?.focus({ preventScroll: true });
      },
    };
  }

  function play(event: MouseEvent) {
    sweepPage({
      ...sweepFrom(event.currentTarget as Element, from.value),
      colors: colors.value,
      tune: { look: 'band' },
      work: Promise.resolve(),
      change: () => {},
    });
  }
</script>
