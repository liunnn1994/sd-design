import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { TransferItem, TransferDirection } from '../src/transfer/types.ts';

import {
  createTransferFoundation,
  createTransferViewFoundation,
  createTransferItemFoundation,
  getTransferPage,
  getTransferDataInfo,
} from '../dist/transfer/foundation.js';

const data = [
  { value: 'a', label: 'Alpha' },
  { value: 'b', label: 'Beta', disabled: true },
  { value: 'c', label: 'Gamma' },
];

test('Transfer paging clamps after a move and ignores invalid sizes', () => {
  assert.deepEqual(getTransferPage(data, 2, 2), { items: [data[2]], page: 2, pages: 2 });
  const remaining = data.slice(0, 2);
  assert.deepEqual(getTransferPage(remaining, 2, 2), { items: remaining, page: 1, pages: 1 });
  assert.deepEqual(getTransferPage(data, 2, 0), { items: data, page: 1, pages: 1 });
});

test('Transfer partitions original entries in data order, retaining disabled selections and duplicate keys', () => {
  const duplicate = { value: 'a', label: 'Another Alpha', extra: 1 };
  const info = getTransferDataInfo(
    [...data, duplicate],
    ['c', 'a', 'missing'],
    ['a', 'b', 'unknown'],
  );
  assert.deepEqual(info.sourceInfo, {
    data: [data[1]],
    allValidValues: [],
    selected: ['b'],
    validSelected: [],
  });
  assert.deepEqual(info.targetInfo.allValidValues, ['a', 'c', 'a']);
  assert.deepEqual(info.targetInfo.validSelected, ['a', 'a']);
  assert.equal(info.targetInfo.data[2], duplicate);
});

function setup() {
  let target = ['c'];
  let selected = ['a', 'b', 'c'];
  let reads = 0;
  const events: unknown[][] = [];
  const foundation = createTransferFoundation({
    getTarget: () => target,
    getDataInfo: () => {
      reads++;
      return getTransferDataInfo(data, target, selected);
    },
    setTarget: (value) => {
      target = value;
      events.push(['local-target', value]);
    },
    setSelected: (value) => {
      selected = value;
      events.push(['local-selected', value]);
    },
    onUpdateTarget: (value) => events.push(['update:modelValue', value]),
    onChange: (value) => events.push(['change', value]),
    onFormChange: () => events.push(['form']),
    onUpdateSelected: (value) => events.push(['update:selected', value]),
    onSelect: (value) => events.push(['select', value]),
    onSearch: (value, type) => events.push(['search', value, type]),
  });
  return {
    foundation,
    events,
    getTarget: () => target,
    getSelected: () => selected,
    reads: () => reads,
  };
}

test('Transfer moves valid selected entries and publishes selection before model/change/form events', () => {
  const { foundation, events, getTarget, getSelected, reads } = setup();
  foundation.moveSelected('target');
  assert.equal(reads(), 1);
  assert.deepEqual(getTarget(), ['c', 'a']);
  assert.deepEqual(getSelected(), ['c']);
  assert.deepEqual(
    events.map((event) => event[0]),
    [
      'local-selected',
      'update:selected',
      'select',
      'local-target',
      'update:modelValue',
      'change',
      'form',
    ],
  );
  assert.equal(events[3][1], events[4][1]);
  assert.equal(events[4][1], events[5][1]);
  foundation.moveSelected('source');
  assert.equal(reads(), 2);
  assert.deepEqual(getTarget(), ['a']);
  assert.deepEqual(getSelected(), []);
});

test('Transfer direct moves preserve duplicate targets and unknown keys, while return moves remove all matches', () => {
  const { foundation, getTarget } = setup();
  foundation.moveTo(['c', 'missing'], 'target');
  assert.deepEqual(getTarget(), ['c', 'c', 'missing']);
  foundation.moveTo(['c'], 'source');
  assert.deepEqual(getTarget(), ['missing']);
});

