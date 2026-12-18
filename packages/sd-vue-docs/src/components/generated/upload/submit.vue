<template>
  <sd-upload
    ref="upload"
    :auto-upload="false"
    :server="send"
    @success="message = '上传完成 · ' + $event.state.value"
    @remove="message = ''"
    @error="message = '上传失败'"
  />
  <sd-space wrap
    ><sd-button @click="upload?.browse()">选择文件</sd-button
    ><sd-button type="primary" @click="upload?.submit()">开始上传</sd-button
    ><sd-button @click="upload?.clear()">清空</sd-button
    ><span v-if="message" role="status">{{ message }}</span></sd-space
  >
</template>
<script setup lang="ts">
  import type { UploadInstance } from '@sdata/web-vue';

  import { ref } from 'vue';
  const upload = ref<UploadInstance>();
  const message = ref('');
  const send = async (file: File) => 'demo/' + file.name;
</script>
