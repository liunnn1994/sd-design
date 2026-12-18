import assert from 'node:assert/strict';
import { test } from 'node:test';

import { getIconStyle } from '../src/icon/foundation.ts';

test('icon styles preserve zero sizes and compose rotation without stale properties', () => {
  assert.deepEqual(getIconStyle({ size: 0 }), { fontSize: '0px' });
  assert.deepEqual(getIconStyle({ size: '1.5rem', rotate: -90, spin: true }), {
    'fontSize': '1.5rem',
    'transform': 'rotate(-90deg)',
    '--icon-rotate': '-90deg',
  });
  assert.deepEqual(getIconStyle({ rotate: 0 }), {});
  assert.deepEqual(getIconStyle({}), {});
});
