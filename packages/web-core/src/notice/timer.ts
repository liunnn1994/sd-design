export function createNoticeTimer(adapter: {
  readonly duration: number;
  readonly resetOnUpdate: boolean;
  readonly resetOnHover: boolean;
  readonly pauseOnHover?: boolean;
  schedule(callback: () => void, duration: number): number;
  cancel(handle: number): void;
  onClose(): void;
}) {
  let timer = 0;
  let hovered = false;
  let deadline = 0;
  let remaining: number | undefined;
  function close() {
    adapter.onClose();
  }
  function start() {
    remaining = undefined;
    if (adapter.duration <= 0) return;
    if (hovered && (adapter.pauseOnHover || adapter.resetOnHover)) {
      remaining = adapter.duration;
      return;
    }
    schedule(adapter.duration);
  }
  function schedule(duration: number) {
    deadline = Date.now() + duration;
    timer = adapter.schedule(close, duration);
  }
  function clear() {
    if (timer) {
      adapter.cancel(timer);
      timer = 0;
    }
  }
  function restart() {
    clear();
    start();
  }
  function updated() {
    if (adapter.resetOnUpdate) restart();
  }
  function enter() {
    hovered = true;
    if (timer && (adapter.pauseOnHover || adapter.resetOnHover)) {
      remaining = adapter.pauseOnHover ? Math.max(0, deadline - Date.now()) : adapter.duration;
      clear();
    }
  }
  function leave() {
    hovered = false;
    if (!adapter.pauseOnHover && adapter.resetOnHover) {
      start();
    } else if (remaining !== undefined) {
      schedule(remaining);
      remaining = undefined;
    }
  }
  return { close, start, clear, restart, updated, enter, leave };
}
