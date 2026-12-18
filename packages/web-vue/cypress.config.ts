import vue from '@vitejs/plugin-vue';
import { defineConfig } from 'cypress';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { vueScriptLangTransform } from './vite-vue-script-transform.ts';

const require = createRequire(import.meta.url);
const toPosix = (value: string) => value.replaceAll('\\', '/');

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)));
const componentsRoot = path.resolve(root, 'components');
const docsRoot = path.resolve(root, '..', 'sd-vue-docs');

// Mirrors the test aliases in vite.config.ts `createTestSupportConfig`, so that
// component source (`@sdata/web-vue`) and the docs demos
// (`@sdata/web-vue/es/icon`) resolve to source under components/.
const resolveAlias = [
  {
    find: /^@style\/(.*)$/,
    replacement: `${toPosix(path.resolve(componentsRoot, 'style'))}/$1`,
  },
  {
    find: /^@components\/(.*)$/,
    replacement: `${toPosix(componentsRoot)}/$1`,
  },
  // Full Vue build (with the runtime template compiler) so specs that mount
  // inline `{ template: '...' }` components compile — matching vitest.
  {
    find: /^vue$/,
    replacement: toPosix(require.resolve('vue/dist/vue.esm-bundler.js')),
  },
  {
    find: /^@sdata\/web-vue$/,
    replacement: toPosix(path.resolve(componentsRoot, 'index.ts')),
  },
  {
    find: '@sdata/web-vue/icons',
    replacement: toPosix(path.resolve(componentsRoot, 'icon-component/icons')),
  },
  {
    find: /^@sdata\/web-vue\/es\/icon(\/index\.js)?$/,
    replacement: toPosix(path.resolve(componentsRoot, 'icon/index.ts')),
  },
  {
    find: /^@sdata\/web-vue\/es\/locale\/lang\/(.*)$/,
    replacement: `${toPosix(path.resolve(componentsRoot, 'locale/lang'))}/$1`,
  },
];

export default defineConfig({
  // Real browser (Chromium via Electron by default). No virtual/jsdom env.
  video: false,
  screenshotOnRunFailure: false,
  // shortcut: Cypress 16 can stall on Chrome's native network path, remove after https://github.com/cypress-io/cypress/issues/34969 is fixed.
  forceHttp1: true,
  // Cypress 16's browser memory management can stall when switching component specs.
  manageBrowserMemory: false,
  // Retry flaky specs in `run` (CI) mode only. The component-test support module
  // imports the entire SDVue library, so under a full-suite load the Vite dev
  // server occasionally times out transforming it ("Failed to fetch ... component.ts").
  // Every such spec passes when run alone, so a retry reliably clears it without
  // masking real failures. Interactive `open` mode stays retry-free.
  retries: {
    runMode: 2,
    openMode: 0,
  },
  component: {
    experimentalSingleTabRunMode: true,
    setupNodeEvents(on) {
      on('before:browser:launch', (browser, launchOptions) => {
        if (
          process.platform === 'linux' &&
          browser.family === 'chromium' &&
          browser.name !== 'electron' &&
          browser.isHeadless
        ) {
          // Linux headless Chromium reports hover:none by default. Blink's hover-capable value is 2.
          launchOptions.args.push(
            '--blink-settings=primaryHoverType=2,availableHoverTypes=2',
            '--enable-unsafe-swiftshader',
          );
        }
        return launchOptions;
      });
    },
    devServer: {
      framework: 'vue',
      bundler: 'vite',
      viteConfig: {
        resolve: { alias: resolveAlias },
        // Discover this lazy Markdown dependency before a spec can be reloaded mid-interaction.
        optimizeDeps: { include: ['markstream-vue > @antv/infographic'] },
        // Feature flags required by the full `vue.esm-bundler` build.
        define: {
          __VUE_OPTIONS_API__: 'true',
          __VUE_PROD_DEVTOOLS__: 'false',
        },
        oxc: { jsx: { runtime: 'automatic', importSource: 'vue' } },
        plugins: [vueScriptLangTransform(), vue()],
        server: {
          fs: { allow: [toPosix(root), toPosix(docsRoot)] },
        },
      },
    },
    specPattern: 'components/**/__test__/*.cy.ts',
    indexHtmlFile: 'cypress/support/component-index.html',
    supportFile: 'cypress/support/component.ts',
  },
});
