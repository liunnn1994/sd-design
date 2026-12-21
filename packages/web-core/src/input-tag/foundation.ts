import type { TagData, TagDataInfo } from './types.js';

import { isNull, isObject, isUndefined } from '../_utils/is.js';
import { Backspace, Enter } from '../_utils/keycode.js';
import { isReadonlyModificationKey } from '../text-input/readonly.js';

function splitTags(
  value: string,
  delimiter: string | RegExp,
  pasted: string | null,
  pasteEnd: number,
) {
  if (typeof delimiter === 'string')
    return { parts: value.split(delimiter), pastedSeparator: pasted?.includes(delimiter) };
  const pasteStart = pasteEnd - (pasted?.length ?? 0);
  let pastedSeparator = false;
  // String.split would insert capture groups as extra tags.
  // Scan every position even for sticky separators, without mutating the caller's lastIndex.
  const pattern = new RegExp(delimiter.source, `${delimiter.flags.replace(/[gy]/g, '')}g`);
  const parts: string[] = [];
  let start = 0;
  for (const match of value.matchAll(pattern)) {
    if (!match[0] && (match.index === start || match.index === value.length)) continue;
    // Lookarounds must see text outside the pasted range.
    if (pasted && match.index >= pasteStart && match.index + match[0].length <= pasteEnd)
      pastedSeparator = true;
    parts.push(value.slice(start, match.index));
    start = match.index + match[0].length;
  }
  parts.push(value.slice(start));
  return { parts, pastedSeparator };
}

export function getRetainedTagInput(value: boolean | { create?: boolean; blur?: boolean }) {
  return isObject(value)
    ? { create: false, blur: false, ...value }
    : { create: value, blur: value };
}

export function getVisibleTagCount(max: number | 'responsive', count: number) {
  return typeof max === 'number' && max > 0 ? Math.min(max, count) : count;
}

export function getDisplayTags<P>(data: TagDataInfo<P>[], visible: number): TagDataInfo<P>[] {
  const tags = data.slice(0, visible);
  const hidden = Math.max(data.length - visible, 0);
  if (!hidden) return tags;
  const raw = { value: '__sd__more', label: `+${hidden}`, closable: false };
  return tags.concat({ raw, ...raw });
}

