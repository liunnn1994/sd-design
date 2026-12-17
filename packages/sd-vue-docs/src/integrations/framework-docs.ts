import type { AstroIntegration } from 'astro';
import type { Connect } from 'vite';

import { exec, execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { promisify } from 'node:util';
import sirv from 'sirv';
import { send } from 'vite';

import { buildTypeReferenceManifest } from '../../scripts/build-type-reference-manifest.ts';
import { generateFrameworkDocs } from '../../scripts/framework-docs.ts';
import { bundleDeclaration, playgroundTypes } from '../../scripts/sync-playground-types.ts';

const root = resolve(import.meta.dirname, '../..');
const cwd = resolve(root, '../..');
const playgroundEntries = [
  'public/vendor/livecodes/index.html',
  'public/vendor/livecodes/livecodes/sd-vue-language.js',
  'public/vendor/livecodes/livecodes/sd-vue-html-data.json',
  'public/vendor/sd-web-vue/deps/component-manifest.json',
  'public/vendor/sd-web-vue/deps/import-map.json',
  'public/vendor/sd-web-vue/dist/sd.css',
  'public/vendor/sd-web-vue/vue.runtime.esm-browser.js',
  'public/vendor/sd-web-react/import-map.json',
  'public/vendor/sd-web-vue/deps/type-reference-manifest.json',
  'public/vendor/sd-web-react/type-reference-manifest.json',
];

export function frameworkDocs(): AstroIntegration {
  return {
    name: 'sd-design:shared-framework-docs',
    hooks: {
      'astro:config:setup': ({ command, logger }) => {
        if (command === 'preview') return;
        if (command !== 'dev') generateFrameworkDocs();
        if (command === 'dev') {
          execSync('vp run prepare:runtime', { cwd, stdio: 'inherit' });
          execSync('vp run prepare:pages', { cwd, stdio: 'inherit' });
        } else if (
          command === 'build' &&
          [
            ...playgroundEntries,
            'public/vendor/sd-web-vue/types-map.json',
            'public/vendor/sd-web-react/types-map.json',
          ].some((file) => !existsSync(resolve(root, file)))
        ) {
          logger.info('Preparing local Vue and React playground assets…');
          execSync('pnpm run docs:vendor', { cwd: root, stdio: 'inherit' });
        }
      },
      'astro:server:setup': ({ server }) => {
        // Astro prepends Sec-Fetch checks after configureServer. Only public sandbox assets may cross origins.
        server.httpServer?.once('listening', () => {
          server.middlewares.stack.unshift({ route: '/vendor', handle: playgroundMiddleware() });
        });
        const source = resolve(import.meta.dirname, '../content/shared');
        server.watcher.add(source);
        let queued = false;
        const regenerate = (file: string) => {
          if (!file.replaceAll('\\', '/').startsWith(source.replaceAll('\\', '/'))) return;
          if (queued) return;
          queued = true;
          queueMicrotask(() => {
            queued = false;
            try {
              generateFrameworkDocs();
            } catch (error) {
              server.config.logger.error(String(error));
            }
          });
        };
        server.watcher.on('add', regenerate).on('change', regenerate).on('unlink', regenerate);
        server.httpServer?.once('close', () => {
          server.watcher.off('add', regenerate).off('change', regenerate).off('unlink', regenerate);
        });
      },
    },
  };
}

async function preparePlayground() {
  await promisify(exec)('vp run prepare:playground', { cwd });
  const [vue, react] = await Promise.all([playgroundTypes('vue'), playgroundTypes('react')]);
  return { vue, react };
}

function playgroundMiddleware(): Connect.NextHandleFunction {
  const references = new Map<string, Promise<string>>();
  let playground: ReturnType<typeof preparePlayground> | undefined;
  const declarations = new Map<string, Promise<string>>();
  const assets = sirv(resolve(root, 'public/vendor'), {
    dev: true,
    setHeaders: (response) => response.setHeader('Access-Control-Allow-Origin', '*'),
  });
  return async (request, response, next) => {
    if (!['GET', 'HEAD'].includes(request.method ?? '')) return next();
    const pathname = new URL(request.url!, 'http://localhost').pathname;
    if (
      pathname === '/sd-web-vue/deps/type-reference-manifest.json' ||
      pathname === '/sd-web-react/type-reference-manifest.json'
    ) {
      try {
        if (!references.has(pathname)) {
          const framework = pathname.startsWith('/sd-web-vue/') ? 'vue' : 'react';
          references.set(
            pathname,
            buildTypeReferenceManifest({
              workspaceRoot: cwd,
              packageName: '@sdata/web-' + framework,
              entryPath: resolve(
                cwd,
                framework === 'vue'
                  ? 'packages/web-vue/components/index.ts'
                  : 'packages/web-react/src/index.ts',
              ),
            }).then((manifest) => JSON.stringify(manifest)),
          );
        }
        return send(request, response, await references.get(pathname)!, 'json', {});
      } catch (error) {
        references.delete(pathname);
        return next(error);
      }
    }
    if (!/^\/(?:livecodes|sd-web-vue|sd-web-react)\//.test(pathname)) return next();
    try {
      playground ??= preparePlayground();
      const types = await playground;
      const match = /^\/sd-web-(vue|react)\/(types-map\.json|types\/.+\.d\.ts)$/.exec(pathname);
      if (match) {
        const { entry, imports } = match[1] === 'vue' ? types.vue : types.react;
        const name = match[2]!;
        if (name === 'types-map.json')
          return send(request, response, JSON.stringify({ imports }), 'json', {});
        const source = entry[name];
        if (!source) {
          response.statusCode = 404;
          return response.end();
        }
        if (!declarations.has(source)) declarations.set(source, bundleDeclaration(source));
        return send(request, response, await declarations.get(source)!, 'text/plain', {
          headers: { 'Access-Control-Allow-Origin': '*' },
        });
      }
    } catch (error) {
      declarations.clear();
      playground = undefined;
      next(error);
      return;
    }
    assets(request, response);
  };
}
