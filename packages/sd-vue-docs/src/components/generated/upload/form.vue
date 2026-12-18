<template>
  <form @submit.prevent="read"
    ><sd-upload name="attachments" multiple /><sd-space wrap
      ><sd-button html-type="submit">读取表单</sd-button
      ><span role="status">{{ message }}</span></sd-space
    ></form
  >
</template>
<script setup lang="ts">
  import { ref } from 'vue';
  const message = ref('');
  function read(event: Event) {
    const files = new FormData(event.currentTarget as HTMLFormElement).getAll('attachments');
    message.value = 'attachments 字段包含 ' + files.length + ' 个文件';
  }
</script>
