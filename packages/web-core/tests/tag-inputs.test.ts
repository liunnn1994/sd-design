import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { TagData } from '../src/input-tag/types.ts';
import type { SelectOptionInfo } from '../src/select/types.ts';

import { createAutoComplete, getAutoCompleteFilter } from '../dist/auto-complete/foundation.js';
import {
  createInputTag,
  getDisplayTags,
  getVisibleTagCount,
  getRetainedTagInput,
} from '../dist/input-tag/foundation.js';
import { DEFAULT_INPUT_TAG_FIELD_NAMES, getValueData } from '../dist/input-tag/utils.js';
import { createMention, getEmptyMeasureInfo, getMentionValue } from '../dist/mention/foundation.js';
import {
  getLastMeasureIndex,
  getTextBeforeSelection,
  isValidSearch,
} from '../dist/mention/utils.js';
import { createReadonlyTip, isReadonlyModificationKey } from '../dist/text-input/readonly.js';

const fields = DEFAULT_INPUT_TAG_FIELD_NAMES;
const key = (value: string) => ({ key: value, preventDefault() {} }) as KeyboardEvent;

function tags(fieldNames = fields) {
  const pending: Array<() => void> = [];
  const events: unknown[][] = [];
  const state = {
    inner: [] as Array<string | number | TagData>,
    controlled: undefined as Array<string | number | TagData> | undefined,
    input: 'new',
    controlledInput: undefined as string | undefined,
  };
  const input = {
    value: 'new',
    focus() {
      events.push(['native-focus']);
    },
  } as HTMLInputElement;
  const adapter = {
    props: {
      readonly: false as boolean | string,
      uniqueValue: true,
      delimiter: undefined as string | RegExp | undefined,
      max: undefined as number | undefined,
      retainInputValue: false as boolean | { create?: boolean; blur?: boolean },
    },
    disabled: false,
    replacingInput: false,
    composition: false,
    compositionValue: '',
    focused: false,
    input,
    get value() {
      return state.controlled ?? state.inner;
    },
    get inputValue() {
      return state.controlledInput ?? state.input;
    },
    get data() {
      return getValueData(this.value, fieldNames);
    },
    get renderedTagCount() {
      return this.data.length;
    },
    setInner(value: Array<string | number | TagData>) {
      state.inner = value;
      events.push(['inner', value]);
    },
    setInput(value: string) {
      state.input = value;
      events.push(['input-inner', value]);
    },
    afterRender(callback: () => void) {
      pending.push(callback);
    },
    onInputUpdate(value: string) {
      events.push(['input-update', value]);
    },
    onInputChange(value: string) {
      events.push(['input-change', value]);
    },
    onUpdate(value: Array<string | number | TagData>) {
      events.push(['update', value]);
    },
    onChange(value: Array<string | number | TagData>) {
      events.push(['change', value]);
    },
    onFormChange() {
      events.push(['form']);
    },
    onRemove(value: string | number) {
      events.push(['remove', value]);
    },
    onClear() {
      events.push(['clear']);
    },
    onPressEnter(value: string) {
      events.push(['enter', value]);
    },
    onFocus() {
      events.push(['focus']);
    },
    onBlur() {
      events.push(['blur']);
    },
    showReadonlyTip() {
      events.push(['readonly-tip']);
    },
  };
  return {
    f: createInputTag(adapter),
    adapter,
    state,
    input,
    events,
    flush() {
      pending.splice(0).forEach((cb) => cb());
    },
  };
}

test('tag normalization retains raw identity, scalar distinctions and configured field names', () => {
  const raw = { id: 0, text: 'Zero', close: false, props: { closable: true } };
  const data = getValueData([0, '0', raw], {
    value: 'id',
    label: 'text',
    closable: 'close',
    tagProps: 'props',
  });
  assert.equal(data[0].value, 0);
  assert.equal(data[1].value, '0');
  assert.equal(data[2].raw, raw);
  assert.equal(data[2].tagProps, raw.props);
  assert.equal(data[2].closable, false);
});

test('tag overflow counter remains separate from a real sentinel value and retain options preserve defaults', () => {
  const data = getValueData(['__sd__more', 'B', 'C'], fields);
  const display = getDisplayTags(data, getVisibleTagCount(1, data.length));
  assert.equal(display[0], data[0]);
  assert.equal(display[1].value, '__sd__more');
  assert.equal(display[1].closable, false);
  assert.equal(display[1].label, '+2');
  assert.equal(getVisibleTagCount('responsive', 3), 3);
  assert.deepEqual(getRetainedTagInput({ create: true }), { create: true, blur: false });
});

