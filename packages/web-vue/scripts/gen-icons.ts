export interface IconCategory {
  title: string;
  type: string;
  list: { name: string; componentName: string; path: string }[];
}
interface IconData {
  name: string;
  componentName: string;
  svgHtml: string;
}

// oxlint-disable no-console
import { globSync } from 'glob';
import { mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { optimize } from 'svgo';

import { generateReactIcons } from './gen-react-icons.ts';
import { toKebabCase, toPascalCase } from './utils/convert-case.ts';
import paths from './utils/paths.ts';

const maps = {
  direction: '方向指示类图标',
  tips: '提示建议类图标',
  interactiveButton: '交互按钮类图标',
  edit: '编辑类图标',
  media: '影音类图标',
  logo: '商标类图标',
  general: '通用类图标',
};

const svgoConfig: import('svgo').Config = {
  plugins: [
    'preset-default',
    'removeStyleElement',
    'removeScripts',
    'removeDimensions',
    {
      name: 'removeAttrs',
      params: {
        attrs: ['class', 'style', 'stroke-width', 'stroke-linecap', 'stroke-linejoin'],
      },
    },
    {
      name: 'addAttributesToSVGElement',
      params: {
        attributes: [
          { ':class': 'cls' },
          { ':style': 'innerStyle' },
          { 'v-bind': 'svgAttrs' },
          { '@click': 'onClick' },
        ],
      },
    },
  ],
};

const getIconVue = ({ name, componentName, svgHtml }: IconData) => `<template>
  ${svgHtml}
</template>

<script setup lang="ts">
  import { getIconStyle } from '@sdata/web-core/icon/foundation';
  import { computed } from 'vue';

  import { getPrefixCls } from '../../_utils/global-config';

  defineOptions({ name: '${componentName}' });

  export interface Props {
    /**
     * @zh 图标大小
     * @en Icon size
     */
    size?: number | string;
    /**
     * @zh 描边宽度
     * @en Stroke width
     */
    strokeWidth?: number;
    /**
     * @zh 描边端点样式
     * @en Stroke linecap
     * @values 'butt', 'round', 'square'
     */
    strokeLinecap?: 'butt' | 'round' | 'square';
    /**
     * @zh 描边连接样式
     * @en Stroke linejoin
     * @values 'arcs', 'bevel', 'miter', 'miter-clip', 'round'
     */
    strokeLinejoin?: 'arcs' | 'bevel' | 'miter' | 'miter-clip' | 'round';
    /**
     * @zh 旋转角度
     * @en Rotate degree
     */
    rotate?: number;
    /**
     * @zh 是否开启旋转动画
     * @en Whether to enable spin animation
     */
    spin?: boolean;
  }

  const {
    size,
    strokeWidth = 4,
    strokeLinecap = 'butt',
    strokeLinejoin = 'miter',
    rotate,
    spin,
  } = defineProps<Props>();

  const emit = defineEmits<{
    /**
     * @zh 点击图标时触发
     * @en Triggered when icon is clicked
     * @param {MouseEvent} ev
     */
    click: [_ev: MouseEvent];
  }>();

  const prefixCls = getPrefixCls('icon');

  const cls = computed(() => [
    prefixCls,
    \`\${prefixCls}-${name.replace('icon-', '')}\`,
    { [\`\${prefixCls}-spin\`]: spin },
  ]);

  const svgAttrs = computed<Record<string, string | number>>(() => ({
    'stroke-width': strokeWidth,
    'stroke-linecap': strokeLinecap,
    'stroke-linejoin': strokeLinejoin,
  }));

  const innerStyle = computed(() => getIconStyle({ size, rotate }));

  const onClick = (ev: MouseEvent) => {
    emit('click', ev);
  };
</script>
`;

const getComponentIndex = ({
  name,
  componentName,
}: Pick<IconData, 'name' | 'componentName'>) => `import type { App } from 'vue';
import type { SDIconOptions } from '../../_utils/types';
import _${componentName} from './${name}.vue';

const ${componentName} = Object.assign(_${componentName}, {
  install: (app: App, options?: SDIconOptions) => {
    const iconPrefix = options?.iconPrefix ?? '';
    app.component(iconPrefix + _${componentName}.name, _${componentName});
  }
});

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

function getSvgData() {
  const data: IconCategory[] = [];

  for (const key of Object.keys(maps)) {
    const iconData: IconCategory = {
      title: maps[key as keyof typeof maps],
      type: key,
      list: [],
    };
    const files = globSync(`${toKebabCase(key)}/**/*.svg`, {
      cwd: paths.iconSvgs,
      absolute: true,
    });

    // Keep the published catalog order independent of glob's traversal order.
    for (const filePath of files.sort().reverse()) {
      // 'faceBook-circle-fill' 是 288 个 svg 名里唯一的非 camelCase：
      // 归一化为 facebook，保证目录名/导出名稳定
      const basename = path.basename(filePath, '.svg').replace(/faceBook/g, 'facebook');
      const name = `icon-${basename}`;
      iconData.list.push({
        name,
        componentName: toPascalCase(name),
        path: filePath,
      });
    }

    data.push(iconData);
  }

  return data;
}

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
      const svgFile = await readFile(item.path, 'utf8');
      const optimizedSvg = optimize(svgFile, {
        path: item.path,
        ...svgoConfig,
      });

      if (!('data' in optimizedSvg)) {
        continue;
      }

      const componentRoot = path.resolve(paths.iconComponents, item.name);
      await mkdir(componentRoot, { recursive: true });
      await writeFile(
        path.resolve(componentRoot, `${item.name}.vue`),
        getIconVue({
          name: item.name,
          componentName: item.componentName,
          svgHtml: optimizedSvg.data,
        }),
        'utf8',
      );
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
  const data = getSvgData();
  if (!process.argv.includes('--react-only')) {
    await ensureCleanIconDir();
    await buildIconComponent(data);
    await buildIndex(data);
  }
  await generateReactIcons(data, svgoConfig);
  console.log('Generated icon components.');
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  await generateIcons();
}
