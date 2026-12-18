<template>
  <sd-upload
    :server="send"
    @progress="(_, value) => (message = '已上传 ' + Math.round(value * 100) + '%')"
    @abort="message = '上传已取消'"
    @success="message = '上传完成 · ' + $event.state.value"
    @remove="message = ''"
  />
  <p v-if="message" role="status">{{ message }}</p>
</template>
<script setup lang="ts">
  import type { UploadServer } from '@sdata/web-vue';

  import { ref } from 'vue';
  const message = ref('');
  const send: UploadServer = async (file, { signal, onProgress }) => {
    for (let loaded = 1; loaded <= 40; loaded++) {
      await new Promise((resolve) => setTimeout(resolve, 125));
      signal.throwIfAborted();
      onProgress({ lengthComputable: true, loaded, total: 40 });
    }
    return 'demo/' + file.name;
  };
</script>
