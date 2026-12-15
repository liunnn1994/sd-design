import type { PluginOption, UserConfig } from 'vite-plus';

import vue from '@vitejs/plugin-vue';
import vueJsx from '@vitejs/plugin-vue-jsx';
import CleanCSS from 'clean-css';
import { globSync } from 'glob';
import { readFileSync } from 'node:fs';
import { access, cp, mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';
import { defineConfig } from 'vite-plus';

import cssjsPlugin from './scripts/plugins/vite-plugin-cssjs.ts';
import externalPlugin from './scripts/plugins/vite-plugin-external.ts';
import pdfjsWorkerAssetPlugin from './scripts/plugins/vite-plugin-pdfjs-worker-asset.ts';
import vueExportHelperPlugin from './scripts/plugins/vite-plugin-vue-export-helper.ts';
import { createSassStyleSupport } from './scripts/utils/sass-support.mts';

const packageRoot = path.dirname(fileURLToPath(import.meta.url));

const resolveFromRoot = (...segments: string[]) => path.resolve(packageRoot, ...segments);

const componentsRoot = resolveFromRoot('components');

const webVueStyleRoot = resolveFromRoot('components/style');

const { styleAliasEntries, compileStyleEntry } = createSassStyleSupport({
  packageRoot,
  componentsRoot,
  styleRoot: webVueStyleRoot,
});

// Explicit entries retain legacy re-exports and typed helper facades after extraction.
const coreCompatibilityFiles = globSync('components/**/*.ts', {
  cwd: packageRoot,
  posix: true,
}).filter((file) => {
  const source = readFileSync(resolveFromRoot(file), 'utf8');
  return (
    /^export (?:\{[^}]*\}|\*) from '@sdata\/web-core\//m.test(source) ||
    (/^import[\s\S]*?\bfrom ['"]@sdata\/web-core\//m.test(source) &&
      /^export (?:default )?(?:async )?(?:const|function)\b/m.test(source))
  );
});

const langFiles = globSync('components/locale/lang/*.ts', {
  cwd: packageRoot,
  posix: true,
});

function createTestSupportConfig(): UserConfig {
  return {
    resolve: {
      alias: [
        ...styleAliasEntries,
        {
          find: /^@sdata\/web-vue$/,
          replacement: resolveFromRoot('components/index.ts'),
        },
        {
          find: /^@sdata\/web-vue\/es\/icon(\/index\.js)?$/,
          replacement: resolveFromRoot('components/icon/index.ts'),
        },
        {
          find: /^@sdata\/web-vue\/es\/locale\/lang\/(.*)$/,
          replacement: `${resolveFromRoot('components/locale/lang')}/$1`,
        },
      ],
    },
    plugins: [vue(), vueJsx()],
  };
}

function createRunConfig() {
  return {
    tasks: {
      'clean:outputs': {
        command: 'pnpm exec rimraf es lib dist .temp-types',
        cache: false,
      },
      'gen:icons': {
        command: 'node ./scripts/gen-icons.ts',
        cache: false,
      },
      'gen:web-types': {
        command: 'node ./scripts/gen-web-types.ts',
      },
      'task:dev-component': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode dev-component --watch',
        cache: false,
      },
      'task:build-module': {
        command:
          'vp run clean:outputs && vp run task:build-module-main && vp run task:build-module-icon && vp run write:icon-compat',
      },
      'task:build-module-main': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-module',
        cache: false,
      },
      'task:build-module-icon': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-module-icon',
        cache: false,
      },
      'write:icon-compat': {
        command: 'node ./scripts/write-icon-compat-entry.ts',
        cache: false,
      },
      'task:build-umd-component': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-umd-component',
        cache: false,
      },
      'task:build-umd-component-min': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-umd-component-min',
        cache: false,
      },
      'task:build-umd-icon': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-umd-icon',
      },
      'task:build-umd-icon-min': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-umd-icon-min',
      },
      'task:build-component': {
        command:
          'vp run clean:outputs && vp run task:build-module && vp run task:build-umd-component && vp run task:build-umd-component-min && vp run task:build-umd-icon && vp run task:build-umd-icon-min',
      },
      'task:build-style': {
        command:
          'node ./node_modules/vite/bin/vite.js build --config vite.config.ts --mode build-style',
      },
      'task:build-dts': {
        command: 'node ./scripts/build-dts.ts',
      },
    },
  };
}

