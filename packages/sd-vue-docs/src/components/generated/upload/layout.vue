<template>
  <sd-space wrap class="sd:mb-3">
    <sd-button @click="layout = 'text'">文本</sd-button>
    <sd-button @click="layout = 'picture'">列表</sd-button>
    <sd-button @click="layout = 'picture-card'">卡片</sd-button>
    <sd-button :disabled="layout === 'text'" @click="fit = fit === 'cover' ? 'contain' : 'cover'">
      {{ fit === 'cover' ? '显示完整画面' : '铺满预览区' }}
    </sd-button>
  </sd-space>
  <sd-upload :object-fit="fit" multiple :list-type="layout" :default-file-list="files" />
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const fit = ref<'cover' | 'contain'>('cover');
  const layout = ref<'text' | 'picture' | 'picture-card'>('picture-card');
  function photo(name: string, color: string) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="270"><rect width="480" height="270" fill="${color}"/><circle cx="320" cy="95" r="44" fill="#fff3cd"/><path d="M0 225 145 78 340 270H0" fill="#314866"/><path d="M40 270 300 155 480 215V270" fill="#497f84"/></svg>`;
    return new File([svg], name, { type: 'image/svg+xml' });
  }

  const files = [
    photo('清晨.svg', '#a4d8ed'),
    photo('黄昏.svg', '#f5ac86'),
    new File(['说明'], '项目说明.txt', { type: 'text/plain' }),
  ];
</script>
