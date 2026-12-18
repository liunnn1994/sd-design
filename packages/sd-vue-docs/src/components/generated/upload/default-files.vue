<template>
  <sd-upload :default-file-list="initial" multiple />
</template>
<script setup lang="ts">
  const initial = [
    new File(['Date,Amount\n2026-01-01,128'], '一月明细.csv', { type: 'text/csv' }),
    new File(['会议记录'], '项目周报.txt', { type: 'text/plain' }),
  ];
</script>
