<script setup lang="ts">
  import { defineAsyncComponent, ref } from 'vue';

  import { DynamicIcon } from 'kubai-icons-vue/dynamic';
  import Bookmark from 'kubai-icons-vue/icons/bookmark';
  import Folder from 'kubai-icons-vue/icons/folder';
  import Plus from 'kubai-icons-vue/line/icons/plus';

  import BloomMenu from '../../bloom-menu';
  import Button from '../../button';
  import Link from '../../link';
  import Tag from '../../tag';
  import IconPlus from '../icon-plus';
  import Fixed from './fixed.vue';

  const AsyncFolder = defineAsyncComponent(async () => Folder);
  const replaced = ref(false);
  const clicks = ref(0);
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
    <div>
      <Button id="bookmarks" style="padding: 10px 28px">
        <template #icon>
          <Bookmark class="normal" @update:active="clicks++" />
          <Bookmark class="manual" :hover="false" @update:active="clicks++" />
          <Folder class="parent" trigger="parent" :hover="false" />
          <IconPlus class="generated-static" />
          <Teleport to="body"><span id="teleported-icon">I</span></Teleport>
        </template>
        保存
      </Button>
      <output id="clicks">{{ clicks }}</output>
      <Tag id="dynamic" style="padding: 12px 24px">
        <template #icon><DynamicIcon name="folder" class="lazy" /></template>
        <Folder class="auto" trigger="auto" />动态
      </Tag>
    </div>
    <div>
      <Button id="single"
        ><template #icon><Folder class="animated" /></template
        ><span class="label">Folder</span></Button
      >
      <Button id="fixed"
        ><template #icon><Fixed /></template>Fixed</Button
      >
      <Button id="plus"
        ><template #icon><Plus /></template>Plus</Button
      >
      <Button id="async"
        ><template #icon><AsyncFolder class="animated" /></template>Async</Button
      >
      <Button id="replace" @click="replaced = true">
        <template #icon><component :is="replaced ? Fixed : Folder" /></template>Replace
      </Button>
      <Button id="swap"
        ><template #icon><component :is="hovered ? Folder : 'span'" class="animated" /></template
        >Swap</Button
      >
    </div>
    <BloomMenu
      :items="[
        { value: 0, label: 'First' },
        { value: 1, label: 'Folder' },
      ]"
    >
      <template #item="{ index }"><span v-if="index === 0">First</span></template>
      <template #icon><Folder class="animated" /></template>
    </BloomMenu>
  </div>
</template>
