import assert from 'node:assert/strict';
import { existsSync, globSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, isAbsolute, resolve } from 'node:path';
import { build } from 'tsdown';

const root = resolve(import.meta.dirname, '..');
export async function playgroundTypes(framework: string) {
  const packageRoot = resolve(root, `../web-${framework}`);
  const vendor = resolve(root, `public/vendor/sd-web-${framework}`);
  const entry: Record<string, string> = {};
  const imports: Record<string, string> = {};
  function add(specifier: string, file: string) {
    if (!existsSync(file) && existsSync(file.replace(/\.d\.ts$/, '.vue.d.ts')))
      file = file.replace(/\.d\.ts$/, '.vue.d.ts');
    assert.ok(existsSync(file), `Missing playground declarations: ${file}`);
    const name = specifier.startsWith('@sdata/web-core/')
      ? `core/${specifier.slice('@sdata/web-core/'.length)}`
      : specifier === `@sdata/web-${framework}`
        ? 'index'
        : specifier.slice(`@sdata/web-${framework}/`.length).replace(/\.js$/, '');
    entry[`types/${name}.d.ts`] = file;
    imports[specifier] = `types/${name}.d.ts`;
  }
  if (framework === 'vue') {
    const manifest = JSON.parse(
      await readFile(resolve(vendor, 'deps/component-manifest.json'), 'utf8'),
    ) as { exports: Record<string, { specifier: string }> };
    add('@sdata/web-vue', resolve(packageRoot, 'es/index.d.ts'));
    for (const { specifier } of Object.values(manifest.exports)) {
      add(
        specifier,
        resolve(packageRoot, specifier.slice('@sdata/web-vue/'.length).replace(/\.js$/, '.d.ts')),
      );
    }
    for (const file of globSync('es/icon-component/icons/**/*.d.ts', { cwd: packageRoot })) {
      const name = file.replaceAll('\\', '/').slice('es/icon-component/icons/'.length, -5);
      add(`@sdata/web-vue/icons${name === 'index' ? '' : '/' + name}`, resolve(packageRoot, file));
    }
    for (const path of ['es/icon.js', 'es/icon/index.js'])
      add(`@sdata/web-vue/${path}`, resolve(packageRoot, 'es/icon/index.d.ts'));
  } else {
    const pkg = JSON.parse(await readFile(resolve(packageRoot, 'package.json'), 'utf8')) as {
      exports: Record<string, { types?: string }>;
    };
    for (const [path, target] of Object.entries(pkg.exports)) {
      if (!target.types) continue;
      if (path.includes('*')) {
        for (const file of globSync(target.types, { cwd: packageRoot })) {
          const [before, after] = target.types.split('*') as [string, string];
          const relative = `./${file.replaceAll('\\', '/')}`;
          const wildcard = relative.slice(before.length, relative.length - after.length);
          add(
            `@sdata/web-react/${path.slice(2).replace('*', wildcard)}`,
            resolve(packageRoot, file),
          );
        }
      } else
        add(
          path === '.' ? '@sdata/web-react' : `@sdata/web-react/${path.slice(2)}`,
          resolve(packageRoot, target.types),
        );
    }
  }
  return { vendor, entry, imports };
}

export async function bundleDeclaration(file: string) {
  const { bundles } = await build({
    config: false,
    entry: { index: file },
    write: false,
    format: 'esm',
    outputOptions: { codeSplitting: false },
    dts: { dtsOnly: true, generator: 'oxc', tsconfig: false },
    deps: {
      neverBundle: (id) =>
        !id.startsWith('.') &&
        !isAbsolute(id) &&
        !id.startsWith('@sdata/web-core') &&
        !id.startsWith('kubai-icons'),
      dts: { alwaysBundle: [/^@sdata\/web-core/, /^kubai-icons/] },
    },
    clean: false,
    logLevel: 'warn',
  });
  const [chunk] = bundles[0]!.chunks;
  assert.ok(chunk?.type === 'chunk' && bundles[0]!.chunks.length === 1, file);
  // Global Vue registrations belong to the docs app; standalone examples import their components.
  return chunk.code.replace(/^\/\/\/ <reference path="\.\/components\.d\.ts" \/>\r?\n/gm, '');
}

if (import.meta.main) {
  for (const framework of ['vue', 'react']) {
    const { vendor, entry, imports } = await playgroundTypes(framework);
    await rm(resolve(vendor, 'types'), { recursive: true, force: true });
    const entries = Object.entries(entry);
    for (let start = 0; start < entries.length; start += 4)
      await Promise.all(
        entries.slice(start, start + 4).map(async ([name, file]) => {
          const path = resolve(vendor, name);
          await mkdir(dirname(path), { recursive: true });
          await writeFile(path, await bundleDeclaration(file));
        }),
      );
    await writeFile(resolve(vendor, 'types-map.json'), JSON.stringify({ imports }));
    console.log(`${framework}: ${entries.length} local playground type entries`);
  }
}
