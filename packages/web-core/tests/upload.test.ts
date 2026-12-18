import assert from 'node:assert/strict';
import { test } from 'node:test';
test('file size settings have locale-independent units and reject invalid values', async () => {
  const { maxFileBytes } = await import('../dist/upload/file-size.js');
  assert.equal(maxFileBytes('1.5MB'), 1500000);
  assert.equal(maxFileBytes('1.001KB'), 1001);
  assert.equal(maxFileBytes('1.005KB'), 1005);
  assert.equal(maxFileBytes('1.001MB'), 1001000);
  assert.equal(maxFileBytes('1.000001MB'), 1000001);
  assert.equal(maxFileBytes('1.000999KB'), 1000);
  assert.equal(maxFileBytes('1.001KiB'), 1025);
  assert.equal(maxFileBytes('1kb'), 1000);
  assert.equal(maxFileBytes('1 KiB'), 1024);
  assert.equal(maxFileBytes('1024'), 1024);
  assert.equal(maxFileBytes(0), 0);
  for (const size of [-1, NaN, Infinity, '1,5MB', '-1KB', '', 'bad'])
    assert.throws(() => maxFileBytes(size), RangeError);
});
test('the published PDF worker URL resolves to a local module', async () => {
  const { default: url } = await import('@sdata/web-core/file-previewer/pdf-worker-url');
  const { access } = await import('node:fs/promises');
  await access(new URL(url));
});
test('Upload can be imported without browser globals', async () => {
  Reflect.deleteProperty(Array.prototype, 'toSpliced');
  const { mountUpload } = await import('../dist/upload/foundation.js');
  assert.equal(typeof mountUpload, 'function');
  assert.deepEqual([1, 3].toSpliced(1, 0, 2), [1, 2, 3]);
});
