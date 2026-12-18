<template>
  <sd-upload v-model:file-list="files" multiple :limit="3" />
  <p>{{ files.map((file) => file.name).join('、') || '尚未选择文件' }}</p>
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const files = ref<File[]>([]);
</script>
