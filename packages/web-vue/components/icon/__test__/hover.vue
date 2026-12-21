<script setup lang="ts">
  import { ref } from 'vue';

  import Folder from 'kubai-icons-vue/icons/folder';
  import Plus from 'kubai-icons-vue/line/icons/plus';

  import BloomMenu from '../../bloom-menu';
  import Button from '../../button';
  import Link from '../../link';
  import Tag from '../../tag';

  const hovered = ref(false);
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
        <span>
          <span><Folder class="animated" trigger="hover" /></span>
        </span>
        <Folder class="controlled" :hover="hovered" />
        <Folder class="active" :hover="true" />
        <Plus class="still" trigger="none" />
      </template>
      <span class="label">添加</span><Folder class="nested" />
    </component>
    <button id="outside" @click="hovered = !hovered">切换受控动画</button>
    <BloomMenu
      :items="[
        { value: 0, label: 'First' },
        { value: 1, label: 'Folder' },
      ]"
    >
      <template #icon><Folder class="animated" /></template>
    </BloomMenu>
  </div>
</template>
