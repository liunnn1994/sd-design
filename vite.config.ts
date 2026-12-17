import { defineConfig } from 'vite-plus';

const runtimeInputs = [
  'package.json',
  'pnpm-*.yaml',
  '.mise.toml',
  '.browserslistrc',
  'packages/*/package.json',
  'packages/*/tsconfig*.json',
  'packages/web-core/{src,styles,scripts}/**',
  'packages/web-react/src/**',
  'packages/web-vue/{components,icon,scripts}/**',
  'packages/web-vue/vite*.ts',
  '!packages/web-vue/components/icon/**',
  '!packages/web-vue/icon/icons.json',
  '!**/__test__/**',
];

export default defineConfig({
  run: {
    tasks: {
      'prepare:playground': {
        command: 'pnpm --filter @sd-design/sd-vue-docs run docs:playground',
        cache: {
          input: [
            ...runtimeInputs,
            'packages/sd-vue-docs/scripts/**',
            'packages/auto-import-resolver/component-exports.ts',
          ],
          output: ['packages/sd-vue-docs/public/vendor/**', 'packages/web-vue/es/**/*.d.ts'],
        },
      },
      'prepare:pages': {
        command: 'node packages/sd-vue-docs/scripts/framework-docs.ts',
        cache: {
          input: [
            'pnpm-lock.yaml',
            '.oxfmtrc.jsonc',
            'packages/web-core/src/**',
            'packages/web-react/src/**',
            'packages/sd-vue-docs/scripts/{framework-docs,build-react-api-manifest,react-document-content}.ts',
            'packages/sd-vue-docs/src/utils/framework-navigation.ts',
            'packages/sd-vue-docs/src/content/shared/**',
            'packages/sd-vue-docs/src/components/{generated,react/generated}/**',
          ],
          output: [
            'packages/sd-vue-docs/src/content/docs/**',
            'packages/sd-vue-docs/src/generated/docs-manifest.json',
          ],
        },
      },
      'prepare:runtime': {
        command: 'pnpm --filter @sd-design/sd-vue-docs run docs:runtime',
        cache: {
          input: runtimeInputs,
          output: [
            'packages/web-core/dist/**',
            'packages/web-vue/es/**',
            '!packages/web-vue/es/**/*.d.ts',
            'packages/web-vue/components/icon/**',
            '!packages/web-vue/components/icon/__test__/**',
            'packages/web-vue/icon/icons.json',
            'packages/web-react/dist/**',
          ],
        },
      },
    },
  },
});
