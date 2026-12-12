<template>
  <Sweep
    from="center"
    ref="sweep"
    @change="opened = true"
    class="sd:mx-auto sd:w-full sd:max-w-2xl"
  >
    <Card title="春季发布工作区">
      <template #extra>
        <p class="sd:m-0 sd:flex sd:items-center sd:gap-2 sd:text-sm" aria-live="polite">
          <IconCheckCircle
            v-if="opened"
            aria-hidden="true"
            class="sd:text-[rgb(var(--sd-success-6))]"
          />
          <IconFolder v-else aria-hidden="true" />
          {{ opened ? '工作区已打开' : '工作区预览' }}
        </p>
      </template>
      <p class="sd:mt-0 sd:mb-5 sd:text-sm sd:text-[var(--sd-color-text-2)]"
        >产品设计组 · 6 位协作者</p
      >
      <List size="small" class="sd:mb-6">
        <template #header>交付文件</template>
        <ListItem v-for="doc in documents" :key="doc.name">
          <div class="sd:flex sd:w-full sd:items-center sd:justify-between sd:gap-3">
            <div
              ><strong>{{ doc.name }}</strong
              ><div class="sd:text-xs sd:text-[var(--sd-color-text-2)]">{{
                doc.activity
              }}</div></div
            >
            <Tag>{{ doc.status }}</Tag>
          </div>
        </ListItem>
      </List>
      <Button
        v-if="opened"
        ref="back"
        type="primary"
        status="success"
        long
        size="large"
        shape="round"
        @click="reset"
        >返回起点</Button
      >
      <Button
        v-else
        ref="hold"
        type="outline"
        :disabled="opening"
        :loading="opening"
        :aria-busy="opening"
        long
        size="large"
        shape="round"
        class="sd:relative sd:overflow-hidden sd:touch-none sd:select-none"
        :ellipsis="false"
        @click="activate($event)"
        @pointerdown="start($event)"
        @pointermove="move"
        @pointerup="end"
        @pointerleave="end"
        @pointercancel="end"
        @blur="cancel"
      >
        {{ opening ? '正在打开…' : '长按确认' }}
        <span
          v-if="!opening"
          data-hold-fill
          aria-hidden="true"
          class="sd:pointer-events-none sd:absolute sd:inset-0 sd:flex sd:items-center sd:justify-center sd:bg-[rgb(var(--sd-primary-6))] sd:dark:bg-[rgb(var(--sd-primary-4))] sd:text-white"
          style="clip-path: inset(0 100% 0 0)"
          >长按确认</span
        >
      </Button>
    </Card>
  </Sweep>
</template>

<script setup lang="ts">
  import { nextTick, onBeforeUnmount, ref, useTemplateRef, watch } from 'vue';

  import { Button, Card, List, ListItem, Tag, Sweep, type SweepInstance } from '@sdata/web-vue';
  import { IconCheckCircle, IconFolder } from '@sdata/web-vue/es/icon/index.js';

  const sweep = useTemplateRef<SweepInstance>('sweep');
  const documents = [
    { name: '发布说明', activity: '林夏 · 今天 10:42', status: '待评审' },
    { name: '交互验收清单', activity: '周南 · 今天 09:18', status: '已核对' },
    { name: '上线排期', activity: '陈舟 · 昨天 16:30', status: '已定稿' },
  ];
  const opened = ref(false);
  const opening = ref(false);
  const hold = useTemplateRef('hold');
  const back = useTemplateRef('back');
  let restoreFocus = false;
  watch(
    opened,
    () => {
      if (restoreFocus && document.activeElement === document.body)
        (opened.value ? back.value : hold.value)?.$el.focus({ preventScroll: true });
      restoreFocus = false;
      opening.value = false;
    },
    { flush: 'post' },
  );

  function reset(event: MouseEvent) {
    restoreFocus = event.currentTarget === document.activeElement;
    opened.value = false;
  }

  let holdPointer: number;
  let fill: Animation | undefined;

  function activate(event: MouseEvent) {
    if (event.detail === 0) {
      const button = event.currentTarget as HTMLButtonElement;
      button.focus({ preventScroll: true });
      void openWorkspace(button);
    }
  }

  function move(event: PointerEvent) {
    if (event.pointerId !== holdPointer || !fill) return;
    const { left, right, top, bottom } = (
      event.currentTarget as HTMLElement
    ).getBoundingClientRect();
    if (
      event.clientX < left ||
      event.clientX >= right ||
      event.clientY < top ||
      event.clientY >= bottom
    )
      cancel();
  }

  function start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    if (opening.value || fill) return;
    const button = event.currentTarget as HTMLButtonElement;
    holdPointer = event.pointerId;
    fill = button
      .querySelector<HTMLElement>('[data-hold-fill]')!
      .animate([{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], {
        duration: 900,
        fill: 'forwards',
      });
    fill.onfinish = () => void openWorkspace(button);
  }

  async function openWorkspace(button: HTMLElement) {
    if (opening.value) return;
    restoreFocus = button === document.activeElement;
    fill?.cancel();
    fill = undefined;
    opening.value = true;
    try {
      await nextTick();
      await sweep.value?.run(button);
    } finally {
      // Only a cancelled opening still owns this button after run settles.
      if (button.isConnected) {
        opening.value = false;
        await nextTick();
        if (restoreFocus && document.activeElement === document.body)
          button.focus({ preventScroll: true });
        restoreFocus = false;
      }
    }
  }

  function end(event: PointerEvent) {
    if (event.pointerId === holdPointer) cancel();
  }

  function cancel() {
    if (fill?.playState !== 'running') return;
    fill.cancel();
    fill = undefined;
  }
  onBeforeUnmount(() => fill?.cancel());
</script>