test('tag creation preserves model/form/Enter/input-clear event order', () => {
  const { f, events, state } = tags();
  f.keydown(key('Enter'));
  assert.deepEqual(events, [
    ['inner', ['new']],
    ['update', ['new']],
    ['change', ['new']],
    ['form'],
    ['enter', 'new'],
    ['input-inner', ''],
    ['input-update', ''],
    ['input-change', ''],
  ]);
  assert.equal(state.input, '');
});

test('delimited creation retains the original draft when requested', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = { create: true };
  input.value = 'a, b';
  f.input({ target: input } as unknown as Event);
  assert.deepEqual(state.inner, ['a', 'b']);
  assert.equal(state.input, 'a, b');
});

test('delimited input commits a unique batch after composition and respects max on Enter', () => {
  const { f, adapter, state, input } = tags();
  state.inner = ['existing'];
  adapter.props.max = 3;
  adapter.props.delimiter = /(,)|(;)/;
  input.value = 'existing, a ;a;b;c';
  adapter.composition = true;
  f.input({ target: input } as unknown as Event);
  assert.deepEqual(state.inner, ['existing']);
  f.composition({ type: 'compositionend', target: input } as unknown as CompositionEvent);
  assert.deepEqual(state.inner, ['existing', 'a', 'b']);
  state.input = 'more';
  f.keydown(key('Enter'));
  assert.equal(state.input, 'more');
  assert.deepEqual(state.inner, ['existing', 'a', 'b']);
});
test('empty Enter and Backspace with a draft leave tag state and the native action untouched', () => {
  const { f, state, events } = tags();
  state.inner = ['existing'];
  let prevented = 0;
  const press = (value: string) =>
    f.keydown({ key: value, preventDefault: () => prevented++ } as KeyboardEvent);

  state.input = '';
  press('Enter');
  assert.equal(state.input, '');
  state.input = 'draft';
  press('Backspace');
  assert.equal(state.input, 'draft');

  assert.deepEqual(state.inner, ['existing']);
  assert.deepEqual(events, []);
  assert.equal(prevented, 0);
});

test('duplicate tag Enter emits only Enter and retains the draft until uniqueness is disabled', () => {
  const { f, adapter, state, events } = tags();
  state.inner = ['new'];
  f.keydown(key('Enter'));
  assert.deepEqual(events.splice(0), [['enter', 'new']]);
  assert.equal(state.input, 'new');
  adapter.props.uniqueValue = false;
  adapter.props.retainInputValue = true;
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['new', 'new']);
  assert.equal(state.input, 'new');
});

test('tag uniqueness uses object keys with default and custom fields without rewriting existing values', () => {
  for (const [raw, fieldNames] of [
    [{ value: 'new', label: 'Existing label' }, fields],
    [
      { id: 'new', title: 'Existing label' },
      { ...fields, value: 'id', label: 'title' },
    ],
  ] as const) {
    const { f, state, events } = tags(fieldNames);
    state.inner = [raw];
    f.keydown(key('Enter'));
    assert.deepEqual(events.splice(0), [['enter', 'new']]);
    assert.equal(state.input, 'new');
    state.input = 'another';
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, [raw, 'another']);
    assert.equal(state.inner[0], raw);
  }
});

test('tag removal uses occurrence index, tagProps precedence and last closable item', () => {
  const { f, state, events } = tags();
  state.input = '';
  state.inner = ['A', { value: 'locked', closable: true, tagProps: { closable: false } }, 'A'];
  f.keydown(key('Backspace'));
  assert.deepEqual(state.inner, [
    'A',
    { value: 'locked', closable: true, tagProps: { closable: false } },
  ]);
  f.keydown(key('Backspace'));
  assert.equal(state.inner.length, 1);
  f.keydown(key('Backspace'));
  assert.equal(events.filter(([name]) => name === 'remove').length, 2);
});

test('tag controlled rejection restores native input after IME and leaves displayed model unchanged', () => {
  const { f, adapter, state, input, flush, events } = tags();
  state.controlled = [];
  state.controlledInput = 'saved';
  input.value = '中文';
  f.composition({
    type: 'compositionstart',
    data: '中',
    target: input,
  } as unknown as CompositionEvent);
  assert.equal(adapter.compositionValue, 'saved中');
  f.input({ target: input } as unknown as Event);
  assert.equal(events.length, 0);
  f.composition({ type: 'compositionend', target: input } as unknown as CompositionEvent);
  assert.equal(adapter.composition, false);
  assert.equal(adapter.compositionValue, '');
  flush();
  assert.equal(input.value, 'saved');
  f.keydown(key('Enter'));
  assert.deepEqual(adapter.value, []);
  assert.deepEqual(state.inner, ['saved']);
});

