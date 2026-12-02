<template>
  <time
    ref="root"
    :class="getPrefixCls('relative-time')"
    :datetime="relativeTimeDatetime(props.date, props.datetime)"
    :aria-label="props.animated ? display?.text : undefined"
    :lang="props.lang"
    :time-zone="props.timeZone"
    :hour-cycle="props.hourCycle"
    :data-format="props.format"
    :title="props.title ?? display?.title"
  >
    <span v-if="display && props.animated" aria-hidden="true">
      <template v-for="(part, index) in parts" :key="index">
        <NumberFlow
          v-if="part.value !== undefined"
          :value="part.value"
          :locales="part.locale"
          :format="part.format"
        />
        <template v-else>{{ part.text }}</template>
      </template>
    </span>
    <template v-else-if="display">{{ display.text }}</template>
    <slot v-else />
  </time>
</template>

<script setup lang="ts">
  import type {
    RelativeTimeOptions,
    RelativeTimeUpdatedEvent,
  } from '@sdata/web-core/relative-time/foundation';

  import { computed, onMounted, onBeforeUnmount, shallowRef, watch, useTemplateRef } from 'vue';

  import {
    connectRelativeTime,
    displayedTimeEvent,
    type RelativeTimeDisplay,
  } from '@sdata/web-core/relative-time/driver';
  import { relativeTimeDatetime } from '@sdata/web-core/relative-time/foundation';
  import { relativeTimeParts } from '@sdata/web-core/relative-time/numbers';

  import { getPrefixCls } from '../_utils/global-config';
  import NumberFlow from '../number-flow';

  defineOptions({ name: 'RelativeTime' });
  const props = withDefaults(defineProps<RelativeTimeOptions>(), { animated: true });
  defineSlots<{
    /** @zh 初始回退内容 @en Initial fallback content. */
    default?(): unknown;
  }>();
  const emit = defineEmits<{
    /** @zh 格式化文本或标题变化时触发 @en Fired when the formatted text or title changes. */
    'relative-time-updated': [event: RelativeTimeUpdatedEvent];
  }>();
  const root = useTemplateRef('root');
  const display = shallowRef<RelativeTimeDisplay>();
  const parts = computed(() =>
    display.value && props.animated
      ? relativeTimeParts(display.value.text, display.value.locale)
      : [],
  );
  let driver: ReturnType<typeof connectRelativeTime> | undefined;
  function update() {
    driver?.update();
  }
  onMounted(() => {
    driver = connectRelativeTime(
      root.value!,
      () => props,
      (value) => {
        display.value = value;
      },
    );
  });
  watch(props, update, { flush: 'post' });
  watch(
    display,
    (value, previous) => {
      if (!root.value) return;
      const event = displayedTimeEvent(root.value, value, previous);
      if (event) {
        root.value.dispatchEvent(event);
        emit('relative-time-updated', event);
      }
    },
    { flush: 'post' },
  );
  onBeforeUnmount(() => driver?.disconnect());
  defineExpose({ update });
</script>
