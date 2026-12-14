import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { test } from 'node:test';

const packageRoot = path.resolve(import.meta.dirname, '..');

test('built declarations pass strict consumer checking and preserve generic clamp slots', async () => {
  const directory = await mkdtemp(path.join(packageRoot, 'node_modules', '.package-types-'));
  const source = `
<script setup lang="ts">
import { ref } from 'vue';
import { BasicCrudTable, AutoComplete, Dropdown, Input, InputPassword, Menu, WrapClamp, LiquidGlassLogo, MarkdownRender, Tour } from '../../es/index.js';
import type { LiquidGlassLogoInstance, LiquidGlassLogoProps, LiquidGlassLogoTuning } from '../../es/index.js';
import type { VirtualListRef } from '../../es/_components/virtual-list/interface.js';
import '../../es/button/style/index.js';
declare const virtualList: VirtualListRef;
virtualList.restoreCache(virtualList.cacheSnapshot());
declare const glass: LiquidGlassLogoInstance;
const glassProps: LiquidGlassLogoProps = { ending: 'wordmark', theme: 'auto', logo: '/brand.svg', paused: true, autoWidth: true };
declare const tuning: LiquidGlassLogoTuning;
const password = ref('');
const openKeys = ref<string[]>([]);
const handleMenuItem = (key: string) => key.toUpperCase();
glass.seek(1.8);
glass.replay();
glass.pause();
glass.play();
</script>
<template>
  <InputPassword v-model="password" placeholder="密码" :input-attrs="{ autocomplete: 'current-password' }" />
  <Input.Password v-model="password" />
  <BasicCrudTable :columns="[{ accessorKey: 'name' }]">
    <template #table__name="{ record }">{{ record.name }}</template>
    <template #table__expandedRow="{ row }">{{ row.name }}</template>
    <template #table__expandIcon="{ row, expanded }">{{ expanded ? row.name : '+' }}</template>
  </BasicCrudTable>
  <AutoComplete placeholder="名称" />
  <Dropdown trigger="contextMenu" align-point />
  <Menu v-model:open-keys="openKeys" :selected-keys="openKeys" accordion :collapsed-width="48" :show-collapse-button="false" @menu-item-click="handleMenuItem" />
  <MarkdownRender :final="undefined" />
  <Tour :animate="undefined" />
  <LiquidGlassLogo v-bind="glassProps" :depth="tuning.depth"><template #fallback>苏打</template></LiquidGlassLogo>
  <SdLiquidGlassLogo ending="logo" :height="320" />
  <WrapClamp :items="[{ id: 1, label: 'One' }]" item-key="id">
    <template #item="{ item }">{{ item.label.toUpperCase() }}</template>
  </WrapClamp>
  <SdWrapClamp :items="[{ id: 1, label: 'One' }]" item-key="id">
    <template #item="{ item }">{{ item.label.toUpperCase() }}</template>
  </SdWrapClamp>
</template>`;
  const compile = (exactOptionalProperties = false) =>
    spawnSync(
      process.execPath,
      [
        path.join(packageRoot, 'node_modules/vue-tsc/bin/vue-tsc.js'),
        '-p',
        directory,
        ...(exactOptionalProperties ? ['--exactOptionalPropertyTypes'] : []),
      ],
      { cwd: packageRoot, encoding: 'utf8' },
    );
  try {
    await writeFile(
      path.join(directory, 'tsconfig.json'),
      JSON.stringify({
        compilerOptions: {
          target: 'ESNext',
          module: 'ESNext',
          moduleResolution: 'Bundler',
          strict: true,
          skipLibCheck: false,
          noEmit: true,
          lib: ['ESNext', 'DOM', 'DOM.Iterable'],
          types: ['vite/client'],
        },
        vueCompilerOptions: { strictTemplates: true },
        include: ['consumer.vue'],
      }),
    );
    await writeFile(path.join(directory, 'consumer.vue'), source);
    for (const exactOptionalProperties of [false, true]) {
      const valid = compile(exactOptionalProperties);
      assert.equal(valid.status, 0, valid.stdout + valid.stderr);
    }

    await writeFile(
      path.join(directory, 'consumer.vue'),
      source
        .replaceAll('item.label', 'item.missing')
        .replace(':collapsed-width="48"', 'collapsed-width="invalid"'),
    );
    const invalid = compile();
    assert.notEqual(invalid.status, 0, 'generic slots must not become any');
    assert.equal(
      [...(invalid.stdout + invalid.stderr).matchAll(/Property 'missing' does not exist/g)].length,
      2,
      invalid.stdout + invalid.stderr,
    );
    assert.match(invalid.stdout + invalid.stderr, /not assignable to type 'number/);
  } finally {
    assert.ok(directory.startsWith(path.join(packageRoot, 'node_modules', '.package-types-')));
    await rm(directory, { recursive: true, force: true });
  }
});
