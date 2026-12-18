<template>
  <sd-upload
    accept="image/*"
    max-file-size="2MB"
    @error="message = '请选择不超过 2 MB 的图片'"
    @add="message = '图片已就绪'"
    @remove="message = ''"
  />
  <p v-if="message" role="status">{{ message }}</p>
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const message = ref('');
</script>
