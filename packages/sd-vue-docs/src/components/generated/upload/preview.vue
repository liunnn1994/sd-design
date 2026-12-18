<template>
  <sd-upload
    list-type="picture-card"
    multiple
    accept="image/*,application/pdf,audio/*,video/*"
    @preview="name = $event.file.name"
  />
  <p v-if="name">最近预览：{{ name }}</p>
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const name = ref('');
</script>