test('tag input replacement retains a focused draft while ordinary blur clears it before blur notification', () => {
  const { f, adapter, state, events } = tags();
  adapter.replacingInput = true;
  f.blur({} as FocusEvent);
  assert.equal(state.input, 'new');
  assert.deepEqual(events.splice(0), [['blur']]);
  adapter.replacingInput = false;
  f.blur({} as FocusEvent);
  assert.deepEqual(events, [
    ['input-inner', ''],
    ['input-update', ''],
    ['input-change', ''],
    ['blur'],
  ]);
});

test('tag disabled/readonly and composition guards suppress modifications while clear retains its own route', () => {
  const { f, adapter, state, events } = tags();
  adapter.disabled = true;
  f.keydown(key('Enter'));
  assert.deepEqual(events, []);
  adapter.disabled = false;
  adapter.props.readonly = 'Read only';
  f.keydown(key('x'));
  assert.deepEqual(events.splice(0), [['readonly-tip']]);
  adapter.props.readonly = false;
  adapter.composition = true;
  f.keydown(key('Enter'));
  assert.equal(state.inner.length, 0);
  f.clear({} as MouseEvent);
  assert.deepEqual(
    events.map(([name]) => name),
    ['inner', 'update', 'change', 'form', 'clear'],
  );
});

function option(value: SelectOptionInfo['value'], label = String(value)): SelectOptionInfo {
  return { value, label, raw: { value, label }, key: String(value), origin: 'options' };
}

function auto() {
  const events: unknown[][] = [];
  const adapter = {
    readonly: false as boolean | string,
    disabled: false,
    options: new Map([['0', option(0)]]),
    inner: '',
    popup: false,
    setInner(value: string) {
      this.inner = value;
    },
    setPopup(value: boolean) {
      this.popup = value;
    },
    onUpdate(value: string) {
      events.push(['update', value]);
    },
    onChange(value: string) {
      events.push(['change', value]);
    },
    onFormChange() {
      events.push(['form']);
    },
    onSelect(value: string) {
      events.push(['select', value]);
    },
    onSearch(value: string) {
      events.push(['search', value]);
    },
    onClear() {
      events.push(['clear']);
    },
    blur() {
      events.push(['blur']);
    },
  };
  return { f: createAutoComplete(adapter), adapter, events };
}

test('autocomplete strict filter uses normalized labels and preserves a custom filter identity', () => {
  const filter = getAutoCompleteFilter(true, true);
  assert.equal(typeof filter, 'function');
  if (typeof filter !== 'function') throw Error('Expected filter');
  assert.equal(filter('0', { value: 0 }), true);
  assert.equal(filter('a', { label: 'ABC' }), false);
  assert.equal(getAutoCompleteFilter(filter, false), filter);
  assert.equal(getAutoCompleteFilter(false, true), false);
});

test('autocomplete search/select/clear preserve their distinct event ordering and string zero', () => {
  const { f, events, adapter } = auto();
  f.input('query');
  assert.deepEqual(events.splice(0), [
    ['search', 'query'],
    ['update', 'query'],
    ['change', 'query'],
    ['form'],
  ]);
  f.select('0', {} as Event);
  assert.equal(adapter.inner, '0');
  assert.deepEqual(events.splice(0), [
    ['select', '0'],
    ['update', '0'],
    ['change', '0'],
    ['form'],
    ['blur'],
  ]);
  f.clear({} as Event);
  assert.deepEqual(events, [['update', ''], ['change', ''], ['form'], ['clear']]);
});

test('autocomplete readonly/disabled closes popup and blocks selection without changing its explicit clear semantics', () => {
  const { f, adapter, events } = auto();
  f.popup(true);
  assert.equal(adapter.popup, true);
  adapter.readonly = true;
  f.syncDisabled();
  assert.equal(adapter.popup, false);
  f.popup(true);
  f.select('0', {} as Event);
  assert.deepEqual(events, []);
  f.popup(false);
  adapter.readonly = false;
  adapter.disabled = true;
  f.select('0', {} as Event);
  assert.deepEqual(events, []);
  f.syncValue(null);
  assert.equal(adapter.inner, '');
});

