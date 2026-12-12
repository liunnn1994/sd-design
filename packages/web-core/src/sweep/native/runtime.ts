// The Sweep and Gather renderers only use the glass engine's ordered frame driver.

type Step = () => boolean;
const steps = new Set<Step>();
let frame = 0;

function tick() {
  frame = 0;
  // A callback may stop itself or request another frame during a tick.
  for (const step of [...steps]) {
    if (steps.has(step) && !step()) steps.delete(step);
  }
  if (steps.size && !frame) frame = requestAnimationFrame(tick);
}

const driver = {
  drive(step: Step) {
    steps.add(step);
    if (!frame) frame = requestAnimationFrame(tick);
    return () => {
      steps.delete(step);
      if (!steps.size && frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    };
  },
};

export function getGlassEngine() {
  return typeof window === 'undefined' ? null : driver;
}

export const clamp = (value: number, min = 0, max = 1) => Math.max(min, Math.min(max, value));

const isVisibleColor = (c: string) =>
  !!c && c !== 'transparent' && !/rgba\(.*,\s*0\)$/.test(c) && !/\/\s*0\)$/.test(c);

/** The colour an element sits on: the first ancestor with a painted background. */
export function surfaceColorOf(el: Element | null): string {
  for (let a = el; a; a = a.parentElement) {
    const c = getComputedStyle(a).backgroundColor;
    if (isVisibleColor(c)) return c;
  }
  return getComputedStyle(document.documentElement).colorScheme.includes('dark')
    ? 'black'
    : 'white';
}
