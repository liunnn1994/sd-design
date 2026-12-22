export interface IconCategory {
  title: string;
  type: string;
  list: { name: string; componentName: string; kubai: string }[];
}
// oxlint-disable no-console
import { mkdir, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { generateReactIcons } from './gen-react-icons.ts';
import { toPascalCase } from './utils/convert-case.ts';
import paths from './utils/paths.ts';

const maps = {
  direction: '方向指示类图标',
  tips: '提示建议类图标',
  interactiveButton: '交互按钮类图标',
  edit: '编辑类图标',
  media: '影音类图标',
  general: '通用类图标',
};

const icons = {
  direction: {
    'up': 'chevron-up',
    'to-top': 'arrow-up-to-line',
    'rotate-right': 'rotate-cw',
    'rotate-left': 'rotate-ccw',
    'right': 'chevron-right',
    'menu-unfold': 'panel-left-open',
    'menu-fold': 'panel-left-close',
    'left': 'chevron-left',
    'down': 'chevron-down',
    'double-up': 'chevrons-up',
    'double-right': 'chevrons-right',
    'double-left': 'chevrons-left',
    'double-down': 'chevrons-down',
    'caret-up': 'chevron-up',
    'caret-right': 'chevron-right',
    'caret-left': 'chevron-left',
    'caret-down': 'chevron-down',
    'arrow-up': 'arrow-up',
    'arrow-rise': 'trending-up',
    'arrow-right': 'arrow-right',
    'arrow-left': 'arrow-left',
    'arrow-down': 'arrow-down',
  },
  tips: {
    'stop': 'stop',
    'question': 'question-mark',
    'question-circle': 'circle-help',
    'plus': 'plus',
    'plus-circle': 'circle-plus',
    'minus': 'minus',
    'minus-circle': 'circle-minus',
    'info': 'info',
    'info-circle': 'info',
    'exclamation': 'exclamation-mark',
    'exclamation-circle': 'circle-alert',
    'close': 'x',
    'close-circle': 'circle-x',
    'clock-circle': 'clock',
    'check': 'check',
    'check-circle': 'circle-check',
    'info-circle-fill': 'info',
    'exclamation-circle-fill': 'circle-alert',
    'close-circle-fill': 'circle-x',
    'check-circle-fill': 'circle-check',
  },
  interactiveButton: {
    'voice': 'mic',
    'upload': 'upload',
    'thumb-up': 'thumbs-up',
    'sync': 'sync',
    'star': 'star',
    'share-internal': 'share',
    'settings': 'settings',
    'send': 'send',
    'search': 'search',
    'refresh': 'rotate-cw',
    'more': 'more-horizontal',
    'message': 'message-square',
    'list': 'list',
    'home': 'home',
    'heart': 'heart',
    'eye': 'eye',
    'eye-invisible': 'eye-off',
    'download': 'download',
    'at': 'at-sign',
    'thumb-up-fill': 'thumbs-up',
    'star-fill': 'star',
    'heart-fill': 'heart',
  },
  edit: {
    'zoom-out': 'zoom-out',
    'zoom-in': 'zoom-in',
    'original-size': 'scan',
    'oblique-line': 'minus',
    'link': 'link',
    'filter': 'filter',
    'edit': 'square-pen',
    'delete': 'trash',
    'copy': 'copy',
    'bg-colors': 'paint-bucket',
    'align-left': 'align-left',
  },
  media: {
    mute: 'mic-off',
    fullscreen: 'fullscreen',
  },
  general: {
    'video-camera': 'video',
    'user': 'user',
    'trophy': 'trophy',
    'sun': 'sun',
    'safe': 'shield-check',
    'pen': 'pen',
    'notification': 'bell',
    'menu': 'menu',
    'location': 'map-pin',
    'loading': 'loader-circle',
    'image': 'image',
    'image-close': 'image-off',
    'folder': 'folder',
    'fire': 'flame',
    'file': 'file',
    'empty': 'inbox',
    'email': 'mail',
    'drive-file': 'file-text',
    'drag-dot': 'grip-horizontal',
    'drag-dot-vertical': 'grip-vertical',
    'dashboard': 'gauge',
    'cloud': 'cloud',
    'camera': 'camera',
    'calendar': 'calendar',
    'bulb': 'lightbulb',
    'bug': 'bug',
    'apps': 'grid',
    'sun-fill': 'sun',
    'face-smile-fill': 'smile',
    'face-meh-fill': 'meh',
    'face-frown-fill': 'frown',
  },
};

type IconData = IconCategory['list'][number];

const getIconVue = ({ name, componentName, kubai }: IconData) => `<template>
  <Icon
    :component="Glyph"
    trigger="none"
    type="${name.slice(5)}"
    variant="${name.endsWith('-fill') ? 'fill' : 'outline'}"
    :size="props.size"
    :spin="props.spin"
    :rotate="props.rotate"
    :stroke-width="props.strokeWidth"
    :stroke-linecap="props.strokeLinecap"
    :stroke-linejoin="props.strokeLinejoin"
    @click="emit('click', $event)"
  />
</template>

<script setup lang="ts">
  import type { IconStrokeProps } from '@sdata/web-core/icon/types';
  import Glyph from 'kubai-icons-vue/line/icons/${kubai}';
  import Icon from '../../icon-component/icon.vue';

  defineOptions({ name: '${componentName}' });
  const props = defineProps<IconStrokeProps>();
  const emit = defineEmits<{ click: [event: MouseEvent] }>();
</script>
`;

const getComponentIndex = ({
  name,
  componentName,
}: Pick<IconData, 'name' | 'componentName'>) => `import type { App } from 'vue';
import type { SDIconOptions } from '../../_utils/types';
import { generatedIcons } from '@sdata/web-core/icon/foundation';
import _${componentName} from './${name}.vue';

const ${componentName} = Object.assign(_${componentName}, {
  install: (app: App, options?: SDIconOptions) => {
    const iconPrefix = options?.iconPrefix ?? '';
    app.component(iconPrefix + _${componentName}.name, _${componentName});
  }
});

generatedIcons.add(${componentName});
export default ${componentName};
`;

const getSDVueIcon = ({
  imports,
  components,
}: {
  imports: string[];
  components: string[];
}) => `import type { App, Plugin } from 'vue';
import type { SDIconOptions } from '../_utils/types';
${imports.join('\n')}

const icons: Record<string, Plugin> = {
  ${components.join(',\n  ')}
};

const install = (app: App, options?: SDIconOptions) => {
  for (const key of Object.keys(icons)) {
    app.use(icons[key], options);
  }
};

const SDVueIcon = {
  ...icons,
  install
};

export default SDVueIcon;
`;

const getIndex = ({ exports }: { exports: string[] }) => `export { default } from './sd-vue-icon';
${exports.join('\n')}
export type {} from './icon-components';
`;

const getType = ({ exports }: { exports: string[] }) => `
declare module 'vue' {
  export interface GlobalComponents {
${exports.map((item: string) => `${' '.repeat(4)}${item}`).join('\n')}
  }
}

export {};
`;

async function ensureCleanIconDir() {
  if (
    path.resolve(paths.iconComponents) !== path.resolve(import.meta.dirname, '../components/icon')
  ) {
    throw new Error('Run icon generation from the web-vue package directory.');
  }
  // __test__ 目录受版本控制（含组件测试）；生成时逐项删除目录内容而保留 __test__
  const entries = await readdir(paths.iconComponents).catch(() => []);
  for (const entry of entries) {
    if (entry === '__test__') continue;
    await rm(path.join(paths.iconComponents, entry), { recursive: true, force: true });
  }
}

async function buildIconComponent(data: IconCategory[]) {
  for (const iconData of data) {
    for (const item of iconData.list) {
      const componentRoot = path.resolve(paths.iconComponents, item.name);
      await mkdir(componentRoot, { recursive: true });
      await writeFile(path.resolve(componentRoot, `${item.name}.vue`), getIconVue(item), 'utf8');
      await writeFile(
        path.resolve(componentRoot, 'index.ts'),
        getComponentIndex({
          name: item.name,
          componentName: item.componentName,
        }),
        'utf8',
      );
    }
  }
}

async function buildIndex(data: IconCategory[]) {
  const imports = [];
  const exports = [];
  const components = [];

  for (const iconData of data) {
    for (const item of iconData.list) {
      components.push(item.componentName);
      imports.push(`import ${item.componentName} from './${item.name}';`);
      exports.push(`export { default as ${item.componentName} } from './${item.name}';`);
    }
  }

  await writeFile(
    path.resolve(paths.iconComponents, 'sd-vue-icon.ts'),
    getSDVueIcon({ imports, components }),
    'utf8',
  );
  await writeFile(path.resolve(paths.iconComponents, 'index.ts'), getIndex({ exports }), 'utf8');
  await mkdir(paths.icon, { recursive: true });
  await writeFile(path.resolve(paths.icon, 'icons.json'), JSON.stringify(data, null, 2), 'utf8');
  await writeFile(
    path.resolve(paths.iconComponents, 'icon-components.ts'),
    getType({
      exports: components.map(
        (componentName) => `${componentName}: typeof import('./index')['${componentName}'];`,
      ),
    }),
    'utf8',
  );
}

export default async function generateIcons() {
  const data = Object.entries(icons).map(([type, entries]) => ({
    type,
    title: maps[type as keyof typeof maps],
    list: Object.entries(entries).map(([name, kubai]) => ({
      name: `icon-${name}`,
      componentName: `Icon${toPascalCase(name)}`,
      kubai,
    })),
  }));
  if (!process.argv.includes('--react-only')) {
    await ensureCleanIconDir();
    await buildIconComponent(data);
    await buildIndex(data);
  }
  await generateReactIcons(data);
  console.log('Generated icon components.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await generateIcons();
}