test('mention parsing keeps selection offsets, latest prefix priority and split behavior', () => {
  assert.equal(
    getTextBeforeSelection({ value: 'A ##word tail', selectionStart: 8 } as HTMLInputElement),
    'A ##word',
  );
  assert.deepEqual(getLastMeasureIndex('@first ##last', ['@', '##']), {
    location: 7,
    prefix: '##',
  });
  assert.equal(isValidSearch('has space', ' '), false);
  assert.equal(isValidSearch('has space', ''), true);
  assert.equal(
    getMentionValue(
      'A##boTAIL',
      { measuring: true, location: 1, prefix: '##', text: 'bo' },
      'Bob',
      ' ',
    ),
    'A ##Bob TAIL',
  );
  assert.equal(
    getMentionValue(
      '\n##bo\ntail',
      { measuring: true, location: 1, prefix: '##', text: 'bo' },
      0,
      ' ',
    ),
    '\n##0\ntail',
  );
});

function mention() {
  const events: unknown[][] = [];
  const adapter = {
    props: { prefix: ['@', '##'], split: ' ', readonly: false as boolean | string },
    value: '',
    measure: getEmptyMeasureInfo(),
    popup: false,
    inner: '',
    options: new Map([['Bob', option('Bob')]]),
    setInner(value: string) {
      this.inner = value;
    },
    setPopup(value: boolean) {
      this.popup = value;
    },
    onSearch(value: string, prefix: string) {
      events.push(['search', value, prefix]);
    },
    onUpdate(value: string) {
      events.push(['update', value]);
    },
    onChange(value: string) {
      events.push(['change', value]);
    },
    onFormChange() {
      events.push(['form']);
    },
    onSelect(value: unknown) {
      events.push(['select', value]);
    },
    onClear() {
      events.push(['clear']);
    },
  };
  return { adapter, events, f: createMention(adapter) };
}

test('mention measures before value notifications and resets invalid search without eagerly closing popup', () => {
  const { adapter, events, f } = mention();
  const input = (value: string) =>
    f.input(value, { target: { value, selectionStart: value.length } } as unknown as Event);
  input('##bo');
  assert.deepEqual(adapter.measure, { measuring: true, location: 0, prefix: '##', text: 'bo' });
  assert.deepEqual(events.splice(0), [
    ['search', 'bo', '##'],
    ['update', '##bo'],
    ['change', '##bo'],
    ['form'],
  ]);
  input('##bo invalid');
  assert.deepEqual(adapter.measure, getEmptyMeasureInfo());
  assert.equal(adapter.popup, true);
  adapter.props.readonly = true;
  events.length = 0;
  input('@no');
  assert.deepEqual(events, []);
});

test('mention selection preserves controlled text, multi-character prefix and event/reset order', () => {
  const { adapter, events, f } = mention();
  adapter.value = 'A##boTAIL';
  adapter.measure = { measuring: true, location: 1, prefix: '##', text: 'bo' };
  f.select('Bob', {} as Event);
  assert.equal(adapter.value, 'A##boTAIL');
  assert.equal(adapter.inner, 'A ##Bob TAIL');
  assert.deepEqual(events, [
    ['select', 'Bob'],
    ['update', 'A ##Bob TAIL'],
    ['change', 'A ##Bob TAIL'],
    ['form'],
  ]);
  assert.deepEqual(adapter.measure, getEmptyMeasureInfo());
});

test('mention clear resets measure and popup before notifying; null reset does not synthesize change', () => {
  const { adapter, events, f } = mention();
  adapter.popup = true;
  adapter.measure.measuring = true;
  f.clear({} as Event);
  assert.equal(adapter.popup, false);
  assert.deepEqual(adapter.measure, getEmptyMeasureInfo());
  assert.deepEqual(events.splice(0), [['update', ''], ['change', ''], ['form'], ['clear']]);
  adapter.inner = 'stale';
  f.syncValue(undefined);
  assert.equal(adapter.inner, '');
  assert.deepEqual(events, []);
});

test('readonly key intent preserves paste/cut and ignores copy, selection, modifiers and navigation', () => {
  const event = (key: string, extra = {}) => ({ key, ...extra }) as KeyboardEvent;
  assert.equal(isReadonlyModificationKey(event('V', { metaKey: true })), true);
  assert.equal(isReadonlyModificationKey(event('x', { ctrlKey: true })), true);
  assert.equal(isReadonlyModificationKey(event('c', { ctrlKey: true })), false);
  assert.equal(isReadonlyModificationKey(event('a', { altKey: true })), false);
  assert.equal(isReadonlyModificationKey(event('ArrowLeft')), false);
});

