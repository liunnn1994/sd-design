import assert from 'node:assert/strict';
import test from 'node:test';

import { actionColumnId, getCrudTableOptions } from '../dist/basic-crud-table/table-options.js';

test('CRUD table options send only one request per page, page-size and remote sorting change', () => {
  const requests: unknown[][] = [];
  const options = getCrudTableOptions(
    { initialState: { columnPinning: { start: ['name'], end: [] } } },
    3,
    5,
    21,
    '-name',
    true,
    true,
    (page) => requests.push(['page', page]),
    (size) => requests.push(['size', size]),
    (sort) => requests.push(['sort', sort]),
  );

  assert.equal(options.manualPagination, true);
  assert.equal(options.manualSorting, true);
  assert.equal(options.rowCount, 21);
  assert.deepEqual(options.state?.pagination, { pageIndex: 2, pageSize: 5 });
  assert.deepEqual(options.initialState?.columnPinning, { start: ['name'], end: [actionColumnId] });
  options.onPaginationChange!((page) => ({ ...page, pageIndex: 2 }));
  options.onPaginationChange!((page) => ({ ...page, pageIndex: 3 }));
  options.onPaginationChange!({ pageIndex: 0, pageSize: 10 });
  options.onSortingChange!((sorting) => {
    assert.deepEqual(sorting, [{ id: 'name', desc: true }]);
    return [];
  });
  assert.deepEqual(requests, [
    ['page', 4],
    ['size', 10],
    ['sort', undefined],
  ]);
});
