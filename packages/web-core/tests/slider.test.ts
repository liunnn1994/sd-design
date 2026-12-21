import assert from 'node:assert/strict';
import { test } from 'node:test';

import type { SliderOptions, SliderValue } from '../src/slider/types.ts';

import {
  getSliderInitialValues,
  getOffsetPercent,
  getPositionStyle,
  getSliderBarStyle,
  getSliderValueByCoords,
  getSliderTicks,
  getSliderMarks,
  getSliderInputValue,
} from '../dist/slider/data.js';
import { createSliderDragFoundation } from '../dist/slider/drag.js';
import { createSliderFoundation } from '../dist/slider/foundation.js';

function setup(patch: Partial<SliderOptions> = {}, initial: SliderValue = 20) {
  const options: SliderOptions = {
    range: false,
    min: 0,
    max: 100,
    step: 10,
    direction: 'horizontal',
    ...patch,
  };
  let [start, end] = getSliderInitialValues(options.modelValue, initial);
  let disabled = false;
  let measurements = 0;
  let onUpdate: (() => void) | undefined;
  const events: [string, SliderValue?][] = [];
  const foundation = createSliderFoundation({
    get options() {
      return options;
    },
    get start() {
      return start;
    },
    get end() {
      return end;
    },
    get display() {
      return foundation.getValue();
    },
    rect: { left: 10, top: 20, width: 200, height: 400 },
    isDisabled: () => disabled,
    setStart: (value) => {
      start = value;
    },
    setEnd: (value) => {
      end = value;
    },
    measure: () => {
      measurements++;
    },
    onUpdate: (value) => {
      events.push(['update', value]);
      onUpdate?.();
    },
    onChange: (value) => events.push(['change', value]),
    onFormChange: () => events.push(['form']),
  });
  const key = (which: 'start' | 'end', key: string) => {
    let prevented = false;
    foundation.keydown(which, {
      key,
      preventDefault: () => {
        prevented = true;
      },
    });
    return prevented;
  };
  return {
    options,
    foundation,
    events,
    key,
    setDisabled: (value: boolean) => {
      disabled = value;
    },
    setOnUpdate: (callback: () => void) => {
      onUpdate = callback;
    },
    measurements: () => measurements,
  };
}

test('Slider large steps and range input and drag crossing constraints', () => {
  const { foundation, key } = setup({ range: true, disableSwap: true, shiftStep: 20 }, [20, 80]);
  key('start', 'PageUp');
  assert.deepEqual(foundation.getValue(), [40, 80]);
  foundation.endMoving(10, 20);
  assert.deepEqual(foundation.getValue(), [40, 40]);
  foundation.startChange(90);
  assert.deepEqual(foundation.getValue(), [40, 40]);
  foundation.endChange(10);
  assert.deepEqual(foundation.getValue(), [40, 40]);
});

test('Slider initial and displayed values preserve controlled tuple identity and scalar/array mode rules', () => {
  assert.deepEqual(getSliderInitialValues(undefined, 0), [0, 0]);
  assert.deepEqual(getSliderInitialValues([70, 20], 0), [70, 20]);
  const state = setup({ min: -100 }, -50);
  assert.deepEqual(state.foundation.getValue(), [-100, -50]);
  state.options.modelValue = [25, 75];
  assert.deepEqual(state.foundation.getValue(), [-100, 25]);
  state.options.range = true;
  assert.equal(state.foundation.getValue(), state.options.modelValue);
  state.foundation.syncModel(undefined);
  state.options.modelValue = undefined;
  assert.deepEqual(state.foundation.getValue(), [0, -100]);
});

test('Slider coordinates preserve negative minimum, vertical inversion, decimal steps and edge clamping', () => {
  const rect = { left: 10, top: 20, width: 200, height: 400 };
  const horizontal = { min: -100, max: 100, step: 10, direction: 'horizontal' as const };
  assert.equal(getSliderValueByCoords(60, 0, rect, horizontal), -50);
  assert.equal(getSliderValueByCoords(-10, 0, rect, horizontal), -100);
  assert.equal(getSliderValueByCoords(999, 0, rect, { ...horizontal, min: 0, max: 95 }), 95);
  assert.equal(getSliderValueByCoords(0, 120, rect, { ...horizontal, direction: 'vertical' }), 50);
  assert.equal(
    getSliderValueByCoords(110, 0, rect, { ...horizontal, min: 0.1, max: 1.1, step: 0.2 }),
    0.7,
  );
  assert.equal(getSliderValueByCoords(1, 2, undefined, horizontal), 0);
});