test('readonly tip resets its timer, reads current guards and releases pending hides', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const adapter = {
    readonly: true,
    disabled: false,
    visible: false,
    setVisible(value: boolean) {
      this.visible = value;
    },
  };
  const f = createReadonlyTip(adapter);
  f.show();
  assert.equal(adapter.visible, true);
  t.mock.timers.tick(1500);
  f.show();
  t.mock.timers.tick(1500);
  assert.equal(adapter.visible, true);
  t.mock.timers.tick(500);
  assert.equal(adapter.visible, false);
  adapter.disabled = true;
  f.show();
  assert.equal(adapter.visible, false);
  adapter.disabled = false;
  f.show();
  f.hide();
  t.mock.timers.tick(3000);
  assert.equal(adapter.visible, false);
});

test('retained delimited input only consumes fresh text and permits intentional duplicates', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = ',';
  adapter.props.uniqueValue = false;
  adapter.props.retainInputValue = { create: true };
  for (const value of ['a', 'a,', 'a,b', 'a,bc']) {
    input.value = value;
    f.input({ target: input } as unknown as Event);
  }
  assert.deepEqual(state.inner, ['a']);
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['a', 'bc']);
  assert.equal(state.input, 'a,bc');
  for (const value of ['a,bc,', 'a,bc,b', 'a,bc,bc']) {
    input.value = value;
    f.input({ target: input } as unknown as Event);
  }
  assert.deepEqual(state.inner, ['a', 'bc']);
  input.value = 'a,bc,bc,';
  f.input({ target: input } as unknown as Event);
  assert.deepEqual(state.inner, ['a', 'bc', 'bc']);
});

test('Enter never commits duplicate-only or empty batches as a single tag', () => {
  for (const value of ['a,a', ',,']) {
    const { f, adapter, state, input } = tags();
    state.inner = ['a'];
    adapter.props.delimiter = ',';
    input.value = value;
    f.input({ target: input } as unknown as Event);
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a']);
  }
});

test('editing retained batches preserves unchanged tags without enabling uniqueness', () => {
  for (const delimiter of [',', /(,)/]) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = delimiter;
    adapter.props.uniqueValue = false;
    adapter.props.retainInputValue = { create: true };
    for (const value of ['a,b', 'a,', 'a,c', 'a,c,']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, ['a', 'b', 'c']);
  }
});

test('editing the middle of a retained batch commits only the replacement on Enter', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = ',';
  adapter.props.uniqueValue = false;
  adapter.props.retainInputValue = true;
  for (const value of ['a,b,c', 'a,,c', 'a,new,c']) {
    input.value = value;
    f.input({ target: input } as unknown as Event);
  }
  assert.deepEqual(state.inner, ['a', 'b', 'c']);
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['a', 'b', 'c', 'new']);
});

test('editing before a retained trailing delimiter does not re-submit the suffix', () => {
  for (const delimiter of [',', /(,)/]) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = delimiter;
    adapter.props.uniqueValue = false;
    adapter.props.retainInputValue = { create: true };
    for (const value of ['a,b,c,', 'a,,c,', 'a,n,c,', 'a,ne,c,', 'a,new,c,']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
      assert.deepEqual(state.inner, ['a', 'b', 'c']);
    }
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'b', 'c', 'new']);
  }
});

test('a controlled reset permits a second identical retained batch', () => {
  const { f, adapter, state, input, events } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = { create: true };
  state.controlled = [];
  state.controlledInput = '';
  const paste = () => {
    input.value = 'a,b';
    f.input({ target: input } as unknown as Event);
  };
  paste();
  state.controlled = ['a', 'b'];
  state.controlledInput = 'a,b';
  f.syncInput();
  state.controlled = [];
  state.controlledInput = '';
  f.syncInput();
  paste();
  assert.deepEqual(
    events.filter(([type]) => type === 'update'),
    [
      ['update', ['a', 'b']],
      ['update', ['a', 'b']],
    ],
  );
});

test('appending a delimiter after a middle edit commits only the changed field', () => {
  for (const delimiter of [',', /(,)/]) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = delimiter;
    adapter.props.uniqueValue = false;
    adapter.props.retainInputValue = { create: true };
    for (const value of ['a,b,c', 'a,,c', 'a,new,c', 'a,new,c,']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, ['a', 'b', 'c', 'new']);
  }
});

test('skipped fields do not commit the next character', () => {
  for (const prefix of ['a,', ',']) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = ',';
    state.inner = ['a'];
    input.value = prefix;
    f.input({ target: input } as unknown as Event);
    for (const char of 'bc,') {
      input.value = state.input + char;
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, ['a', 'bc']);
  }
});

