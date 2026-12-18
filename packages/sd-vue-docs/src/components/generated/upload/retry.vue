<template>
  <sd-upload
    :server="send"
    @error="message = '上传失败，请点击上传按钮重试'"
    @success="message = '重试成功 · ' + $event.file.name"
    @remove="message = ''"
  />
  <p v-if="message" role="status">{{ message }}</p>
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const message = ref('');
  const attempted = new WeakSet<File>();
  async function send(file: File) {
    await new Promise((resolve) => setTimeout(resolve, 700));
    if (!attempted.has(file)) {
      attempted.add(file);
      throw new Error('模拟网络错误');
    }
    return file.name;
  }
</script>
