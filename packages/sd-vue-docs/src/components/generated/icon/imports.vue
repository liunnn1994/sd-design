<script setup lang="ts">
  import { ref } from 'vue';

  import { Button, Space } from '@sdata/web-vue';
  import { Bookmark } from '@sdata/web-vue/icons';
  import { Folder } from '@sdata/web-vue/icons/duotone';
  import { Calendar } from '@sdata/web-vue/icons/line';

  const liked = ref(false);
</script>

<template>
  <Space align="center" :size="20" wrap>
    <Calendar :size="24" :stroke-width="1.5" title="日历" />
    <Folder :size="24" title="文件夹" />
    <Button data-kubai-trigger :aria-pressed="liked">
      <template #icon>
        <Bookmark v-model:active="liked" trigger="parent" variant="soft" :size="20" />
      </template>
      <span>{{ liked ? '已收藏' : '收藏' }}</span>
    </Button>
  </Space>
</template>
