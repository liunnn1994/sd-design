<template>
  <sd-relative-time :datetime="datetime" format="duration" precision="second" />
</template>

<script setup lang="ts">
  const datetime = new Date(Date.now() - 7520000).toISOString();
</script>