function createModuleBuildConfig(): UserConfig {
  return {
    mode: 'production',
    resolve: {
      alias: styleAliasEntries,
    },
    build: {
      target: 'es2015',
      outDir: 'es',
      emptyOutDir: false,
      minify: false,
      reportCompressedSize: false,
      rollupOptions: {
        input: [
          'components/index.ts',
          'components/markdown-render/upstream.ts',
          ...globSync('components/markdown-render/compat/**/*.{ts,js}', {
            posix: true,
            ignore: 'components/markdown-render/compat/workers/*.worker.ts',
          }),
          ...langFiles,
          ...coreCompatibilityFiles,
        ],
        output: {
          format: 'es',
          dir: 'es',
          // Rolldown now keeps the .vue extension, but published deep imports omit it.
          entryFileNames: ({ name, facadeModuleId }) =>
            facadeModuleId?.endsWith('.vue') ? name.replace(/\.vue$/, '.js') : '[name].js',
          preserveModules: true,
          preserveModulesRoot: 'components',
        },
      },
      lib: {
        entry: 'components/index.ts',
        formats: ['es'],
      },
    },
    plugins: [
      externalPlugin(),
      vue(),
      vueJsx(),
      vueExportHelperPlugin(),
      pdfjsWorkerAssetPlugin(),
      {
        name: 'sd:markstream-worker-assets',
        async writeBundle() {
          // Build from the executable entries so Markstream's sideEffects list cannot drop them.
          await build({
            root: packageRoot,
            configFile: false,
            build: {
              target: 'es2015',
              outDir: resolveFromRoot('es/markdown-render/compat/workers'),
              emptyOutDir: false,
              minify: false,
              reportCompressedSize: false,
              rollupOptions: {
                input: Object.fromEntries(
                  ['katexRenderer.worker', 'mermaidParser.worker'].map((name) => [
                    name,
                    fileURLToPath(import.meta.resolve(`markstream-vue/workers/${name}`)),
                  ]),
                ),
                external: /^(?:katex|mermaid)(?:\/|$)/,
                output: { entryFileNames: '[name].js' },
              },
            },
          });
        },
      },
    ],
  };
}

function createIconModuleBuildConfig(): UserConfig {
  return {
    mode: 'production',
    resolve: {
      alias: styleAliasEntries,
    },
    build: {
      target: 'es2015',
      outDir: 'es',
      emptyOutDir: false,
      minify: false,
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          format: 'es',
          entryFileNames: 'icon.js',
          codeSplitting: false,
        },
      },
      lib: {
        entry: 'components/icon/index.ts',
        formats: ['es'],
      },
    },
    plugins: [externalPlugin(), vue(), vueJsx(), vueExportHelperPlugin()],
  };
}

function createUmdBuildConfig(type: 'component' | 'icon', minify: boolean): UserConfig {
  const entry = type === 'component' ? 'components/sd-vue.ts' : 'components/icon/sd-vue-icon.ts';
  const entryFileName = type === 'component' ? 'sd-vue' : 'sd-vue-icon';
  const name = type === 'component' ? 'SDVue' : 'SDVueIcon';

  return {
    mode: 'production',
    resolve: {
      alias: styleAliasEntries,
    },
    build: {
      target: 'es2015',
      outDir: 'dist',
      emptyOutDir: false,
      sourcemap: !minify,
      minify,
      reportCompressedSize: false,
      rollupOptions: {
        external: ['vue'],
        output: {
          format: 'umd',
          name,
          entryFileNames: `${entryFileName}${minify ? '.min' : ''}.js`,
          globals: {
            vue: 'Vue',
          },
        },
      },
      lib: {
        entry,
        formats: ['umd'],
        name,
      },
    },
    plugins: [vue(), vueJsx()],
  };
}

async function copyInto(targetPath: string, sourcePath: string) {
  await mkdir(path.dirname(targetPath), { recursive: true });
  await cp(sourcePath, targetPath, { recursive: true, force: true });
}

