<script setup lang="ts">
  import type { KubaiIconProps } from '@sdata/web-vue/icons';

  import {
    computed,
    defineAsyncComponent,
    ref,
    shallowReactive,
    watch,
    type ObjectDirective,
  } from 'vue';

  import { ColorPicker, Input, Radio, RadioGroup, Select, Switch } from '@sdata/web-vue';
  import { useElementSize, useVirtualList } from '@vueuse/core';
  import duotone from 'kubai-icons/duotone/icons.json';
  import layered from 'kubai-icons/icons.json';
  import line from 'kubai-icons/line/icons.json';

  const { framework } = defineProps<{ framework: 'vue' | 'react' }>();
  const families = {
    layered: {
      label: '分层',
      icons: layered,
      component: defineAsyncComponent(() =>
        import('@sdata/web-vue/icons/dynamic').then((m) => m.DynamicIcon),
      ),
    },
    duotone: {
      label: '双色',
      icons: duotone,
      component: defineAsyncComponent(() =>
        import('@sdata/web-vue/icons/duotone/dynamic').then((m) => m.DynamicIcon),
      ),
    },
    line: {
      label: '线性',
      icons: line,
      component: defineAsyncComponent(() =>
        import('@sdata/web-vue/icons/line/dynamic').then((m) => m.DynamicIcon),
      ),
    },
  };
  const categories = {
    files: '文件与文档',
    text: '文本与编辑',
    interface: '界面',
    layout: '布局',
    arrows: '箭头',
    communication: '通信',
    people: '人物',
    security: '安全',
    devices: '设备',
    media: '媒体',
    charts: '图表',
    commerce: '商务与金融',
    time: '时间',
    weather: '天气',
    nature: '自然',
    home: '家居生活',
    food: '餐饮',
    travel: '出行与地图',
    transport: '交通工具',
    tools: '工具',
    development: '开发',
    science: '科学',
    education: '教育',
    health: '健康医疗',
    sports: '运动与游戏',
    shapes: '形状',
  };
  const family = ref<keyof typeof families>('layered');
  const current = computed(() => families[family.value]);
  const category = ref('all');
  const query = ref('');
  const selected = ref('');
  const mode = ref('multi');
  const color = ref('');
  const palette = ['#e07836', '#7c63d9', '#149983', '#d95079', '#4386de', '#bf8b19'];
  const colors = Object.fromEntries(
    Object.keys(categories).map((key, i) => [key, palette[i % palette.length]]),
  );
  const variant = ref<KubaiIconProps['variant']>('color');
  const animated = ref(true);
  const strokeWidth = ref(2);
  const variants = {
    layered: [
      { label: '标准', value: 'color' },
      { label: '柔和', value: 'soft' },
    ],
    line: [
      { label: '描边', value: 'outline' },
      { label: '双色线条', value: 'line-duo' },
      { label: '填充', value: 'fill' },
      { label: '实色着色', value: 'solid-tint' },
    ],
  };
  const options = computed(() => [
    { label: '全部分类', value: 'all' },
    ...Object.entries(categories)
      .filter(([value]) => current.value.icons.some((icon) => icon.category === value))
      .map(([value, label]) => ({ label, value })),
  ]);
  const matches = computed(() => {
    const term = query.value.trim().toLowerCase();
    return current.value.icons.filter(
      (item) =>
        (category.value === 'all' || item.category === category.value) &&
        (item.name.includes(term) ||
          item.name.replaceAll('-', '').includes(term) ||
          item.tags.some((tag) => tag.toLowerCase().includes(term))),
    );
  });
  const grid = ref<HTMLElement>();
  const { width } = useElementSize(grid);
  const columns = computed(() => Math.max(1, Math.floor(width.value / 116)));
  const rows = computed(() => {
    const result = [];
    for (let i = 0; i < matches.value.length; i += columns.value) {
      result.push(matches.value.slice(i, i + columns.value));
    }
    return result;
  });
  const rowHeight = 98;
  const { list, containerProps, wrapperProps, scrollTo } = useVirtualList(rows, {
    itemHeight: rowHeight,
    overscan: 1,
  });
  const visible = shallowReactive(new Set<string>());
  let observer: IntersectionObserver;
  const vObserve: ObjectDirective<HTMLButtonElement> = {
    mounted(button) {
      observer ??= new IntersectionObserver((entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          visible.add(entry.target.getAttribute('data-icon')!);
          observer.unobserve(entry.target);
        }
      });
      observer.observe(button);
    },
    unmounted(button) {
      observer.unobserve(button);
    },
  };
  watch(family, () => {
    visible.clear();
    variant.value = family.value === 'line' ? 'outline' : 'color';
    category.value = 'all';
  });
  watch([family, category, query], () => {
    scrollTo(0);
    selected.value = '';
  });
  const statement = computed(() => {
    const name = selected.value;
    if (!name) return '';
    const component = name
      .split('-')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join('');
    const suffix = family.value === 'layered' ? '' : '/' + family.value;
    return `import { ${component} } from '@sdata/web-${framework}/icons${suffix}';`;
  });
</script>

