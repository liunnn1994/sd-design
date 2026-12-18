<script setup lang="ts">
  import { ref } from 'vue';

  import { Button, Space } from '@sdata/web-vue';
  import { DynamicIcon } from '@sdata/web-vue/icons/dynamic';
  import { DynamicIcon as LineIcon } from '@sdata/web-vue/icons/line/dynamic';

  const saved = ref(false);
</script>

<template>
  <Space align="center" :size="20" wrap>
    <LineIcon name="calendar" :size="24" title="日历" data-testid="icon-demo-preview" />
    <Button data-kubai-trigger :aria-pressed="saved">
      <template #icon>
        <DynamicIcon name="bookmark" trigger="parent" v-model:active="saved" :size="20" />
      </template>
      <span>{{ saved ? '已收藏' : '收藏' }}</span>
    </Button>
  </Space>
</template>