async function canAccessFile(filePath: string) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function emitStyleArtifacts(log?: (message: string) => void) {
  const overlayScrollbarsCss = await readFile(
    fileURLToPath(import.meta.resolve('overlayscrollbars/overlayscrollbars.css')),
    'utf8',
  );
  const withOverlayScrollbarsCss = (css: string) => `${overlayScrollbarsCss}\n${css}`;
  const files = [
    ...globSync('**/*.{scss,js}', {
      cwd: componentsRoot,
      posix: true,
    }),
    // 只有 markdown-render 需要把已生成的 .css 当作样式源随包发布。
    ...globSync('markdown-render/style/*.css', {
      cwd: componentsRoot,
      posix: true,
    }),
  ];
  const styleEntries = globSync('**/style/index.ts', {
    cwd: componentsRoot,
    posix: true,
  }).map((filename) => filename.replace(/\.ts$/, '.scss'));
  // 基础样式和共享 picker 样式没有配套的 style/index.ts，但会被样式入口直接引用。
  const styleEntrySet = new Set([
    ...styleEntries,
    'style/index.scss',
    '_components/picker/style/index.scss',
  ]);
  let compiledStyleEntryCount = 0;

  log?.(
    `Generating style artifacts for ${styleEntries.length} component style entries and root bundle...`,
  );

  for (const filename of files) {
    const absolute = resolveFromRoot('components', filename);
    await copyInto(resolveFromRoot('es', filename), absolute);

    if (styleEntrySet.has(filename)) {
      compiledStyleEntryCount += 1;
      log?.(`Compiling style entry ${compiledStyleEntryCount}/${styleEntries.length}: ${filename}`);
      const compiledCss = await compileStyleEntry(absolute, filename);
      const css =
        filename === 'scrollbar/style/index.scss'
          ? withOverlayScrollbarsCss(compiledCss)
          : compiledCss;
      const cssFilename = filename.replace(/\.scss$/, '.css');
      await writeFile(resolveFromRoot('es', cssFilename), css, 'utf8');
    }
  }

  const indexScssPath = resolveFromRoot('components', 'index.scss');
  const hasScssIndex = await canAccessFile(indexScssPath);

  if (hasScssIndex) {
    await copyInto(resolveFromRoot('es', 'index.scss'), indexScssPath);
  }

  log?.('Compiling root style bundle: components/index.scss');
  const css = withOverlayScrollbarsCss(await compileStyleEntry(indexScssPath, 'index.scss'));
  await writeFile(resolveFromRoot('es', 'index.css'), css, 'utf8');

  await mkdir(resolveFromRoot('dist'), { recursive: true });

  await writeFile(resolveFromRoot('dist', 'sd.scss'), "@import '../es/index.scss';\n\n", 'utf8');
  await writeFile(resolveFromRoot('dist', 'sd.css'), css, 'utf8');

  const compress = new CleanCSS().minify(css);
  await writeFile(resolveFromRoot('dist', 'sd.min.css'), compress.styles, 'utf8');
  log?.('Style artifact generation completed.');
}

function createStyleArtifactsPlugin(): PluginOption {
  return {
    name: 'sd-style-artifacts',
    async buildStart() {
      await emitStyleArtifacts((message) => this.info(message));
    },
  };
}

function createStyleBuildConfig(): UserConfig {
  const indexFiles = globSync('components/**/style/index.ts', {
    cwd: packageRoot,
    posix: true,
  });
  const rollupInput = Object.fromEntries(
    indexFiles.map((current) => [current.slice(11, -3), resolveFromRoot(current)]),
  );

  return {
    mode: 'production',
    resolve: {
      alias: styleAliasEntries,
    },
    build: {
      target: 'es2015',
      outDir: 'es',
      emptyOutDir: false,
      minify: false,
      reportCompressedSize: false,
      rollupOptions: {
        external: /scss$/,
        input: rollupInput,
        output: {
          format: 'es',
          dir: 'es',
          entryFileNames: '[name].js',
        },
      },
      lib: {
        entry: 'components/index.ts',
        formats: ['es'],
      },
    },
    plugins: [createStyleArtifactsPlugin(), cssjsPlugin()],
  };
}

function createDevBuildConfig(): UserConfig {
  return {
    mode: 'development',
    resolve: {
      alias: styleAliasEntries,
    },
    build: {
      target: 'es2015',
      outDir: 'es',
      emptyOutDir: true,
      minify: false,
      reportCompressedSize: false,
      rollupOptions: {
        output: {
          entryFileNames: '[name].js',
          preserveModules: true,
          preserveModulesRoot: 'components',
        },
      },
      lib: {
        entry: 'components/index.ts',
        formats: ['es'],
      },
      watch: {},
    },
    plugins: [externalPlugin(), vue(), vueJsx()],
  };
}

export default defineConfig(({ mode }) => {
  const run = createRunConfig();

  if (mode === 'dev-component') {
    return { ...createDevBuildConfig(), run };
  }

  if (mode === 'build-module') {
    return { ...createModuleBuildConfig(), run };
  }

  if (mode === 'build-module-icon') {
    return { ...createIconModuleBuildConfig(), run };
  }

  if (mode === 'build-umd-component') {
    return { ...createUmdBuildConfig('component', false), run };
  }

  if (mode === 'build-umd-component-min') {
    return { ...createUmdBuildConfig('component', true), run };
  }

  if (mode === 'build-umd-icon') {
    return { ...createUmdBuildConfig('icon', false), run };
  }

  if (mode === 'build-umd-icon-min') {
    return { ...createUmdBuildConfig('icon', true), run };
  }

  if (mode === 'build-style') {
    return { ...createStyleBuildConfig(), run };
  }

  return { ...createTestSupportConfig(), run };
});
