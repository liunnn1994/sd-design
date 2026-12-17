<script setup lang="ts">
  import type { Component } from 'vue';
  import { onBeforeUnmount, shallowRef, useId } from 'vue';

  import type { DocsFramework } from '../../utils/framework-navigation';

  const props = withDefaults(
    defineProps<{
      source: string;
      mainFile: string;
      framework?: DocsFramework;
    }>(),
    { framework: 'vue' },
  );

  const expanded = shallowRef(false);
  const panel = shallowRef<Component>();
  const loading = shallowRef(false);
  const loadError = shallowRef('');
  const panelId = `demo-editor-${useId()}`;
  let disposed = false;

  function togglePreview(event: MouseEvent, attribute: 'data-grid' | 'data-narrow') {
    const button = event.currentTarget as HTMLButtonElement;
    const block = button.closest('.demo-block')!;
    button.setAttribute('aria-pressed', String(block.toggleAttribute(attribute)));
  }

  async function toggleEditor() {
    expanded.value = !expanded.value;
    if (!expanded.value || panel.value || loading.value) return;
    loading.value = true;
    loadError.value = '';
    try {
      const module = await import('./LiveCodesPanel.vue');
      if (!disposed) panel.value = module.default;
    } catch (error) {
      if (!disposed) loadError.value = error instanceof Error ? error.message : '编辑器加载失败';
    } finally {
      if (!disposed) loading.value = false;
    }
  }

  onBeforeUnmount(() => {
    disposed = true;
  });
</script>

<template>
  <div class="demo-editor" :data-framework="framework">
    <div class="demo-editor__toolbar">
      <button
        class="demo-editor__tool"
        type="button"
        aria-pressed="false"
        @click="togglePreview($event, 'data-grid')"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <path d="M3 3h10v10H3zM8 3v10M3 8h10" fill="none" stroke="currentColor" />
        </svg>
        点阵
      </button>
      <button
        class="demo-editor__tool"
        type="button"
        aria-pressed="false"
        title="将示例容器限制在 390px 内"
        @click="togglePreview($event, 'data-narrow')"
      >
        <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
          <rect x="4" y="1.5" width="8" height="13" rx="2" stroke="currentColor" fill="none" />
          <circle cx="8" cy="12" r="0.8" fill="currentColor" />
        </svg>
        窄屏
      </button>
      <button
        class="demo-editor__button"
        type="button"
        :aria-expanded="expanded"
        :aria-controls="panelId"
        @click="toggleEditor"
      >
        {{ expanded ? '收起' : '在线编辑' }}
      </button>
    </div>
    <div v-show="expanded" :id="panelId" class="demo-editor__panel">
      <div v-if="loading" class="demo-editor__state" role="status">编辑器加载中…</div>
      <div
        v-else-if="loadError"
        class="demo-editor__state demo-editor__state--error"
        role="alert"
        >{{ loadError }}</div
      >
      <component
        :is="panel"
        v-if="panel"
        :framework="framework"
        :source="source"
        :main-file="mainFile"
      />
    </div>
  </div>
</template>

<style lang="scss">
  .demo-editor {
    &__toolbar {
      display: flex;
      gap: 4px;
      align-items: center;
      justify-content: space-between;
      padding: 8px;
      background: var(--sl-color-gray-7);
    }

    &__button {
      margin-left: auto;
    }

    &__tool,
    &__button {
      display: inline-flex;
      gap: 4px;
      align-items: center;
      min-height: 32px;
      padding: 0 8px;
      color: var(--sd-color-text-2);
      font: inherit;
      font-size: 14px;
      background: transparent;
      border: 0;
      border-radius: 8px;
      cursor: pointer;
      transition:
        background-color 120ms ease,
        color 120ms ease;

      &:hover,
      &[aria-expanded='true'],
      &[aria-pressed='true'] {
        color: rgb(var(--sd-primary-6));
        background: var(--sd-color-primary-light-1);
      }

      &:focus-visible {
        outline: 2px solid rgb(var(--sd-primary-6));
        outline-offset: 2px;
      }
    }

    &__panel {
      border-top: 1px solid var(--sl-color-gray-5);
    }

    &__state {
      padding: 1rem;
      color: var(--sl-color-gray-2);
    }

    &__state--error {
      color: rgb(var(--sd-danger-6));
    }
  }
</style>
