<template>
  <sd-button type="primary" @click="handleNotification"> 打开通知 </sd-button>
</template>

<script setup lang="tsx">
  import { Button, Notification, Space } from '@sdata/web-vue';

  function handleNotification() {
    const id = `${Date.now()}`;
    const closeNotification = Notification.info({
      id,
      title: '通知',
      content: '这是一条通知！',
      duration: 0,
      footer: () => (
        <Space>
          {{
            default: () => [
              <Button type="secondary" size="small" onClick={() => Notification.remove(id)}>
                {{ default: () => '取消' }}
              </Button>,
              <Button type="primary" size="small" onClick={() => closeNotification.close()}>
                {{ default: () => '确认' }}
              </Button>,
            ],
          }}
        </Space>
      ),
    });
  }
</script>
