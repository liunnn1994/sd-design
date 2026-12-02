<template>
  <sd-button class="sd:mr-4" @click="animated = !animated">切换动画</sd-button>
  <sd-relative-time :datetime="datetime" :animated="animated" format="duration" />
</template>

<script setup lang="ts">
  import { ref } from 'vue';
  const animated = ref(true);
  const datetime = new Date(Date.now() - 7520000).toISOString();
</script>
