<script setup lang="ts">
  import { defineAsyncComponent, ref } from 'vue';

  import { DynamicIcon } from 'kubai-icons-vue/dynamic';
  import Bookmark from 'kubai-icons-vue/icons/bookmark';
  import Folder from 'kubai-icons-vue/icons/folder';
  import Plus from 'kubai-icons-vue/line/icons/plus';

  import BloomMenu from '../../bloom-menu';
  import Button from '../../button';
  import Link from '../../link';
  import PageHeader from '../../page-header';
  import Table from '../../table';
  import Tag from '../../tag';
  import Tree from '../../tree';
  import { TypographyParagraph } from '../../typography';
  import IconPlus from '../icon-plus';
  import Fixed from './fixed.vue';

  const AsyncFolder = defineAsyncComponent(async () => Folder);
  const replaced = ref(false);
  const events = ref<string[]>([]);
  const changed = ref(false);
  const clicks = ref(0);
  const disabled = ref(true);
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
          <span><Folder class="animated" trigger="parent" /></span>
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
          <Bookmark
            class="normal"
            :title="changed ? 'saved' : 'save'"
            @click.stop
            @update:active="clicks++"
          />
          <Bookmark class="manual" :hover="false" @update:active="clicks++" />
          <Folder class="local" trigger="hover" />
          <IconPlus class="generated-static" />
          <Teleport to="body"><span id="teleported-icon">I</span></Teleport>
        </template>
        保存
      </Button>
      <output id="clicks">{{ clicks }}</output>
      <Tag id="dynamic" style="padding: 12px 24px">
        <template #icon
          ><DynamicIcon trigger="parent" :name="changed ? 'bookmark' : 'folder'" class="lazy"
        /></template>
        <Folder class="auto" trigger="auto" />动态
      </Tag>
    </div>
    <div>
      <button id="change" @click="changed = !changed">Change</button>
      <Button id="single"
        ><template #icon
          ><Folder
            class="animated"
            trigger="parent"
            :title="changed ? 'new' : 'old'"
            @pointerenter="events.push('enter')"
            @pointerleave="events.push('leave')" /></template
        ><span class="label">Folder</span></Button
      >
      <output id="pointer-events">{{ events.join(',') }}</output>
      <Button id="fixed"
        ><template #icon><Fixed /></template>Fixed</Button
      >
      <Button id="plus"
        ><template #icon><Plus trigger="parent" :stroke-width="changed ? 1 : 2" /></template
        >Plus</Button
      >
      <Button id="async"
        ><template #icon><AsyncFolder trigger="parent" class="animated" /></template>Async</Button
      >
      <Button id="replace" @click="replaced = true">
        <template #icon><Fixed v-if="replaced" /><Folder v-else trigger="parent" /></template
        >Replace
      </Button>
      <Button id="swap"
        ><template #icon
          ><component :is="hovered ? Folder : 'span'" trigger="parent" class="animated" /></template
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
      <template #icon><Folder class="animated" trigger="parent" /></template>
    </BloomMenu>
    <PageHeader show-back
      ><template #back-icon><Folder trigger="parent" /></template
    ></PageHeader>
    <TypographyParagraph copyable
      ><template #copy-icon><Folder trigger="parent" /></template>Copy</TypographyParagraph
    >
    <Table :data="[{ name: 'Item' }]" :columns="[{ accessorKey: 'name', enableColumnFilter: true }]"
      ><template #filterIcon><Folder trigger="parent" /></template
    ></Table>
    <div id="parent-controls">
      <button @click="disabled = !disabled">Toggle</button>
      <Button href="#saved" :disabled="disabled">
        <template #icon><Bookmark trigger="parent" @update:active="clicks++" /></template>
        <span>Button link</span>
      </Button>
      <Link href="#saved" :disabled="disabled">
        <template #icon><Bookmark trigger="parent" @update:active="clicks++" /></template>
        <span>Text link</span>
      </Link>
      <Tree :data="[{ key: 'saved', title: 'Tree node', disabled }]">
        <template #icon><Bookmark trigger="parent" @update:active="clicks++" /></template>
      </Tree>
    </div>
  </div>
</template>
