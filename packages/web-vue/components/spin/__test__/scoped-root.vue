<script setup lang="ts">
  import Spin from '../index';
</script>

<template>
  <Spin class="widget" :loading="false">Content</Spin>
</template>

<style scoped>
  .widget {
    display: grid;
  }
</style>
