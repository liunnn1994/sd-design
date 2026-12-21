import NP from 'number-precision';

import { isNull, isObject, isString } from '../_utils/is.js';
import { KEYBOARD_KEY } from '../_utils/keyboard.js';

export interface RateOptions {
  count: number;
  grading: boolean;
  highlightSelectedOnly?: boolean | undefined;
  getLabelText?: ((value: number) => string) | undefined;
  allowHalf: boolean;
  precision?: number | undefined;
  showScore?: boolean | undefined;
  scoreTemplate?: string | undefined;
  showText?: boolean | undefined;
  texts?: string[] | undefined;
  readonly: boolean | string;
  modelValue?: number | undefined;
  color?: string | Record<string, string> | undefined;
}
export interface RateAdapter {
  readonly options: RateOptions;
  readonly inner: number;
  readonly value: number;
  readonly display: number;
  readonly indices: undefined[];
  readonly colors: (string | undefined)[] | undefined;
  readonly hover: number;
  readonly animation: boolean;
  isDisabled(): boolean;
  isFormDisabled(): boolean;
  allowClear(): boolean | undefined;
  setInner(value: number): void;
  setHover(value: number): void;
  setAnimation(value: boolean): void;
  onUpdate(value: number): void;
  onChange(value: number): void;
  onHover(value: number): void;
  onFormChange(): void;
}
export function createRateFoundation(adapter: RateAdapter) {
  const getValue = () => adapter.options.modelValue ?? adapter.inner;
  const getIndices = (): undefined[] => [
    ...Array(adapter.options.grading ? 5 : adapter.options.count),
  ];
  function syncModel(value: number | null | undefined) {
    if (value === undefined || isNull(value)) adapter.setInner(0);
  }
  function selectedStep() {
    return Math.round(NP.times(adapter.value, getParts()));
  }
  function getDisplay() {
    return adapter.hover || selectedStep() / getParts();
  }
  function getParts() {
    const { precision, allowHalf } = adapter.options;
    if (precision === undefined) return allowHalf ? 2 : 1;
    const parts = Math.round(1 / precision);
    return parts >= 1 && parts <= 100 && precision === 1 / parts ? parts : 1;
  }
  function getText() {
    const { showScore, scoreTemplate, showText, texts } = adapter.options;
    if (showScore)
      return (scoreTemplate ?? '{value}').replace(/\{\s*value\s*\}/, String(adapter.display));
    return showText ? texts?.[Math.ceil(adapter.display) - 1] : undefined;
  }
  function getSelection(index: number, segment: boolean | number) {
    const parts = getParts();
    const position = typeof segment === 'number' ? segment : segment && parts === 2 ? 1 : parts;
    return (index * parts + position) / parts;
  }
  function isPartial(index: number) {
    return index < adapter.display && adapter.display < index + 1;
  }
  function getSegments(index: number) {
    const parts = getParts();
    if (parts <= 2) return [];
    return Array.from({ length: parts }, (_, i) => ({
      position: i + 1,
      style: { left: `${(100 * i) / parts}%`, width: `${100 / parts}%` },
      aria: getAriaProps(index, i + 1),
    }));
  }
  function getColors() {
    if (isString(adapter.options.color))
      return adapter.indices.map(() => adapter.options.color as string);
    if (isObject(adapter.options.color)) {
      const sortedKeys = Object.keys(adapter.options.color)
        .map((key) => Number(key))
        .sort((a, b) => b - a);
      let threshold = sortedKeys.pop() ?? adapter.indices.length;
      return adapter.indices.map((_, index) => {
        if (index + 1 > threshold) threshold = sortedKeys.pop() ?? threshold;
        return (adapter.options.color as Record<string, string>)[String(threshold)];
      });
    }
    return undefined;
  }
  function resetHover() {
    if (adapter.hover) {
      adapter.setHover(0);
      adapter.onHover(0);
    }
  }
  function mouseEnter(index: number, isHalf: boolean | number) {
    const nextHoverIndex = getSelection(index, isHalf);
    if (nextHoverIndex !== adapter.hover) {
      adapter.setHover(nextHoverIndex);
      adapter.onHover(nextHoverIndex);
    }
  }
  function click(index: number, isHalf: boolean | number) {
    const nextValue = getSelection(index, isHalf);
    adapter.setAnimation(!adapter.options.highlightSelectedOnly);
    if (nextValue !== adapter.value) {
      adapter.setInner(nextValue);
      adapter.onUpdate(nextValue);
      adapter.onChange(nextValue);
      adapter.onFormChange();
    } else if (adapter.allowClear()) {
      adapter.setInner(0);
      adapter.onUpdate(0);
      adapter.onChange(0);
      adapter.onFormChange();
    }
  }
  function animationEnd(index: number) {
    if (adapter.animation && index + 1 >= adapter.value - 1) adapter.setAnimation(false);
  }
  function keydown(event: { key: string; preventDefault(): void }) {
    if (adapter.isDisabled()) return;
    const parts = getParts();
    let next = adapter.value;
    if (event.key === KEYBOARD_KEY.ARROW_RIGHT || event.key === KEYBOARD_KEY.ARROW_UP) {
      next = (selectedStep() + 1) / parts;
    } else if (event.key === KEYBOARD_KEY.ARROW_LEFT || event.key === KEYBOARD_KEY.ARROW_DOWN) {
      next = (selectedStep() - 1) / parts;
    } else if (event.key === KEYBOARD_KEY.HOME) {
      next = 0;
    } else if (event.key === KEYBOARD_KEY.END) {
      next = adapter.indices.length;
    } else {
      return;
    }
    event.preventDefault();
    next = Math.max(0, Math.min(next, adapter.indices.length));
    if (next !== adapter.value) {
      adapter.setInner(next);
      adapter.onUpdate(next);
      adapter.onChange(next);
      adapter.onFormChange();
    }
  }
  function getAriaProps(index: number, isHalf: boolean | number = false) {
    const value = getSelection(index, isHalf);
    return {
      'role': 'radio',
      'aria-label': adapter.options.getLabelText?.(value) ?? String(value),
      'aria-checked': value === selectedStep() / getParts(),
      'aria-setsize': adapter.indices.length * getParts(),
      'aria-posinset': Math.round(value * getParts()),
    };
  }
  function isFull(index: number) {
    return adapter.options.highlightSelectedOnly
      ? index + 1 === adapter.display
      : index + 1 <= adapter.display;
  }
  function getCharacterColor(index: number, isHalf: boolean) {
    // 按每个字符自身的 index 取 customColor（per-index 阈值色表），
    // 而非 parsedDisplayIndex（会让所有已填充字符都染上最后一档的颜色）。
    if (adapter.colors && ((isHalf && isPartial(index)) || (!isHalf && isFull(index)))) {
      return { color: adapter.colors[index] };
    }
    return undefined;
  }
  function syncDisabled(disabled: boolean) {
    if (disabled) resetHover();
  }
  function getInteractionMode() {
    if (!adapter.isDisabled()) return 'edit';
    if (adapter.options.readonly && !adapter.isFormDisabled()) return 'readonly-tip';
    return 'none';
  }
  const getInteractionProps = (index: number, isHalf: boolean) =>
    getParts() === 2 ? getAriaProps(index, isHalf) : {};
  const getGradingFace = (index: number) =>
    index > adapter.display
      ? 'inactive-meh'
      : adapter.display <= 2
        ? 'frown'
        : adapter.display <= 3
          ? 'meh'
          : 'smile';
  return {
    getValue,
    getIndices,
    syncModel,
    getDisplay,
    getParts,
    getSegments,
    getText,
    isPartial,
    getColors,
    resetHover,
    mouseEnter,
    click,
    animationEnd,
    keydown,
    getAriaProps,
    isFull,
    getCharacterColor,
    syncDisabled,
    getInteractionMode,
    getInteractionProps,
    getGradingFace,
  };
}
