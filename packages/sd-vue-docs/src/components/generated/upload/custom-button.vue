<template>
  <sd-space wrap
    ><sd-upload
      accept=".json"
      :show-file-list="false"
      @add="fileName = $event.file.name"
      @error="fileName = '仅支持 JSON 文件'"
    >
      <template #trigger="{ browse, disabled }"
        ><sd-button type="outline" :disabled="disabled" @click="browse"
          >选择配置文件</sd-button
        ></template
      ></sd-upload
    >
    <span role="status">{{ fileName }}</span></sd-space
  >
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const fileName = ref('未选择文件');
</script>
