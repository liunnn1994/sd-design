<template>
  <sd-upload
    multiple
    @add="record('添加 ' + $event.file.name)"
    @remove="record('移除 ' + $event.file.name)"
    @change="record('已选择 ' + $event.length + ' 个文件')"
  />
  <ol aria-live="polite"
    ><li v-for="(line, i) in log" :key="i">{{ line }}</li></ol
  >
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const log = ref<string[]>([]);
  function record(line: string) {
    log.value = [...log.value.slice(-5), line];
  }
</script>
