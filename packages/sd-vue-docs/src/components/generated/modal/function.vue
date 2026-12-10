<template>
  <sd-button @click="handleClick">打开对话框</sd-button>
</template>

<script setup lang="tsx">
  import { defineComponent } from 'vue';

  import { Modal, Button } from '@sdata/web-vue';

  const ModalContent = defineComponent({
    setup() {
      const onClick = () => {
        Modal.info({
          title: '提示标题',
          content: '这是一条嵌套提示消息',
        });
      };

      return () => (
        <div class="info-modal-content">
          <span style="margin-bottom: 10px;">这是一条提示消息</span>
          <Button size="mini" onClick={onClick}>
            {{ default: () => '打开嵌套对话框' }}
          </Button>
        </div>
      );
    },
  });

  const handleClick = () => {
    Modal.info({
      title: '提示标题',
      content: () => <ModalContent />,
    });
  };
</script>

<style>
  .info-modal-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
</style>
