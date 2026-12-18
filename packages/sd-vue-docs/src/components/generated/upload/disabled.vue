<template>
  <sd-upload :disabled="disabled" multiple :default-file-list="initial" />
  <sd-button @click="disabled = !disabled">{{ disabled ? '允许编辑' : '禁止编辑' }}</sd-button>
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const disabled = ref(true);
  const initial = [new File(['2026'], '入职材料.txt')];
</script>
