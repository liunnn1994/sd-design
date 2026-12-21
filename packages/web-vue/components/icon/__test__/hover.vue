<script setup lang="ts">
  import Plus from 'kubai-icons-vue/line/icons/plus';

  import Button from '../../button';
  import Link from '../../link';
  import Tag from '../../tag';
  const controls = [
    ['button', Button],
    ['link', Link],
    ['tag', Tag],
  ] as const;
</script>
<template>
  <div style="padding: 40px">
    <component
      v-for="[id, control] in controls"
      :key="id"
      :is="control"
      :id="id"
      style="padding: 12px 24px"
    >
      <template #icon>
        <Plus class="animated" trigger="hover" />
        <Plus class="still" trigger="none" />
      </template>
      <span class="label">添加</span><Plus class="nested" />
    </component>
    <div id="outside">移出</div>
  </div>
</template>
