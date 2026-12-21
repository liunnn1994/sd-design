import assert from 'node:assert/strict';
import test from 'node:test';

import {
  createBreadcrumbItemFoundation,
  getBreadcrumbNeedHide,
  getBreadcrumbRouteEntries,
} from '../dist/breadcrumb/foundation.js';
test('Breadcrumb route entries accumulate paths, keep route identity and independent arrays', () => {
  const routes = [
      { path: '/root', label: 'Root' },
      { path: '/child', label: 'Child' },
      { path: '', label: 'Empty' },
    ],
    result = getBreadcrumbRouteEntries({ routes });
  assert.deepEqual(
    result.map((item) => [item.index, item.paths, item.last, item.href]),
    [
      [0, ['root'], false, '#/root'],
      [1, ['root', 'child'], false, '#/root/child'],
      [2, ['root', 'child', ''], true, '#/root/child/'],
    ],
  );
  assert.equal(result[0]!.route, routes[0]);
  assert.notEqual(result[0]!.paths, result[1]!.paths);
});
test('Breadcrumb customUrl keeps receiver and path array identity, mutations and nullish fallback', () => {
  const calls: string[][] = [],
    props = {
      routes: [{ path: '//root' }, { path: '/child' }, { path: '/last' }],
      customUrl(paths: string[]) {
        assert.equal(this, props);
        calls.push(paths);
        paths.push('mutated');
        return paths.length === 2 ? '' : (undefined as unknown as string);
      },
    };
  const result = getBreadcrumbRouteEntries(props);
  assert.equal(result[0]!.href, '');
  assert.equal(result[1]!.href, '#/root/child/mutated');
  assert.equal(result[2]!.href, '#/root/child/last/mutated');
  for (let i = 0; i < result.length; i++) assert.equal(result[i]!.paths, calls[i]);
});
test('Breadcrumb preserves route length guard reread and sparse indexes/origin last semantics', () => {
  const routes = new Array<{ path: string }>(3);
  routes[0] = { path: '/a' };
  routes[2] = { path: '/c' };
  let reads = 0;
  const result = getBreadcrumbRouteEntries({
    get routes() {
      reads++;
      return routes;
    },
  });
  assert.equal(reads, 2);
  assert.equal(1 in result, false);
  assert.deepEqual(result[2]!.paths, ['a', 'c']);
  assert.equal(result[2]!.index, 2);
  assert.equal(result[2]!.last, true);
  reads = 0;
  assert.deepEqual(
    getBreadcrumbRouteEntries({
      get routes() {
        reads++;
        return undefined;
      },
    }),
    [],
  );
  assert.equal(reads, 1);
});
test('Breadcrumb URL callback errors propagate synchronously and stop remaining entries', () => {
  let calls = 0;
  assert.throws(
    () =>
      getBreadcrumbRouteEntries({
        routes: [{ path: 'a' }, { path: 'b' }],
        customUrl() {
          calls++;
          throw Error('url');
        },
      }),
    /url/,
  );
  assert.equal(calls, 1);
});
test('Breadcrumb hide threshold retains max/total getter order and strict positive guard', () => {
  let reads = 0;
  assert.equal(
    getBreadcrumbNeedHide({
      get maxCount() {
        reads++;
        return reads === 1 ? 1 : 3;
      },
      get total() {
        assert.equal(reads, 1);
        return 5;
      },
    }),
    true,
  );
  assert.equal(reads, 2);
  assert.equal(
    getBreadcrumbNeedHide({
      maxCount: 0,
      get total() {
        assert.fail('total read');
        return 3;
      },
    }),
    false,
  );
  for (const total of [0, 2, 3, 4])
    assert.equal(getBreadcrumbNeedHide({ maxCount: 2, total }), total > 3);
});
test('Breadcrumb can retain two leading items and the final item', () => {
  const ctx = { needHide: true, total: 6, maxCount: 3, itemsBeforeCollapse: 2 };
  const visible = [0, 1, 2, 3, 4, 5].flatMap((index) => {
    const item = createBreadcrumbItemFoundation({ index }, ctx);
    return item.getShow() ? [item.getDisplayMore() ? -1 : index] : [];
  });
  assert.deepEqual(visible, [0, 1, -1, 5]);
});
for (const index of [0, 1, 2, 3, 4, 5]) {
  test(`Breadcrumb item overflow index ${index}`, () => {
    const api = createBreadcrumbItemFoundation(
      { index },
      { needHide: true, total: 6, maxCount: 2 },
    );
    assert.equal(api.getShow(), !(index > 1 && index <= 4));
    assert.equal(api.getDisplayMore(), index === 1);
    assert.equal(api.getShowSeparator(), index < 5);
  });
}
test('Breadcrumb item absence/default visibility and repeated live index reads remain intact', () => {
  const absent = createBreadcrumbItemFoundation(
    {
      get index() {
        assert.fail('index read');
        return 0;
      },
    },
    undefined,
  );
  assert.equal(absent.getShow(), true);
  assert.equal(absent.getDisplayMore(), false);
  assert.equal(absent.getShowSeparator(), false);
  let reads = 0;
  const api = createBreadcrumbItemFoundation(
    {
      get index() {
        return ++reads;
      },
    },
    { needHide: true, total: 6, maxCount: 2 },
  );
  assert.equal(api.getShow(), true);
  assert.equal(reads, 1);
  const context = { needHide: false, total: 3, maxCount: 1 },
    props = { index: 2 },
    live = createBreadcrumbItemFoundation(props, context);
  assert.equal(live.getShow(), true);
  context.needHide = true;
  assert.equal(live.getShow(), false);
  props.index = 1;
  assert.equal(live.getDisplayMore(), true);
});

test('a trailing ellipsis has no separator', () => {
  const ctx = { needHide: true, total: 5, maxCount: 2, itemsBeforeCollapse: 2 };
  const last = createBreadcrumbItemFoundation({ index: 2 }, ctx);
  assert.equal(last.getDisplayMore(), true);
  assert.equal(last.getShowSeparator(), false);
});