test('Transfer computes the move snapshot before synchronous selection listeners change controlled state', () => {
  let target = ['c'];
  const foundation = createTransferFoundation({
    getTarget: () => target,
    getDataInfo: () => getTransferDataInfo(data, target, ['a']),
    setTarget: (value) => {
      target = value;
    },
    setSelected: () => {},
    onUpdateSelected: () => {
      target = ['listener'];
    },
    onSelect: () => {},
    onUpdateTarget: () => {},
    onChange: () => {},
    onFormChange: () => {},
    onSearch: () => {},
  });
  foundation.moveSelected('target');
  assert.deepEqual(target, ['c', 'a']);
});

test('Transfer view filters labels but selects all valid panel entries, preserving unrelated and disabled selections', () => {
  let selected = ['b', 'c', 'a'];
  let filter = 'Al';
  let disabled = false;
  const moves: unknown[][] = [];
  const view = createTransferViewFoundation({
    getDataInfo: () => getTransferDataInfo(data, ['c'], selected).sourceInfo,
    getSelected: () => selected,
    getFilter: () => filter,
    isDisabled: () => disabled,
    onSelect: (value) => {
      selected = value;
    },
    moveTo: (values, type) => moves.push([values, type]),
  });
  assert.deepEqual(view.getFilteredData(), [data[0]]);
  assert.equal(view.isChecked(), true);
  view.selectAll(true);
  assert.deepEqual(selected, ['b', 'c', 'a']);
  view.selectAll(false);
  assert.deepEqual(selected, ['b', 'c']);
  assert.equal(view.isChecked(), false);
  view.clear();
  assert.deepEqual(moves, [[['a'], 'source']]);
  disabled = true;
  view.selectAll(true);
  view.clear();
  assert.deepEqual(selected, ['b', 'c']);
  assert.equal(moves.length, 1);
  filter = 'alpha';
  assert.deepEqual(view.getFilteredData(), []);
  assert.deepEqual(
    view.getFilteredData((query, item) => item.label.toLowerCase() === query),
    [data[0]],
  );
});

test('Transfer view computes header state from enabled rows only', () => {
  let selected: string[] = [];
  let entries: TransferItem[] = data;
  const view = createTransferViewFoundation({
    getDataInfo: () => getTransferDataInfo(entries, [], selected).sourceInfo,
    getSelected: () => selected,
    getFilter: () => '',
    isDisabled: () => false,
    onSelect: (value) => {
      selected = value;
    },
    moveTo: () => {},
  });
  const cases: [string[], boolean, boolean][] = [
    [[], false, false],
    [['b'], false, false],
    [['a', 'b'], false, true],
    [['a', 'b', 'c', 'outside'], true, false],
  ];
  for (const [values, checked, indeterminate] of cases) {
    selected = values;
    assert.equal(view.isChecked(), checked);
    assert.equal(view.isIndeterminate(), indeterminate);
  }
  selected = ['a'];
  view.selectAll([]);
  assert.deepEqual(selected, ['a', 'c']);
  entries = [data[1]];
  selected = ['b'];
  assert.equal(view.isChecked(), false);
  assert.equal(view.isIndeterminate(), false);
  entries = [];
  assert.equal(view.isChecked(), false);
  assert.equal(view.isIndeterminate(), false);
});

test('Transfer item actions follow live simple/disabled/type state and preserve payload identity', () => {
  let simple = false;
  let disabled = false;
  let type: TransferDirection | undefined;
  const events: unknown[][] = [];
  const item = createTransferItemFoundation({
    isSimple: () => simple,
    isDisabled: () => disabled,
    getValue: () => 'a',
    getType: () => type,
    moveTo: (values, target) => events.push([values, target]),
    onSelect: (values) => events.push([values]),
  });
  item.click();
  assert.deepEqual(events, []);
  simple = true;
  item.click();
  type = 'target';
  item.click();
  disabled = true;
  item.click();
  assert.deepEqual(events, [
    [['a'], 'target'],
    [['a'], 'source'],
  ]);
  const payload = ['a', 'c'];
  item.change(payload);
  assert.equal(events[2][0], payload);
  item.remove();
  assert.deepEqual(events[3], [['a'], 'source']);
});
