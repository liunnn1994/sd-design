<template>
  <div :class="prefixCls">
    <slot name="trigger" :browse="browse" :disabled="!!mergedDisabled" />
    <div :data-list-type="listType" ref="host" :hidden="!!$slots.trigger && !showFileList" />
    <FilePreviewer v-if="preview" v-bind="preview" visible @close="closePreview" />
  </div>
</template>

<script setup lang="ts">
  import type { UploadOptions, UploadFile, UploadError } from '@sdata/web-core/upload/types';

  import { computed, nextTick, onBeforeUnmount, onMounted, ref, toRef, watch } from 'vue';

  import {
    mountUpload,
    type UploadController,
    type UploadPreview,
  } from '@sdata/web-core/upload/foundation';

  import { useFormItem } from '../_hooks/use-form-item';
  import { getPrefixCls } from '../_utils/global-config';
  import FilePreviewer from '../file-previewer';
  import { useI18n } from '../locale';

  defineOptions({ name: 'Upload' });
  const props = withDefaults(defineProps<UploadOptions & { showFileList?: boolean }>(), {
    autoUpload: true,
    showFileList: true,
  });
  const emit = defineEmits<{
    'update:fileList': [files: File[]];
    'change': [files: File[]];
    'preview': [file: UploadFile];
    'add': [file: UploadFile];
    'remove': [file: UploadFile];
    'progress': [file: UploadFile, progress: number];
    'success': [file: UploadFile];
    'abort': [file: UploadFile];
    'error': [error: UploadError, file: UploadFile];
  }>();
  const prefixCls = getPrefixCls('upload');
  const host = ref<HTMLElement>();
  const { locale } = useI18n();
  const { mergedDisabled, eventHandlers } = useFormItem({ disabled: toRef(props, 'disabled') });
  const options = computed(() => ({ ...props, disabled: !!mergedDisabled.value }));
  const preview = ref<UploadPreview>();
  function closePreview() {
    preview.value = undefined;
    controller.closePreview();
  }
  let controller: UploadController;
  onMounted(() => {
    controller = mountUpload(host.value!, options.value, locale.value, {
      onChange(files) {
        emit('update:fileList', files);
        emit('change', files);
        eventHandlers.value?.onChange?.();
        if (props.fileList)
          void nextTick(() => {
            if (host.value) controller.update(options.value, locale.value);
          });
      },
      showPreview: (value) => {
        preview.value = value;
      },
      onPreview: (file) => emit('preview', file),
      onAdd: (file) => emit('add', file),
      onRemove: (file) => emit('remove', file),
      onProgress: (file, progress) => emit('progress', file, progress),
      onSuccess: (file) => emit('success', file),
      onAbort: (file) => emit('abort', file),
      onError: (error, file) => emit('error', error, file),
    });
  });
  watch([options, locale], ([value, language]) => controller.update(value, language));
  onBeforeUnmount(() => controller.destroy());
  const browse = () => controller.browse();
  defineExpose({ browse, submit: () => controller.submit(), clear: () => controller.clear() });
</script>
