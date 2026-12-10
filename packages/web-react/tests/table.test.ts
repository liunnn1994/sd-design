import {
  ConfigProvider,
  Table as RootTable,
  createTableColumnHelper as rootColumnHelper,
} from '@sdata/web-react';
import { Table, createTableColumnHelper } from '@sdata/web-react/table';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';

test('root and on-demand Table exports provide the same TanStack component', () => {
  assert.equal(RootTable, Table);
  assert.equal(rootColumnHelper, createTableColumnHelper);
  const html = render(
    h(
      ConfigProvider,
      { table: { showHeader: false, pagination: false, summaryText: 'Totals' } },
      h(Table, {
        data: [{ name: 'Ada', hours: 4 }],
        columns: [
          { accessorKey: 'name', header: 'Name' },
          { accessorKey: 'hours', header: 'Hours' },
        ],
        summary: true,
      }),
    ),
  );
  assert.match(html, /<table[^>]*class="sd-table-grid-element"/);
  assert.match(html, /<tbody.*Ada/);
  assert.match(html, /<tfoot.*Totals/);
  assert.doesNotMatch(html, /<thead|sd-table-pagination/);
});
