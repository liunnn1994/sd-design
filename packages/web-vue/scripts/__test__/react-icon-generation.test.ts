import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

import { iconCatalog } from '../../../web-core/src/icon/icons/catalog.ts';

test('Vue and React use matching Kubai icons for every catalog entry', async () => {
  assert.ok(iconCatalog.length);
  for (const { name } of iconCatalog) {
    const vue = await readFile(
      new URL(`../../components/icon/${name}/${name}.vue`, import.meta.url),
      'utf8',
    );
    const react = await readFile(
      new URL(`../../../web-react/src/icon/${name}.ts`, import.meta.url),
      'utf8',
    );
    const glyph = vue.match(/kubai-icons-vue\/line\/icons\/([\w-]+)/)?.[1];
    assert.ok(glyph, name);
    assert.ok(react.includes(`'kubai-icons-react/line/icons/${glyph}'`), name);
  }
});