export function createInputTag<P extends { closable?: boolean }>(adapter: {
  readonly props: {
    readonly: boolean | string;
    uniqueValue: boolean;
    max?: number | undefined;
    delimiter?: string | RegExp | undefined;
    createTag?: ((text: string) => string | number | TagData<P>) | undefined;
    fieldNames?: { value?: string } | undefined;
    retainInputValue: boolean | { create?: boolean; blur?: boolean };
  };
  readonly disabled: boolean;
  readonly value: Array<string | number | TagData<P>>;
  readonly inputValue: string;
  readonly data: TagDataInfo<P>[];
  readonly renderedTagCount: number;
  readonly replacingInput: boolean;
  readonly input: HTMLInputElement | undefined;
  composition: boolean;
  compositionValue: string;
  focused: boolean;
  setInner(value: Array<string | number | TagData<P>>): void;
  setInput(value: string): void;
  afterRender(callback: () => void): void;
  onInputUpdate(value: string): void;
  onInputChange(value: string, event: Event): void;
  onUpdate(value: Array<string | number | TagData<P>>): void;
  onChange(value: Array<string | number | TagData<P>>, event: Event): void;
  onFormChange(event: Event): void;
  onRemove(value: string | number, event: Event): void;
  onClear(event: MouseEvent): void;
  onPressEnter(value: string, event: KeyboardEvent): void;
  onFocus(event: FocusEvent): void;
  onBlur(event: FocusEvent): void;
  showReadonlyTip(): void;
}) {
  let fields: {
    text: string;
    committedKey?: string | number;
    pending?: { key: string | number; occurrence: number };
  }[] = [];
  let fieldsDelimiter: string | RegExp | undefined;
  let fieldsValue = '';
  let pendingDraft: { previousValue: string; value: string; fields: typeof fields } | undefined;
  function draftParts(value: string, pasted: string | null = null) {
    const { delimiter } = adapter.props;
    if (!delimiter) return { parts: [{ text: value }], separated: false };

    // Carry field state across each edit, including insertions and deletions.
    fieldsValue = value;
    fieldsDelimiter = delimiter;
    const { parts, pastedSeparator } = splitTags(
      value,
      delimiter,
      pasted,
      pasted ? (adapter.input?.selectionEnd ?? value.length) : 0,
    );
    let first = 0;
    while (first < parts.length && parts[first] === fields[first]?.text) first++;
    let end = parts.length;
    let oldEnd = fields.length;
    while (end > first && oldEnd > first && parts[end - 1] === fields[oldEnd - 1].text) {
      end--;
      oldEnd--;
    }
    // A replacement can span a separator without increasing the field count.
    const separated =
      pastedSeparator || end - first > 1 || parts.length > Math.max(1, fields.length);
    fields = fields.slice(0, first).concat(
      parts.slice(first, end).map((text) => ({ text })),
      fields.slice(oldEnd),
    );
    confirmPending();
    return { parts: fields.filter((field) => field.committedKey === undefined), separated };
  }
  function updateInput(value: string, event: Event) {
    adapter.setInput(value);
    if (!value && !adapter.inputValue) fields = [];
    adapter.onInputUpdate(value);
    adapter.onInputChange(value, event);
  }
  function tagCounts() {
    const counts = new Map<string | number, number>();
    for (const { value } of adapter.data) counts.set(value, (counts.get(value) ?? 0) + 1);
    return counts;
  }
  function confirmPending() {
    if (!fields.some((part) => part.pending)) return;
    const counts = tagCounts();
    for (const part of fields) {
      const request = part.pending;
      // A parent can accept a request several renders later. Until then it remains retryable.
      if (request && (counts.get(request.key) ?? 0) >= request.occurrence) {
        part.committedKey = request.key;
        delete part.pending;
      }
    }
  }
  function reconcileCommitted(parts: typeof fields) {
    // Each accepted occurrence can account for only one retained field.
    const counts = tagCounts();
    for (const part of parts) {
      const key = part.committedKey;
      if (key === undefined) continue;
      const count = counts.get(key) ?? 0;
      if (count > 0) counts.set(key, count - 1);
      else delete part.committedKey;
    }
  }
  function sameDelimiter(delimiter: string | RegExp) {
    return (
      fieldsDelimiter === delimiter ||
      (typeof fieldsDelimiter === 'object' &&
        typeof delimiter === 'object' &&
        fieldsDelimiter.source === delimiter.source &&
        fieldsDelimiter.flags === delimiter.flags)
    );
  }
  function syncDraft(value: string) {
    const { delimiter } = adapter.props;
    const ruleChanged = !delimiter || !sameDelimiter(delimiter);
    if (ruleChanged) pendingDraft = undefined;
    else if (pendingDraft && value !== pendingDraft.previousValue) {
      if (value === pendingDraft.value) fields = pendingDraft.fields;
      pendingDraft = undefined;
    }
    if (!value || !delimiter) fields = [];
    else if (!fields.length || fieldsValue !== value || ruleChanged) {
      draftParts(value);
      if (fields.some((part) => part.committedKey !== undefined)) reconcileCommitted(fields);
    }
  }
  function restoreInput() {
    syncDraft(adapter.inputValue);
    if (adapter.input && adapter.inputValue !== adapter.input.value)
      adapter.input.value = adapter.inputValue;
  }
  function handleInput(value: string, event: Event) {
    const previousValue = adapter.inputValue;
    syncDraft(previousValue);
    pendingDraft = undefined;
    const previousFields = fields;
    inputDraft(value, event);
    const requestedFields = fields;
    adapter.afterRender(() => {
      if (value !== previousValue && adapter.inputValue === previousValue) {
        // Tags and draft can be accepted in separate renders. Keep the request while showing the old draft.
        if (requestedFields.some((part) => part.pending || part.committedKey !== undefined))
          pendingDraft = { previousValue, value, fields: requestedFields };
        fields = previousFields;
        fieldsValue = previousValue;
      }
      restoreInput();
    });
  }
  function update(value: Array<string | number | TagData<P>>, event: Event) {
    adapter.setInner(value);
    adapter.onUpdate(value);
    adapter.onChange(value, event);
    adapter.onFormChange(event);
  }
  function closable(item: TagDataInfo<P>) {
    return (
      !adapter.disabled &&
      !adapter.props.readonly &&
      Boolean(item.tagProps?.closable ?? item.closable)
    );
  }
  function remove(value: string | number, index: number, event: Event) {
    const item = adapter.data[index];
    if (!item || !closable(item)) return;
    update(
      adapter.value?.filter((_, itemIndex) => itemIndex !== index),
      event,
    );
    adapter.onRemove(value, event);
  }
  function createTag(text: string) {
    const tag = adapter.props.createTag ? adapter.props.createTag(text) : text;
    const key = isObject(tag)
      ? (tag[adapter.props.fieldNames?.value ?? 'value'] as string | number)
      : tag;
    return { tag, key };
  }
  function createBatch(parts: typeof fields, event: Event) {
    const { max, uniqueValue } = adapter.props;
    const counts = tagCounts();
    const tags: typeof adapter.value = [];
    for (const part of parts) {
      if (max !== undefined && adapter.value.length + tags.length >= max) break;
      const text = adapter.props.delimiter ? part.text.trim() : part.text;
      if (!text) continue;
      const { tag, key } = createTag(text);
      const count = counts.get(key) ?? 0;
      if (uniqueValue && count) continue;
      part.pending = { key, occurrence: count + 1 };
      counts.set(key, count + 1);
      tags.push(tag);
    }

    if (!tags.length) return false;
    update(adapter.value.concat(tags), event);
    if (adapter.props.delimiter && getRetainedTagInput(adapter.props.retainInputValue).create) {
      adapter.afterRender(confirmPending);
    }
    return true;
  }
  function inputDraft(value: string, event: Event) {
    if (adapter.props.delimiter && !adapter.disabled && !adapter.props.readonly) {
      const { inputType, data } = event as InputEvent;
      const pasted = inputType === 'insertFromPaste' ? data : null;
      if (pasted === value) fields = [];
      const { parts, separated } = draftParts(value, pasted);
      if (separated) {
        if (createBatch(parts, event)) {
          updateInput(
            getRetainedTagInput(adapter.props.retainInputValue).create ? value : '',
            event,
          );
          return;
        }
      }
    }
    updateInput(value, event);
  }
  function pressEnter(event: KeyboardEvent) {
    if (!adapter.inputValue) return;
    event.preventDefault();
    const { parts } = draftParts(adapter.inputValue);
    const created = createBatch(parts, event);
    adapter.onPressEnter(adapter.inputValue, event);
    if (created && !getRetainedTagInput(adapter.props.retainInputValue).create)
      updateInput('', event);
  }
  return {
    closable,
    remove,
    syncValue(value: unknown) {
      if (isUndefined(value) || isNull(value)) adapter.setInner([]);
      else confirmPending();
    },
    input(event: Event) {
      if (!adapter.composition) {
        handleInput((event.target as HTMLInputElement).value, event);
      }
    },
    composition(event: CompositionEvent) {
      const { value } = event.target as HTMLInputElement;
      if (event.type === 'compositionend') {
        adapter.composition = false;
        adapter.compositionValue = '';
        handleInput(value, event);
      } else {
        adapter.composition = true;
        adapter.compositionValue = adapter.inputValue + (event.data ?? '');
      }
    },
    mousedown(event: MouseEvent) {
      if (adapter.input && event.target !== adapter.input) {
        event.preventDefault();
        adapter.input.focus();
      }
    },
    clear(event: MouseEvent) {
      update([], event);
      adapter.onClear(event);
    },
    focus(event: FocusEvent) {
      adapter.focused = true;
      adapter.onFocus(event);
    },
    blur(event: FocusEvent) {
      adapter.focused = false;
      if (
        !adapter.replacingInput &&
        !getRetainedTagInput(adapter.props.retainInputValue).blur &&
        adapter.inputValue
      )
        updateInput('', event);
      adapter.onBlur(event);
    },
    keydown(event: KeyboardEvent) {
      if (adapter.props.readonly && !adapter.disabled && isReadonlyModificationKey(event))
        adapter.showReadonlyTip();
      if (adapter.disabled || adapter.props.readonly) return;
      const key = event.key || event.code;
      if (!adapter.composition && adapter.inputValue && key === Enter.key) pressEnter(event);
      if (
        !adapter.composition &&
        adapter.renderedTagCount &&
        !adapter.inputValue &&
        key === Backspace.key
      ) {
        for (let index = adapter.data.length - 1; index >= 0; index--) {
          if (closable(adapter.data[index])) {
            remove(adapter.data[index].value, index, event);
            break;
          }
        }
      }
    },
    syncInput() {
      if (!adapter.composition) restoreInput();
    },
    attachInput() {
      if (adapter.input) adapter.input.value = adapter.inputValue;
    },
  };
}