test('Slider styles, marks and ticks retain offsets, source ordering and interior/active boundaries', () => {
  assert.equal(getOffsetPercent(-200, [-100, 100]), '0%');
  assert.equal(getOffsetPercent(200, [-100, 100]), '100%');
  assert.deepEqual(getPositionStyle('25%', 'vertical'), { bottom: '25%' });
  assert.deepEqual(getSliderBarStyle([50, -50], { min: -100, max: 100, direction: 'horizontal' }), {
    left: '25%',
    right: '25%',
  });
  assert.deepEqual(getSliderTicks([0.2, 0.4], 0, 0.5, 0.1), [
    { key: 0.1, isActive: false },
    { key: 0.2, isActive: true },
    { key: 0.30000000000000004, isActive: true },
    { key: 0.4, isActive: true },
  ]);
  assert.deepEqual(getSliderMarks({ 50: 'mid', '-50': 'negative' }, [-100, 0]), [
    { key: 50, content: 'mid', isActive: false },
    { key: -50, content: 'negative', isActive: true },
  ]);
});

test('Slider input conversion preserves nil and decimal string behavior', () => {
  assert.equal(getSliderInputValue(undefined), undefined);
  assert.equal(getSliderInputValue(null), undefined);
  assert.equal(getSliderInputValue('1.25'), 1.25);
  assert.equal(getSliderInputValue(''), 0);
});

test('Slider rejected controlled updates always step from the displayed value', () => {
  const state = setup({ modelValue: 20 });
  state.key('end', 'ArrowRight');
  state.key('end', 'ArrowRight');
  assert.deepEqual(
    state.events.filter(([name]) => name === 'change'),
    [
      ['change', 30],
      ['change', 30],
    ],
  );
  assert.deepEqual(state.foundation.getValue(), [0, 20]);
  const range = setup({ range: true, modelValue: [20, 60] });
  range.key('start', 'ArrowRight');
  range.key('end', 'ArrowRight');
  assert.deepEqual(
    range.events.filter(([name]) => name === 'change'),
    [
      ['change', [30, 60]],
      ['change', [20, 70]],
    ],
  );
});

test('Slider keyboard applies exact decimal limits, ignores unsupported keys and blocks disabled input', () => {
  const state = setup({ range: true, min: 0, max: 1, step: 0.2 }, [0, 0.3]);
  assert.equal(state.key('start', 'End'), true);
  assert.deepEqual(state.foundation.getValue(), [0.1, 0.3]);
  assert.equal(state.key('end', 'Escape'), false);
  state.setDisabled(true);
  assert.equal(state.key('end', 'ArrowRight'), false);
  assert.equal(state.events.length, 3);
});

test('Slider keyboard keeps coincident range endpoints within both limits', () => {
  for (const [value, handle, direction] of [
    [0, 'start', 'ArrowLeft'],
    [100, 'end', 'ArrowRight'],
  ] as const) {
    const state = setup({ range: true }, [value, value]);
    assert.equal(state.key(handle, direction), true);
    assert.deepEqual(state.foundation.getValue(), [value, value]);
    assert.deepEqual(
      state.events.filter(([event]) => event === 'change'),
      [['change', [value, value]]],
    );
  }
});

test('Slider range input sorts crossings while coordinate dragging preserves crossing payloads', () => {
  const state = setup({ range: true }, [20, 60]);
  state.foundation.startChange(80);
  assert.deepEqual(state.foundation.getValue(), [60, 80]);
  state.foundation.endChange(10);
  assert.deepEqual(state.foundation.getValue(), [10, 60]);
  state.foundation.startMoving(190, 0);
  assert.deepEqual(state.foundation.getValue(), [90, 60]);
  state.foundation.endChange(undefined);
  assert.deepEqual(state.foundation.getValue(), [0, 90]);
});

test('Slider track clicks measure fresh geometry and choose the nearest handle, with ties selecting the end', () => {
  const state = setup({ range: true }, [20, 80]);
  state.foundation.click({ clientX: 70, clientY: 0 });
  assert.deepEqual(state.foundation.getValue(), [30, 80]);
  state.foundation.click({ clientX: 130, clientY: 0 });
  assert.deepEqual(state.foundation.getValue(), [30, 60]);
  state.setDisabled(true);
  state.foundation.click({ clientX: 10, clientY: 0 });
  assert.equal(state.measurements(), 2);
  const tie = setup({ range: true }, [20, 80]);
  tie.foundation.click({ clientX: 110, clientY: 0 });
  assert.deepEqual(tie.foundation.getValue(), [20, 50]);
});

test('Slider range publication preserves fresh arrays and re-reads local values after synchronous listeners', () => {
  const state = setup({ range: true }, [20, 60]);
  state.setOnUpdate(() => state.foundation.syncModel([77, 88]));
  state.foundation.endChange(70);
  assert.deepEqual(state.events, [['update', [20, 70]], ['change', [77, 88]], ['form']]);
  assert.notEqual(state.events[0][1], state.events[1][1]);
});