test('append a batch after editing a retained middle field', () => {
  for (const delimiter of [',', /(,)/]) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = delimiter;
    adapter.props.uniqueValue = false;
    adapter.props.retainInputValue = { create: true };
    for (const value of ['a,b,c', 'a,new,c', 'a,new,c,d,e']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, ['a', 'b', 'c', 'new', 'd', 'e']);
  }
});

test('duplicate batches leave their last field editable until the next delimiter', () => {
  for (const prefix of ['a,a', 'a, ']) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = /(,)/;
    state.inner = ['a'];
    for (const value of [prefix, prefix + 'b', prefix + 'bc']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
      assert.deepEqual(state.inner, ['a']);
    }
    input.value = prefix + 'bc,';
    f.input({ target: input } as unknown as Event);
    assert.deepEqual(state.inner, ['a', prefix === 'a,a' ? 'abc' : 'bc']);
  }
});

test('separate edits in a retained batch leave intervening fields committed', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = ',';
  adapter.props.uniqueValue = false;
  adapter.props.retainInputValue = { create: true };
  for (const value of ['a,b,c,d', 'a,new,c,d', 'a,new,c,other']) {
    input.value = value;
    f.input({ target: input } as unknown as Event);
  }
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['a', 'b', 'c', 'd', 'new', 'other']);
});

test('one newly separated field commits immediately after a retained batch', () => {
  for (const delimiter of [',', /(,)/]) {
    const { adapter, f, state, input } = tags();
    adapter.props.delimiter = delimiter;
    adapter.props.retainInputValue = true;
    adapter.props.uniqueValue = false;
    for (const value of ['a,b', 'a,b,cd']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, ['a', 'b', 'cd']);
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'b', 'cd']);
  }
});

test('typing in another retained field waits for a new delimiter', () => {
  const { adapter, f, state, input } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = true;
  adapter.props.uniqueValue = false;
  for (const value of [
    'a,b,c,d',
    'a,new,c,d',
    'a,new,c,o',
    'a,new,c,ot',
    'a,new,c,oth',
    'a,new,c,othe',
    'a,new,c,other',
  ]) {
    input.value = value;
    f.input({ target: input } as unknown as Event);
    assert.deepEqual(state.inner, ['a', 'b', 'c', 'd']);
  }
  input.value = 'a,new,c,other,';
  f.input({ target: input } as unknown as Event);
  assert.deepEqual(state.inner, ['a', 'b', 'c', 'd', 'new', 'other']);
});

test('replacing a retained batch can keep or reduce the field count', () => {
  for (const initial of ['a,b', 'a,b,e']) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = ',';
    adapter.props.retainInputValue = true;
    adapter.props.uniqueValue = false;
    for (const value of [initial, 'c,d']) {
      input.value = value;
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, [...initial.split(','), 'c', 'd']);
  }
});

test('a full paste includes newly pasted fields that match the previous prefix', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = true;
  adapter.props.uniqueValue = false;
  input.value = 'c,b';
  f.input({ target: input } as unknown as Event);
  input.value = 'c,d';
  f.input({ target: input, inputType: 'insertFromPaste', data: 'c,d' } as unknown as InputEvent);
  assert.deepEqual(state.inner, ['c', 'b', 'c', 'd']);
});

test('a partial paste with a delimiter commits the changed field even with an unchanged suffix', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = /(,)/;
  adapter.props.retainInputValue = true;
  adapter.props.uniqueValue = false;
  input.value = 'a,b,c';
  f.input({ target: input } as unknown as Event);
  input.value = 'a,d,c';
  f.input({ target: input, inputType: 'insertFromPaste', data: 'd,c' } as unknown as InputEvent);
  assert.deepEqual(state.inner, ['a', 'b', 'c', 'd']);
});

test('Enter applies delimiter trimming before uniqueness and blank checks', () => {
  const { adapter, input, state, f } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = true;
  for (const value of ['a,', 'a, a ', 'a,   ', 'a, b ']) {
    input.value = value;
    f.input({ target: input } as unknown as Event);
    f.keydown(key('Enter'));
  }
  assert.deepEqual(state.inner, ['a', 'b']);
});

test('a duplicate-only retained draft can be retried when the model changes', () => {
  for (const enter of [true, false]) {
    const { adapter, input, state, f, events } = tags();
    adapter.props.delimiter = ',';
    adapter.props.retainInputValue = true;
    state.controlled = ['a'];
    input.value = 'a,a';
    f.input({ target: input } as unknown as Event);
    assert.equal(
      events.some(([type]) => type === 'change'),
      false,
    );
    state.controlled = [];
    if (enter) f.keydown(key('Enter'));
    else {
      input.value = 'a,a,';
      f.input({ target: input } as unknown as Event);
    }
    assert.deepEqual(state.inner, ['a']);
    assert.equal(events.filter(([type]) => type === 'change').length, 1);
  }
});

