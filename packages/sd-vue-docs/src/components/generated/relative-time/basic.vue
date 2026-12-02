<template>
  <sd-relative-time :datetime="datetime" />
</template>

<script setup lang="ts">
  const datetime = new Date(Date.now() - 7520000).toISOString();
</script>
