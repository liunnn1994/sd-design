<script setup lang="ts">
  import { ref } from 'vue';

  defineProps<{ trigger: string }>();
  const count = ref(0);
</script>

<template>
  <span id="stateful" @click="count++">{{ trigger }}/{{ count }}</span>
</template>