test('retained fields can retry only the rejected occurrences after a controlled change', () => {
  const { adapter, input, state, f, flush, events } = tags();
  adapter.props.delimiter = ',';
  adapter.props.uniqueValue = false;
  adapter.props.retainInputValue = true;
  state.controlled = ['b'];
  input.value = 'a,b,b';
  f.input({ target: input } as unknown as Event);
  state.controlled = ['b', 'a', 'b'];
  flush();
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['b', 'a', 'b', 'b']);
  assert.equal(events.filter(([type]) => type === 'change').length, 2);
});

test('rejecting a controlled draft edit preserves the committed fields on Enter', () => {
  const { adapter, input, state, f, flush, events } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = true;
  adapter.props.uniqueValue = false;
  state.controlledInput = '';
  input.value = 'a,b';
  f.input({ target: input } as unknown as Event);
  state.controlledInput = 'a,b';
  flush();
  for (const rejected of ['a,bc', 'abc,b', '']) {
    input.value = rejected;
    f.input({ target: input } as unknown as Event);
    flush();
    assert.equal(input.value, 'a,b');
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'b']);
  }
  assert.equal(events.filter(([type]) => type === 'change').length, 1);
});

test('a rejected blur clear preserves the committed delimited draft', () => {
  const { adapter, input, state, f, flush, events } = tags();
  adapter.props.delimiter = ',';
  adapter.props.retainInputValue = { create: true };
  adapter.props.uniqueValue = false;
  state.controlledInput = '';
  input.value = 'a,b';
  f.input({ target: input } as unknown as Event);
  state.controlledInput = 'a,b';
  flush();
  f.blur({} as FocusEvent);
  flush();
  assert.equal(state.input, '');
  f.focus({} as FocusEvent);
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['a', 'b']);
  assert.equal(events.filter(([type]) => type === 'change').length, 1);
});

test('editing preset delimited input waits for an explicit commit', () => {
  for (const controlled of [false, true]) {
    const { adapter, input, state, f, flush } = tags();
    adapter.props.delimiter = ',';
    if (controlled) state.controlledInput = 'a,b';
    else state.input = 'a,b';
    input.value = 'a,bc';
    f.input({ target: input } as unknown as Event);
    if (controlled) state.controlledInput = 'a,bc';
    flush();
    assert.deepEqual(state.inner, []);
    assert.equal(input.value, 'a,bc');
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'bc']);
  }
});

test('a controlled replacement becomes the baseline for the next delimited edit', () => {
  const { adapter, input, state, f, flush, events } = tags();
  adapter.props.delimiter = ',';
  state.controlledInput = '';
  input.value = 'x';
  f.input({ target: input } as unknown as Event);
  state.controlledInput = 'x';
  flush();
  state.controlledInput = 'a,b';
  f.syncInput();
  assert.equal(input.value, 'a,b');
  input.value = 'a,bc';
  f.input({ target: input } as unknown as Event);
  state.controlledInput = state.input;
  flush();
  assert.deepEqual(state.inner, []);
  assert.equal(input.value, 'a,bc');
  f.keydown(key('Enter'));
  assert.deepEqual(state.inner, ['a', 'bc']);
  assert.equal(events.filter(([type]) => type === 'change').length, 1);
});

test('a replacement draft keeps only commitments still present in the new model', () => {
  for (const [draft, model, expected] of [
    ['a,c', [], ['a', 'c']],
    ['c,b', [], ['c', 'b']],
    ['a,c', ['a'], ['a', 'c']],
    ['c,b', ['a'], ['a', 'c', 'b']],
  ] as [string, string[], string[]][]) {
    const { adapter, input, state, f, flush } = tags();
    adapter.props.delimiter = ',';
    adapter.props.retainInputValue = true;
    adapter.props.uniqueValue = false;
    state.controlled = [];
    state.controlledInput = '';
    input.value = 'a,b';
    f.input({ target: input } as unknown as Event);
    state.controlled = state.inner;
    state.controlledInput = 'a,b';
    flush();
    state.controlled = model;
    state.controlledInput = draft;
    f.syncInput();
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, expected);
  }
});

test('switching delimiters reparses the current draft before ordinary typing', () => {
  for (const delimiter of [';', /;/]) {
    const { adapter, input, state, f, flush } = tags();
    adapter.props.delimiter = ',';
    input.value = 'a;b';
    f.input({ target: input } as unknown as Event);
    flush();
    adapter.props.delimiter = delimiter;
    input.value = 'a;bc';
    f.input({ target: input } as unknown as Event);
    flush();
    assert.equal(input.value, 'a;bc');
    assert.deepEqual(state.inner, []);
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'bc']);
  }
});

