import legacy from '@vitejs/plugin-legacy';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as rolldownBuild } from 'rolldown';
import { build as viteBuild } from 'vite';

import { componentExports } from '../../auto-import-resolver/component-exports.ts';
import { imports } from '../../web-vue/scripts/browser-source-imports.ts';
import { browserTargets } from './browser-targets.ts';
import { buildTypeReferenceManifest } from './build-type-reference-manifest.ts';

const docsNextRoot = path.resolve(import.meta.dirname, '..');
const workspaceRoot = path.resolve(docsNextRoot, '..', '..');
const webVueRoot = path.resolve(workspaceRoot, 'packages', 'web-vue');
const webVueComponentsRoot = path.resolve(webVueRoot, 'components');
const webVueStyleRoot = path.resolve(webVueComponentsRoot, 'style');
const publicVendorRoot = path.resolve(docsNextRoot, 'public', 'vendor', 'sd-web-vue');
const tempStyleBuildRoot = path.resolve(docsNextRoot, '.temp-vendor-style');
const webVuePackageName = '@sdata/web-vue';
const excludedSpecifiers = new Set(['vue', '@vue/shared']);

await resetVendorRoot();
await syncVendorAssets();

console.log('Synced docs vendor assets.');

async function resetVendorRoot() {
  await fs.rm(publicVendorRoot, { recursive: true, force: true });
  await fs.mkdir(publicVendorRoot, { recursive: true });
}

async function syncVendorAssets() {
  await fs.copyFile(
    fileURLToPath(import.meta.resolve('vue/dist/vue.runtime.esm-browser.js')),
    path.resolve(publicVendorRoot, 'vue.runtime.esm-browser.js'),
  );
  const webVueEsRoot = path.resolve(webVueRoot, 'es');
  const styleEntryPath = path.resolve(webVueComponentsRoot, 'index.scss');
  await fs.access(styleEntryPath);
  const vendorDependencyOutputs = await collectVendorDependencyOutputs(webVueEsRoot);
  const componentManifest = await collectBrowserComponentManifest(webVueEsRoot);
  const typeReferenceManifest = await buildTypeReferenceManifest({
    workspaceRoot,
    webVueRoot,
  });

  await fs.cp(webVueEsRoot, path.resolve(publicVendorRoot, 'es'), {
    recursive: true,
    force: true,
  });
  await fs.mkdir(path.resolve(publicVendorRoot, 'dist'), { recursive: true });
  await bundleVendorDependencies(vendorDependencyOutputs);
  await writeVendorImportMap(vendorDependencyOutputs);
  await writeComponentManifest(componentManifest);
  await writeTypeReferenceManifest(typeReferenceManifest);

  await bundleVendorStyles(styleEntryPath);
}

async function collectBrowserComponentManifest(webVueEsRoot: string) {
  const source = await fs.readFile(path.resolve(webVueEsRoot, 'index.js'), 'utf8');
  const entries = componentExports(source);
  const exports = Object.fromEntries(
    Array.from(entries, ([name, { modulePath, importedName, plugin }]) => {
      const relative = modulePath.slice(2);
      return [
        name,
        {
          importMode: importedName === 'default' ? 'default' : 'named',
          importedName: importedName === 'default' ? undefined : importedName,
          pluginSpecifier: plugin
            ? webVuePackageName + '/es/' + relative.split('/')[0] + '/index.js'
            : null,
          specifier: webVuePackageName + '/es/' + relative,
        },
      ];
    }),
  );
  return { exports };
}

