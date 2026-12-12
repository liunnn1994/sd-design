import type { AddressInfo } from 'node:net';

import assert from 'node:assert/strict';
import { once } from 'node:events';
import { createServer } from 'node:http';
import { test } from 'node:test';

import { runSweep, SWEEP_CSS, sweepPage, sweepThemeTune } from '../dist/sweep/foundation.js';
import { defaultStyle, waveFront } from '../dist/sweep/native/glass-wave-model.js';

test('the native entry exposes its stylesheet and leaves the fallback to the caller', () => {
  let changed = false;
  const played = sweepPage({
    at: { x: 0, y: 0 },
    work: Promise.resolve(),
    change: () => {
      changed = true;
    },
  });
  assert.equal(played, false);
  assert.equal(changed, false);
  assert.match(SWEEP_CSS, /::view-transition-old\(root\)/);
});

test('can import and apply asynchronous updates without a DOM', async () => {
  let changes = 0;
  await runSweep(async () => {
    await Promise.resolve();
    changes++;
  });
  assert.equal(changes, 1);
  const controller = new AbortController();
  controller.abort();
  await runSweep(
    () => {
      changes++;
    },
    { signal: controller.signal },
  );
  assert.equal(changes, 1);
});

test('a replacement does not wait for or commit superseded work in the browser fallback', async (t) => {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false } });
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const work = Promise.withResolvers<void>();
  const committed: string[] = [];
  const first = runSweep(() => committed.push('first'), {
    work: work.promise,
    onFinish: () => committed.push('first finished'),
  });
  await Promise.resolve();
  const second = runSweep(() => committed.push('second'), {
    onFinish: () => committed.push('second finished'),
  });
  await Promise.all([first, second]);
  work.resolve();
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(committed, ['second', 'second finished']);
});

test('observes work that rejects when a sweep is replaced before its first turn', async (t) => {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: { hidden: false } });
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const work = Promise.withResolvers<void>();
  const committed: string[] = [];
  const first = runSweep(() => committed.push('first'), { work: work.promise });
  const second = runSweep(() => committed.push('second'));
  work.reject(new Error('stale work'));
  await Promise.all([first, second]);
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(committed, ['second']);

  const failure = new Error('current work');
  await assert.rejects(
    runSweep(() => committed.push('failed'), {
      work: Promise.reject(failure),
      onFinish: () => committed.push('failed finished'),
    }),
    failure,
  );
  assert.deepEqual(committed, ['second']);
});

test(
  'a fallback commit can await nested sweeps with either duration',
  { timeout: 2000 },
  async (t) => {
    Object.defineProperty(globalThis, 'document', { configurable: true, value: {} });
    t.after(() => Reflect.deleteProperty(globalThis, 'document'));
    const committed: string[] = [];
    await runSweep(async () => {
      committed.push('outer');
      await runSweep(() => committed.push('inner'), { duration: 0 });
      committed.push('finished');
    });
    await runSweep(() => runSweep(() => committed.push('default')));
    await runSweep(async (runNested) => {
      await Promise.resolve();
      await runNested(() => committed.push('after await'));
      await runNested(() => committed.push('immediate'), { duration: 0 });
    });
    assert.deepEqual(committed, [
      'outer',
      'inner',
      'finished',
      'default',
      'after await',
      'immediate',
    ]);
  },
);

test('an immediate update supersedes waiting work and waits for any change already in progress', async (t) => {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {} });
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const committed: string[] = [];
  const work = Promise.withResolvers<void>();
  const waiting = runSweep(() => committed.push('superseded'), { work: work.promise });
  await runSweep(() => committed.push('first'), { duration: 0 });
  work.resolve();
  await waiting;

  const began = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  const older = runSweep(async () => {
    began.resolve();
    await finish.promise;
    committed.push('older');
  });
  await began.promise;
  const newer = runSweep(() => committed.push('newer'), { duration: 0 });
  await new Promise<void>((resolve) => setImmediate(resolve));
  assert.deepEqual(committed, ['first']);
  finish.resolve();
  await Promise.all([older, newer]);
  assert.deepEqual(committed, ['first', 'older', 'newer']);
});

test('finishing a change expires its runner and cancels outstanding nested work', async (t) => {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {} });
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const work = Promise.withResolvers<void>();
  const committed: string[] = [];
  let saved!: Parameters<Parameters<typeof runSweep>[0]>[0];
  let pending!: Promise<void>;
  await runSweep((runNested) => {
    saved = runNested;
    pending = runNested(() => committed.push('old child'), { work: work.promise });
  });
  await runSweep(() => committed.push('new'));
  work.resolve();
  await pending;
  await saved(() => committed.push('expired runner'));
  assert.deepEqual(committed, ['new']);
});

test('a browser replacement waits for a detached descendant that already entered change', async (t) => {
  Object.defineProperty(globalThis, 'document', { configurable: true, value: {} });
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const started = Promise.withResolvers<void>();
  const finish = Promise.withResolvers<void>();
  const committed: string[] = [];
  const outer = runSweep(async (runNested) => {
    void runNested(async () => {
      void runSweep(async () => {
        started.resolve();
        await finish.promise;
        committed.push('old');
      });
      await started.promise;
    });
    await started.promise;
  });
  await started.promise;
  await new Promise<void>((resolve) => setImmediate(resolve));
  const next = runSweep(() => committed.push('new'));
  await new Promise<void>((resolve) => setImmediate(resolve));
  finish.resolve();
  await Promise.all([outer, next]);
  assert.deepEqual(committed, ['old', 'new']);
});

test('server requests wait only for descendants of their own commit', async () => {
  const started = Promise.withResolvers<void>();
  const release = Promise.withResolvers<void>();
  const server = createServer(async (req, res) => {
    let value = 'unchanged';
    if (req.url === '/parent') {
      await runSweep(async (runNested) => {
        void runNested(async () => {
          started.resolve();
          await release.promise;
          value = 'child finished';
        });
        await started.promise;
      });
    } else if (req.url === '/cancel') {
      const controller = new AbortController();
      const running = runSweep(() => (value = 'cancelled write'), {
        signal: controller.signal,
        work: release.promise,
      });
      setImmediate(() => controller.abort());
      await running;
    } else {
      await runSweep(() => (value = 'independent write'));
    }
    res.end(value);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const request = async (path: string, signal?: AbortSignal) =>
    (await fetch(base + path, { signal: signal ?? null })).text();
  try {
    const parent = request('/parent');
    await started.promise;
    const deadline = AbortSignal.timeout(5000);
    assert.deepEqual(
      await Promise.all([request('/commit', deadline), request('/cancel', deadline)]),
      ['independent write', 'unchanged'],
    );
    release.resolve();
    assert.equal(await parent, 'child finished');
  } finally {
    release.resolve();
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('the original wave grows from its source until the viewport is revealed', () => {
  const source = { x: 175, y: 275, w: 50, h: 50 };
  const style = { ...defaultStyle('center'), anticipation: 0 };
  const start = waveFront(0, source, 400, 600, style);
  const end = waveFront(1, source, 400, 600, style);
  assert.ok(end.radius > start.radius);
  assert.equal(start.hasCleared, false);
  assert.equal(end.hasCleared, true);
});

test('both theme palettes use the original anticipation and soft dissolve', () => {
  const dark = sweepThemeTune('dark');
  const light = sweepThemeTune('light');
  assert.equal(dark.gather, 620);
  assert.equal(dark.hold, dark.strike);
  assert.equal(dark.soft, 1.2);
  assert.equal(dark.dusk, 0.09);
  assert.notDeepEqual(dark.palette, light.palette);
});