test('Slider drag listens for pointer input and cleans up on cancellation, disable and disposal', () => {
  const ownerDocument = new EventTarget();
  const target = Object.assign(new EventTarget(), { ownerDocument, isConnected: true });
  let disabled = false;
  const events: unknown[][] = [];
  const drag = createSliderDragFoundation({
    isDisabled: () => disabled,
    setDragging: (value) => events.push(['drag', value]),
    onStart: () => events.push(['start']),
    onMove: (x, y) => events.push(['move', x, y]),
    onEnd: () => events.push(['end']),
  });
  const handle = target as unknown as HTMLElement;
  const pointer = (type: string, init = {}) =>
    Object.assign(
      new Event(type, { cancelable: true }),
      { button: 0, pointerId: 1 },
      init,
    ) as PointerEvent;
  const mouse = pointer('pointermove', { clientX: 10, clientY: 20 });
  const down = pointer('pointerdown');
  drag.start(down, handle);
  assert.equal(down.defaultPrevented, true);
  const other = { pointerId: 2 };
  drag.start(pointer('pointerdown', other), handle);
  target.dispatchEvent(pointer('pointermove', { ...other, clientX: 50 }));
  target.dispatchEvent(pointer('pointerup', other));
  target.dispatchEvent(mouse);
  target.dispatchEvent(pointer('pointerup'));
  target.dispatchEvent(mouse);
  assert.deepEqual(events, [['drag', true], ['start'], ['move', 10, 20], ['drag', false], ['end']]);
  events.length = 0;
  drag.start(pointer('pointerdown'), handle);
  target.dispatchEvent(pointer('pointermove', { clientX: 30, clientY: 40, pointerType: 'touch' }));
  target.dispatchEvent(pointer('pointercancel'));
  target.dispatchEvent(mouse);
  assert.deepEqual(events, [['drag', true], ['start'], ['move', 30, 40], ['drag', false], ['end']]);
  events.length = 0;
  drag.start(pointer('pointerdown'), handle);
  target.isConnected = false;
  ownerDocument.dispatchEvent(pointer('lostpointercapture'));
  target.dispatchEvent(mouse);
  assert.deepEqual(events, [['drag', true], ['start'], ['drag', false], ['end']]);
  events.length = 0;
  target.isConnected = true;
  drag.start(pointer('pointerdown'), handle);
  drag.cleanup();
  target.dispatchEvent(mouse);
  disabled = true;
  const disabledDown = pointer('pointerdown');
  drag.start(disabledDown, handle);
  assert.equal(disabledDown.defaultPrevented, false);
  assert.deepEqual(events, [['drag', true], ['start'], ['drag', false]]);
});

test('overlapping locked handles separate towards the track click', () => {
  const { foundation, events } = setup({ range: true, disableSwap: true }, [20, 60]);
  foundation.startMoving(190, 20);
  assert.deepEqual(foundation.getValue(), [60, 60]);
  foundation.click({ clientX: 50, clientY: 20 });
  assert.deepEqual(events.at(-2), ['change', [20, 60]]);
  foundation.startMoving(190, 20);
  foundation.click({ clientX: 170, clientY: 20 });
  assert.deepEqual(events.at(-2), ['change', [60, 80]]);
});

test('locked handles can meet without inward keys reversing direction', () => {
  const { foundation, key } = setup({ range: true, disableSwap: true, step: 1 }, [20, 60]);
  foundation.startMoving(190, 20);
  for (const [handle, action] of [
    ['start', 'ArrowRight'],
    ['end', 'ArrowLeft'],
    ['start', 'End'],
    ['end', 'Home'],
  ] as const) {
    key(handle, action);
    assert.deepEqual(foundation.getValue(), [60, 60]);
  }
  key('end', 'ArrowRight');
  assert.deepEqual(foundation.getValue(), [60, 61]);
  key('start', 'ArrowRight');
  assert.deepEqual(foundation.getValue(), [61, 61]);
});

test('coincident handles choose a direction once per drag and reset on the next drag', () => {
  const { foundation: f } = setup({ range: true, disableSwap: true }, [60, 60]);
  f.moveStart();
  f.endMoving(130, 20);
  f.endMoving(70, 20);
  assert.deepEqual(f.getValue(), [30, 60]);
  f.endMoving(190, 20);
  assert.deepEqual(f.getValue(), [60, 60]);
  f.endMoving(170, 20);
  assert.deepEqual(f.getValue(), [60, 60]);
  f.moveStart();
  f.startMoving(170, 20);
  assert.deepEqual(f.getValue(), [60, 80]);
  f.startMoving(10, 20);
  assert.deepEqual(f.getValue(), [60, 60]);
});
