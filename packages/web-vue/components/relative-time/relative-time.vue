<template>
  <Tooltip :content="tooltip" :disabled="!tooltip">
    <time
      ref="root"
      :class="getPrefixCls('relative-time')"
      :datetime="relativeTimeDatetime(props.date, props.datetime, props.unix)"
      :aria-label="props.animated ? display?.text : undefined"
      :lang="props.lang"
      :time-zone="props.timeZone"
      :hour-cycle="props.hourCycle"
      :data-format="props.format"
      :tabindex="tooltip ? 0 : undefined"
      v-bind="$attrs"
    >
      <span v-if="display" :aria-hidden="props.animated || undefined">
        <span v-for="(run, index) in runs" :key="index" :dir="run.numeric ? 'ltr' : undefined">
          <template v-for="(part, partIndex) in run.parts" :key="partIndex">
            <span
              v-if="part.value !== undefined"
              data-relative-time-number
              :data-number-width="props.animated ? part.text : undefined"
              :data-gap-before="part.gapBefore || undefined"
              :data-gap-after="part.gapAfter || undefined"
            >
              <NumberFlow
                v-if="props.animated"
                :value="part.value"
                :locales="part.locale"
                :format="part.format"
              />
              <template v-else>{{ part.text }}</template>
            </span>
            <template v-else>{{ part.text }}</template>
          </template>
        </span>
      </span>
      <slot v-else />
    </time>
  </Tooltip>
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
  import { relativeTimeRuns } from '@sdata/web-core/relative-time/numbers';

  import { getPrefixCls } from '../_utils/global-config';
  import NumberFlow from '../number-flow';
  import Tooltip from '../tooltip';

  defineOptions({ name: 'RelativeTime', inheritAttrs: false });
  const props = withDefaults(defineProps<RelativeTimeOptions>(), {
    animated: true,
    showTooltip: true,
  });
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
  const tooltip = computed(() =>
    props.showTooltip ? (props.title ?? display.value?.title) : undefined,
  );
  const runs = computed(() =>
    display.value ? relativeTimeRuns(display.value.text, display.value.locale) : [],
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
      const event = displayedTimeEvent(root.value, value, previous, tooltip.value);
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
