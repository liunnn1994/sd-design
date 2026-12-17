import assert from 'node:assert/strict';
import test from 'node:test';

import { componentExports } from '../component-exports.ts';
import { SdDesignResolver } from '../index.ts';

type ResolvedImport = { from: string; name: string };

// ComponentResolver 是联合类型，这里取我们实际创建的那一项
const resolver = SdDesignResolver()[0] as unknown as {
  type: string;
  resolve: (name: string, importer: unknown) => Promise<ResolvedImport | undefined>;
};

const resolveName = (name: string) => resolver.resolve(name, { name });

test('resolves the exported components', async () => {
  assert.equal(typeof resolver.type, 'string');

  const button = await resolveName('SdButton');
  assert.ok(button, 'SdButton should resolve');
  assert.equal(button.from, '@sdata/web-vue');
  assert.equal(button.name, 'Button');

  const rate = await resolveName('SdRate');
  assert.ok(rate, 'SdRate should resolve');
  assert.equal(rate.name, 'Rate');
});

test('resolves sub-components exported under an alias', async () => {
  const item = await resolveName('SdModelSelectorContent');
  assert.ok(item, 'SdModelSelectorContent should resolve');
  assert.equal(item.name, 'ModelSelectorContent');
});

test('does not resolve names that are not exported', async () => {
  assert.equal(await resolveName('SdDefinitelyNotAComponent'), undefined);
  assert.equal(await resolveName('Button'), undefined);
});

test('reads split export blocks, aliases and direct re-exports before trailing comments', () => {
  const entries = componentExports(`
    import Button, { Group as Local } from './button/index.js';
    export { Button };
    export { Local as ButtonGroup };
    export { default as Alert } from './alert/index.js';
    export { helper } from './_utils/index.js';
    // export { Button as Wrong };
  `);
  assert.deepEqual([...entries.keys()], ['Button', 'ButtonGroup', 'Alert', 'helper']);
  assert.equal(entries.get('ButtonGroup')?.importedName, 'Group');
  assert.equal(entries.get('Alert')?.importedName, 'default');
  assert.equal(entries.get('helper')?.plugin, false);
});

test('rejects a missing component entry instead of silently disabling resolution', () => {
  assert.throws(() => componentExports('export default {};'), /No Vue exports/);
});