async function bundleVendorStyles(styleEntryPath: string) {
  await fs.rm(tempStyleBuildRoot, { recursive: true, force: true });

  await viteBuild({
    configFile: false,
    publicDir: false,
    logLevel: 'silent',
    root: webVueRoot,
    plugins: [
      legacy({
        renderLegacyChunks: false,
        modernPolyfills: ['es.array.to-spliced', 'es.promise.with-resolvers', 'es.regexp.escape'],
      }),
    ],
    resolve: {
      alias: {
        '@style': webVueStyleRoot,
        '@components': webVueComponentsRoot,
      },
    },
    build: {
      target: browserTargets,
      cssTarget: browserTargets,
      emptyOutDir: true,
      outDir: tempStyleBuildRoot,
      rolldownOptions: {
        input: styleEntryPath,
        output: {
          assetFileNames: 'assets/[name][extname]',
          chunkFileNames: 'assets/[name].js',
          entryFileNames: 'assets/[name].js',
        },
      },
    },
  });

  // Astro and the sandbox do not pass an HTML entry through Vite.
  await fs.copyFile(
    path.resolve(tempStyleBuildRoot, 'assets/polyfills.js'),
    path.resolve(publicVendorRoot, 'dist/polyfills.js'),
  );
  const cssFiles = await Array.fromAsync(fs.glob('**/*.css', { cwd: tempStyleBuildRoot }));

  if (cssFiles.length !== 1) {
    throw new Error(`期望 Vite 产出 1 个 CSS 文件，实际得到 ${cssFiles.length} 个。`);
  }

  await fs.copyFile(
    path.resolve(tempStyleBuildRoot, cssFiles[0]),
    path.resolve(publicVendorRoot, 'dist', 'sd.css'),
  );
  await fs.rm(tempStyleBuildRoot, { recursive: true, force: true });
}

async function bundleVendorDependencies(vendorDependencyOutputs: Record<string, string>) {
  for (const [specifier, outputPath] of Object.entries(vendorDependencyOutputs)) {
    const outfile = path.resolve(publicVendorRoot, outputPath);

    await fs.mkdir(path.dirname(outfile), { recursive: true });
    await rolldownBuild({
      input: specifier,
      cwd: webVueRoot,
      external: Array.from(excludedSpecifiers),
      // Keep the worker beside the standalone vendor bundle after chunking.
      plugins: [
        {
          name: 'sd-upload-pdf-worker',
          async load(id) {
            if (path.basename(id) !== 'pdf-worker-url.js') return;
            const ref = this.emitFile({
              type: 'asset',
              name: 'pdf.worker.min.mjs',
              source: await fs.readFile(path.join(path.dirname(id), 'pdf.worker.min.mjs')),
            });
            return 'export default import.meta.ROLLUP_FILE_URL_' + ref + ';';
          },
        },
      ],
      platform: 'browser',
      logLevel: 'silent',
      transform: { target: browserTargets },
      write: true,
      output: {
        dir: path.dirname(outfile),
        entryFileNames: path.basename(outfile),
        chunkFileNames: 'chunks/[name]-[hash].js',
        assetFileNames: 'assets/[name]-[hash][extname]',
        format: 'esm',
      },
    });
  }
}

async function collectVendorDependencyOutputs(webVueEsRoot: string) {
  const specifiers = new Set<string>();
  // The icon gallery imports this data directly; components do not import it.
  specifiers.add('@sdata/web-core/icon/icons/catalog');

  for await (const file of fs.glob('**/*.js', { cwd: webVueEsRoot })) {
    const source = await fs.readFile(path.resolve(webVueEsRoot, file), 'utf8');
    for (const specifier of imports(file, source)) {
      if (
        !specifier.startsWith('.') &&
        !specifier.startsWith('/') &&
        !excludedSpecifiers.has(specifier)
      )
        specifiers.add(specifier);
    }
  }
  return Object.fromEntries(
    Array.from(specifiers)
      .sort((left, right) => left.localeCompare(right))
      .map((specifier) => [specifier, `deps/${specifier}.js`]),
  );
}

async function writeVendorImportMap(vendorDependencyOutputs: Record<string, string>) {
  const importMap = {
    imports: Object.fromEntries(
      Object.entries(vendorDependencyOutputs).map(([specifier, outputPath]) => [
        specifier,
        `/vendor/sd-web-vue/${outputPath.replaceAll('\\', '/')}`,
      ]),
    ),
  };

  await fs.writeFile(
    path.resolve(publicVendorRoot, 'deps', 'import-map.json'),
    JSON.stringify(importMap, null, 2),
  );
}

async function writeComponentManifest(
  componentManifest: Awaited<ReturnType<typeof collectBrowserComponentManifest>>,
) {
  await fs.writeFile(
    path.resolve(publicVendorRoot, 'deps', 'component-manifest.json'),
    JSON.stringify(componentManifest, null, 2),
  );
}

async function writeTypeReferenceManifest(
  typeReferenceManifest: Awaited<ReturnType<typeof buildTypeReferenceManifest>>,
) {
  await fs.writeFile(
    path.resolve(publicVendorRoot, 'deps', 'type-reference-manifest.json'),
    JSON.stringify(typeReferenceManifest, null, 2),
  );
}
