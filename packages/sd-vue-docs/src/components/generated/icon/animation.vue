<script setup lang="ts">
  import { ref } from 'vue';

  import { Button, Space, Switch } from '@sdata/web-vue';
  import { Calendar } from '@sdata/web-vue/icons/line';

  const animated = ref(true);
</script>

<template>
  <Space align="center" :size="20" wrap>
    <Space align="center" :size="8">
      <span>动画</span>
      <Switch v-model="animated" aria-label="图标动画" />
    </Space>
    <Button data-kubai-trigger>
      <template #icon>
        <Calendar
          variant="line-duo"
          :stroke-width="1.5"
          color="#149983"
          :trigger="animated ? 'parent' : 'none'"
          :size="20"
        />
      </template>
      <span>日历</span>
    </Button>
  </Space>
</template>
