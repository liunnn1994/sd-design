import type { RunSweepOptions, SweepChange } from './types.js';

import { SWEEP, sweepFrom, sweepPage } from './native/glass-sweep.js';

export {
  SWEEP,
  SWEEP_CSS,
  pullPage,
  sweepFrom,
  sweepPage,
  warmSweep,
} from './native/glass-sweep.js';
export { sweepThemeTune } from './theme.js';
export type {
  SweepChange,
  SweepColors,
  SweepFrom,
  SweepHandle,
  SweepLook,
  RunSweepOptions,
  SweepWave,
  SweepDirection,
  SweepOptions,
  SweepPlaybackOptions,
  SweepProps,
  SweepRun,
  SweepTuning,
} from './types.js';

let active: { controller: AbortController; finished: Promise<void> } | undefined;
interface ChangeScope {
  signal: AbortSignal;
  started: Set<Promise<void>>;
}

let invokingChange: ChangeScope | undefined;

/** Run the Liquid Glass transition around a framework's state commit. */
export function runSweep(change: SweepChange, options: RunSweepOptions = {}) {
  return run(change, options, invokingChange);
}

async function run(
  change: SweepChange,
  options: RunSweepOptions,
  parent?: ChangeScope,
): Promise<void> {
  const {
    trigger,
    signal,
    from = options.tune?.from ?? SWEEP.from,
    at,
    keep,
    under,
    span,
    above,
    duration,
    colors,
    tune,
    work = Promise.resolve(),
  } = options;
  // Work may already be running while this sweep waits for the previous one to clean up.
  void work.catch(() => {});
  if (signal?.aborted || parent?.signal.aborted) return;

  const browser = typeof document !== 'undefined';
  const immediate = duration !== undefined && (!Number.isFinite(duration) || duration <= 0);
  // Calls made by a change callback must be able to complete inside that commit.
  const nested = !!parent;
  const queued = browser && !nested;
  const previous = queued ? active : undefined;
  const controller = new AbortController();
  const abort = () => controller.abort();
  signal?.addEventListener('abort', abort, { once: true });
  parent?.signal.addEventListener('abort', abort, { once: true });
  let resolveFinished!: () => void;
  const finished = new Promise<void>((resolve) => {
    resolveFinished = resolve;
  });
  if (queued) active = { controller, finished };
  previous?.controller.abort();

  let applied = false;
  const commit = async () => {
    if (controller.signal.aborted) return;
    parent?.started.add(finished);
    // Children belong to the change callback, which can finish before the animation.
    const children = new AbortController();
    const scope: ChangeScope = { signal: children.signal, started: new Set() };
    const closeChildren = () => children.abort();
    controller.signal.addEventListener('abort', closeChildren, { once: true });
    try {
      const wasInvoking = invokingChange;
      invokingChange = scope;
      let result: unknown;
      try {
        result = change((child, playback = {}) => run(child, playback, scope));
      } finally {
        invokingChange = wasInvoking;
      }
      await result;
      applied = true;
    } finally {
      closeChildren();
      controller.signal.removeEventListener('abort', closeChildren);
      // Aborting stops pending work, but a callback already entered can still write after await.
      if (scope.started.size) await Promise.all(scope.started);
    }
  };
  const update = async () => {
    if (controller.signal.aborted) return;
    let cancelWait!: () => void;
    const cancelled = new Promise<void>((resolve) => {
      cancelWait = resolve;
      controller.signal.addEventListener('abort', cancelWait, { once: true });
    });
    try {
      await Promise.race([work, cancelled]);
      await commit();
    } finally {
      controller.signal.removeEventListener('abort', cancelWait);
    }
  };

  let committed: Promise<unknown> | undefined;
  try {
    await previous?.finished;
    if (controller.signal.aborted) return;
    if (
      !browser ||
      nested ||
      immediate ||
      document.hidden ||
      !document.startViewTransition ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return await update();
    }

    const target = options.target;
    const scope = target?.getBoundingClientRect();
    const anchorFrom = from === 'center' || tune?.look === 'band' ? 'center' : from;
    const centerOf = (box: DOMRectReadOnly) => ({
      x: box.left + box.width / 2,
      y: box.top + box.height / 2,
    });
    const anchor = trigger
      ? sweepFrom(trigger, anchorFrom)
      : { at: scope ? centerOf(scope) : { x: innerWidth / 2, y: innerHeight / 2 } };
    let resolveRendered!: () => void;
    const rendered = new Promise<void>((resolve) => {
      resolveRendered = resolve;
    });
    const played = sweepPage({
      ...anchor,
      ...(tune?.look === 'band' && { span: undefined }),
      ...(at !== undefined && { at }),
      ...(keep !== undefined && { keep }),
      ...(under !== undefined && { under }),
      ...(span !== undefined && { span }),
      ...(above !== undefined && { above }),
      from,
      ...(colors !== undefined && { colors }),
      ...(tune && { tune }),
      durationMs: duration,
      scope,
      scopeTarget: target ?? undefined,
      scopeAnchor:
        target && at === undefined
          ? (box) => (trigger ? sweepFrom(trigger, anchorFrom).at : centerOf(box))
          : undefined,
      work,
      signal: controller.signal,
      onFinish: resolveRendered,
      change: () => (committed ??= Promise.resolve().then(commit)),
    });

    if (!played) return await update();
    await rendered;
    if (committed) await committed;
    else await update();
  } finally {
    resolveFinished();
    signal?.removeEventListener('abort', abort);
    parent?.signal.removeEventListener('abort', abort);
    parent?.started.delete(finished);
    if (active?.controller === controller) active = undefined;
    if (applied && !controller.signal.aborted) options.onFinish?.();
  }
}