test('equivalent inline regexes preserve removed fields in a retained draft', () => {
  const { f, adapter, state, input, flush } = tags();
  adapter.props.retainInputValue = true;
  adapter.props.uniqueValue = false;
  adapter.props.delimiter = /,/;
  input.value = 'a,b';
  f.input({ target: input } as unknown as Event);
  flush();
  f.remove('a', 0, new Event('click'));
  assert.deepEqual(state.inner, ['b']);
  adapter.props.delimiter = /,/;
  f.syncInput();
  input.value = 'a,b,c';
  f.input({ target: input } as unknown as Event);
  flush();
  assert.deepEqual(state.inner, ['b', 'c']);
});

test('sticky delimiters find separators anywhere without emitting captured text', () => {
  for (const delimiter of [/,/y, /(,)/gy, /(,)/g]) {
    const { f, adapter, state, input, flush } = tags();
    adapter.props.retainInputValue = true;
    adapter.props.uniqueValue = false;
    adapter.props.delimiter = delimiter;
    delimiter.lastIndex = 2;
    input.value = 'a,b';
    f.input({ target: input } as unknown as Event);
    flush();
    assert.deepEqual(state.inner, ['a', 'b']);
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'b']);
    assert.equal(delimiter.lastIndex, 2);
  }
});

test('zero-width matches at the draft boundaries do not create a batch', () => {
  const { f, adapter, state, input } = tags();
  adapter.props.delimiter = /^|$/y;
  input.value = 'a';
  f.input({ target: input } as unknown as Event);
  assert.deepEqual(state.inner, []);
  assert.equal(state.input, 'a');
});

test('late controlled acceptance confirms only newly accepted occurrences', () => {
  for (const accepted of [
    ['a', 'b', 'a'],
    ['a', 'b'],
  ]) {
    const { f, adapter, state, input, flush, events } = tags();
    adapter.props.delimiter = ',';
    adapter.props.retainInputValue = true;
    adapter.props.uniqueValue = false;
    state.controlled = ['a'];
    input.value = 'b,a';
    f.input({ target: input } as unknown as Event);
    flush();
    state.controlled = accepted;
    f.syncValue(accepted);
    f.keydown(key('Enter'));
    assert.deepEqual(state.inner, ['a', 'b', 'a']);
    assert.equal(
      events.filter(([name]) => name === 'change').length,
      accepted.length === 3 ? 1 : 2,
    );
  }
});

test('partial paste checks regex context on both sides of the inserted text', () => {
  for (const [before, after, end, delimiter] of [
    ['foo\\', 'foo\\,bar', 8, /(?<!\\),/y],
    ['footail', 'foo,bartail', 7, /,(?!bartail)/],
  ] as [string, string, number, RegExp][]) {
    const { f, adapter, state, input } = tags();
    adapter.props.delimiter = delimiter;
    input.value = before;
    f.input({ target: input } as unknown as Event);
    input.value = after;
    Object.assign(input, { selectionEnd: end });
    f.input({ target: input, inputType: 'insertFromPaste', data: ',bar' } as unknown as InputEvent);
    assert.deepEqual(state.inner, []);
    assert.equal(state.input, after);
  }
});

for (const delayTags of [false, true]) {
  for (const delayInput of [false, true]) {
    test(`retained controlled draft accepts tags once (delayTags=${delayTags}, delayInput=${delayInput})`, () => {
      const { f, adapter, state, input, flush, events } = tags();
      adapter.props.delimiter = ',';
      adapter.props.retainInputValue = true;
      adapter.props.uniqueValue = false;
      state.controlled = [];
      state.controlledInput = '';
      input.value = 'a,b';
      f.input({ target: input } as unknown as Event);
      const acceptTags = () => {
        state.controlled = state.inner;
        f.syncValue(state.controlled);
      };
      const acceptInput = () => {
        state.controlledInput = state.input;
        f.syncInput();
      };
      if (!delayTags) acceptTags();
      if (!delayInput) acceptInput();
      flush();
      if (delayInput) acceptInput();
      if (delayTags) acceptTags();
      assert.equal(input.value, 'a,b');
      f.keydown(key('Enter'));
      assert.deepEqual(state.inner, ['a', 'b']);
      assert.equal(events.filter(([name]) => name === 'change').length, 1);
    });
  }
}
