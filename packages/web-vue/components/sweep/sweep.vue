<template>
  <div ref="surface" :class="prefixCls">
    <slot :run="run" />
  </div>
</template>

<script lang="ts" setup>
  import type { SweepHandle, SweepProps, SweepRun } from '@sdata/web-core/sweep/types';

  import { nextTick, onBeforeUnmount, useTemplateRef } from 'vue';

  import { runSweep } from '@sdata/web-core/sweep/foundation';

  import { getPrefixCls } from '../_utils/global-config';

  defineOptions({ name: 'Sweep' });
  const props = defineProps<SweepProps>();
  const emit = defineEmits<{ change: []; finish: [] }>();
  defineSlots<{
    /**
     * @zh 使用 run 在扫带中更新内容。
     * @en Use run to update content during the sweep.
     */
    default(props: { run: SweepRun }): void;
  }>();

  const prefixCls = getPrefixCls('sweep');
  const surface = useTemplateRef('surface');
  const lifetime = new AbortController();
  onBeforeUnmount(() => lifetime.abort());

  const run: SweepRun = (change, trigger, playback) => {
    const {
      scope = 'element',
      duration,
      from,
      colors,
      work,
      tune,
      at,
      keep,
      under,
      span,
      above,
    } = props;
    return runSweep(
      async (runNested) => {
        emit('change');
        await change?.(runNested);
        await nextTick();
      },
      {
        target: scope === 'element' ? surface.value : null,
        trigger: trigger ?? null,
        signal: lifetime.signal,
        onFinish: () => emit('finish'),
        ...(duration !== undefined && { duration }),
        ...(from !== undefined && { from }),
        ...(colors !== undefined && { colors }),
        ...(work !== undefined && { work }),
        ...(tune !== undefined && { tune }),
        ...(at !== undefined && { at }),
        ...(keep !== undefined && { keep }),
        ...(under !== undefined && { under }),
        ...(span !== undefined && { span }),
        ...(above !== undefined && { above }),
        ...playback,
      },
    );
  };
  defineExpose<SweepHandle>({
    run: (trigger, playback) => run(undefined, trigger, playback),
  });
</script>