<template>
  <section class="icon-gallery not-content" aria-label="图标目录">
    <div class="filters">
      <RadioGroup v-model="family" type="button" aria-label="图标风格">
        <Radio v-for="(item, key) in families" :key="key" :value="key">{{ item.label }}</Radio>
      </RadioGroup>
      <div>
        <Select v-model="category" :allow-clear="false" :options="options" aria-label="图标分类" />
      </div>
      <Input
        v-model="query"
        :input-attrs="{ 'aria-label': '搜索图标' }"
        placeholder="搜索名称或标签，如 calendar、date"
        allow-clear
      />
    </div>
    <div class="controls">
      <RadioGroup v-model="mode" type="button" aria-label="图标配色">
        <Radio value="multi">多色</Radio>
        <Radio value="mono">单色</Radio>
      </RadioGroup>
      <div v-if="mode === 'mono'" class="picker" :class="{ inherited: !color }">
        <ColorPicker v-model="color" clearable :input-props="{ placeholder: '跟随文字' }" />
      </div>
      <div v-if="family !== 'duotone'" class="variant">
        <Select
          v-model="variant"
          :allow-clear="false"
          :options="variants[family]"
          aria-label="图标变体"
        />
      </div>
      <label v-if="family === 'line'" class="weight"
        >线宽 <input v-model.number="strokeWidth" type="range" min="0.25" max="3" step="0.25" />{{
          strokeWidth
        }}
      </label>
      <label class="motion"
        >动画 <Switch v-model="animated" size="small" aria-label="图标动画"
      /></label>
      <output data-testid="icon-demo-count"
        >{{ matches.length.toLocaleString('zh-CN') }} 个图标</output
      >
    </div>
    <div ref="grid" class="catalog">
      <div class="summary">
        <code v-if="statement" data-testid="icon-demo-import">{{ statement }}</code>
        <span v-else-if="matches.length"
          >{{ animated ? '悬停预览动效，' : '' }}点击查看导入代码</span
        >
        <span v-else>没有匹配的图标，请更换关键词或分类。</span>
      </div>
      <div
        v-show="matches.length"
        v-bind="containerProps"
        class="gallery-grid"
        data-testid="icon-demo-gallery"
      >
        <div v-bind="wrapperProps">
          <div
            v-for="row in list"
            :key="row.index"
            class="icon-row"
            :style="{
              height: rowHeight + 'px',
              gridTemplateColumns: 'repeat(' + columns + ', minmax(0, 1fr))',
            }"
          >
            <button
              v-for="item in row.data"
              :key="family + item.name"
              v-observe
              type="button"
              data-kubai-trigger
              :data-icon="item.name"
              :aria-pressed="selected === item.name"
              :title="item.name"
              @click="selected = item.name"
            >
              <span class="preview">
                <component
                  v-if="visible.has(item.name)"
                  :is="current.component"
                  :name="item.name"
                  :size="30"
                  :key="variant"
                  :color="mode === 'multi' ? colors[item.category] : color"
                  :badge-color="mode === 'multi' ? 'semantic' : 'currentColor'"
                  :variant="family === 'duotone' ? undefined : variant"
                  :stroke-width="strokeWidth"
                  :trigger="animated ? 'parent' : 'none'"
                />
              </span>
              <span class="name">{{ item.name }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped lang="scss">
  .icon-gallery {
    display: grid;
    gap: 12px;
    margin-block: 20px;
    color: inherit;

    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;

      > :nth-child(2) {
        width: 146px;
      }

      > :last-child {
        flex: 1 1 210px;
      }
    }

    .controls,
    .motion,
    .weight {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      font-size: 13px;
    }

    .picker {
      width: 144px;
    }

    .inherited :deep(.sd-color-picker-preview) {
      background: currentcolor !important;
    }

    .variant {
      width: 116px;
    }

    .weight input {
      width: 84px;
    }

    output {
      margin-inline-start: auto;
      padding: 3px 10px;
      font-variant-numeric: tabular-nums;
      background: var(--sl-color-bg-inline-code);
      border-radius: 16px;
    }

    .catalog {
      min-width: 0;
      overflow: hidden;
      border: 1px solid var(--sl-color-hairline);
      border-radius: 12px;
    }

    .summary {
      display: flex;
      align-items: center;
      min-height: 44px;
      padding: 8px 14px;
      color: var(--sl-color-gray-2);
      font-size: 13px;
      background: var(--sl-color-bg-inline-code);
    }

    code {
      overflow-wrap: anywhere;
      user-select: all;
    }

    .gallery-grid {
      height: min(490px, 60vh);
      overflow-y: auto;
    }

    .icon-row {
      display: grid;
      box-sizing: border-box;
      padding: 3px;
    }

    .gallery-grid button {
      display: grid;
      gap: 10px;
      justify-items: center;
      min-width: 0;
      padding: 16px 8px 12px;
      color: inherit;
      font: inherit;
      background: transparent;
      border: 1px solid transparent;
      border-radius: 10px;
      cursor: pointer;

      &:hover,
      &[aria-pressed='true'] {
        background: var(--sl-color-bg-inline-code);
      }

      &[aria-pressed='true'] {
        border-color: currentcolor;
      }
    }

    .preview {
      width: 30px;
      height: 30px;
    }

    .name {
      max-width: 100%;
      overflow: hidden;
      font-size: 12px;
      white-space: nowrap;
      text-overflow: ellipsis;
    }
  }
</style>
