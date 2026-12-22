<script setup lang="ts">
  import { defineAsyncComponent, ref } from 'vue';

  import { DynamicIcon } from 'kubai-icons-vue/dynamic';
  import Bookmark from 'kubai-icons-vue/icons/bookmark';
  import Folder from 'kubai-icons-vue/icons/folder';
  import { DynamicIcon as DynamicLine } from 'kubai-icons-vue/line/dynamic';
  import Calendar from 'kubai-icons-vue/line/icons/calendar';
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
  import Stateful from './stateful.vue';

  const AsyncFolder = defineAsyncComponent(async () => Folder);
  const replaced = ref(false);
  const showDelete = ref(false);
  const name = ref('plus');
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
          <span><Folder class="animated" /></span>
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
          <Bookmark class="normal" :title="changed ? 'saved' : 'save'" @update:active="clicks++" />
          <Bookmark class="manual" :hover="false" @update:active="clicks++" />
          <Folder class="local" trigger="hover" />
          <IconPlus class="generated-static" trigger="none" />
          <Teleport to="body"><span id="teleported-icon">I</span></Teleport>
        </template>
        保存
      </Button>
      <output id="clicks">{{ clicks }}</output>
      <Tag id="dynamic" style="padding: 12px 24px">
        <template #icon
          ><DynamicIcon :name="changed ? 'bookmark' : 'folder'" class="lazy"
        /></template>
        <Folder class="auto" trigger="auto" />动态
      </Tag>
    </div>
    <div>
      <Button>
        <template #icon><Stateful :trigger="changed ? 'none' : 'hover'" /></template>
        State
      </Button>
    </div>
    <div>
      <button id="change" @click="changed = !changed">Change</button>
      <Button id="single"
        ><template #icon
          ><Folder
            class="animated"
            :title="changed ? 'new' : 'old'"
            @pointerenter="events.push('enter')"
            @pointerleave="events.push('leave')" /></template
        ><span class="label">Folder</span></Button
      >
      <output id="pointer-events">{{ events.join(',') }}</output>
      <Button id="fixed"
        ><template #icon><Fixed trigger="none" /></template>Fixed</Button
      >
      <Button id="plus"
        ><template #icon><Plus :stroke-width="changed ? 1 : 2" /></template>Plus</Button
      >
      <Button id="calendar">
        <template #icon
          ><Calendar
            :title="changed ? 'after' : 'before'"
            :stroke-width="hovered ? 1 : 2" /><Calendar trigger="parent" /><Calendar trigger="none"
        /></template>
        Calendar
      </Button>
      <Button id="late-delete" @pointerenter="showDelete = true">
        <template #icon><DynamicLine v-if="showDelete" name="trash" /><IconPlus v-else /></template>
        删除
      </Button>
      <Button id="same-delete" @pointerenter="name = 'trash'">
        <template #icon><DynamicLine :name="name" /></template>
        动态
      </Button>
      <Button id="async"
        ><template #icon><AsyncFolder class="animated" /></template>Async</Button
      >
      <Button id="replace" @click="replaced = true">
        <template #icon><Fixed trigger="none" v-if="replaced" /><Folder v-else /></template>Replace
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
    <PageHeader show-back
      ><template #back-icon><Folder /></template
    ></PageHeader>
    <TypographyParagraph copyable
      ><template #copy-icon><Folder /></template>Copy</TypographyParagraph
    >
    <Table :data="[{ name: 'Item' }]" :columns="[{ accessorKey: 'name', enableColumnFilter: true }]"
      ><template #filterIcon><Folder /></template
    ></Table>
    <div id="parent-controls">
      <button @click="disabled = !disabled">Toggle</button>
      <Button href="#saved" :disabled="disabled">
        <template #icon><Bookmark @update:active="clicks++" /></template>
        <span>Button link</span>
      </Button>
      <Link href="#saved" :disabled="disabled">
        <template #icon><Bookmark @update:active="clicks++" /></template>
        <span>Text link</span>
      </Link>
      <Tree :data="[{ key: 'saved', title: 'Tree node', disabled }]">
        <template #icon><Bookmark @update:active="clicks++" /></template>
      </Tree>
    </div>
  </div>
</template>
