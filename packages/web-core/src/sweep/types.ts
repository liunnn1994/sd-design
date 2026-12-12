import type { SWEEP, SweepFrom } from './native/glass-sweep.js';

export type { SweepFrom, SweepLook, SweepWave, SweepOptions } from './native/glass-sweep.js';

export type SweepDirection = SweepFrom;
/** Await nested updates within this change. Its runner expires when the change settles. */
export type SweepChange = (
  runSweep: (change: SweepChange, options?: RunSweepOptions) => Promise<void>,
) => unknown;

export type SweepColors = readonly [string, string, string, string];

export interface SweepProps extends SweepPlaybackOptions {
  /**
   * @zh 动画范围。
   * @en The surface to reveal.
   */
  scope?: 'element' | 'page';
  /**
   * @zh 总时长（毫秒），0 表示直接更新。
   * @en Total duration in milliseconds. Use 0 for an immediate update.
   */
  duration?: number;
}

export type SweepTuning = Partial<typeof SWEEP>;

export interface SweepPlaybackOptions {
  /**
   * @zh 扫带的出发方向。
   * @en The direction from which the wave enters.
   */
  from?: SweepDirection;
  /**
   * @zh 四种十六进制颜色，按波尾至波前排列。null 使用原版色板。
   * @en Four hexadecimal colors from the wake to the front. Use null for the default palette.
   */
  colors?: readonly string[] | null;
  /**
   * @zh 等待完成的任务。失败时取消本次更新。
   * @en Work to await while the page leans. Rejection cancels the update.
   */
  work?: Promise<unknown>;
  /**
   * @zh 本次过渡的原版时序、形变和光效参数。
   * @en The original renderer's timing, wave and optical settings for this run.
   */
  tune?: SweepTuning;
  /**
   * @zh 页面收拢的坐标，以视口左上角为原点，单位为 CSS 像素。
   * @en The point the page leans toward, in CSS pixels from the viewport origin.
   */
  at?: { x: number; y: number };
  /**
   * @zh 收拢时保留的元素。
   * @en The element left in place during the lean.
   */
  keep?: Element;
  /**
   * @zh 环形波绕过的元素。null 让环形波经过控件。
   * @en The element the ring moves around. Use null to let it cross the control.
   */
  under?: Element | null;
  /**
   * @zh 形变的参考范围，单位为 CSS 像素。
   * @en The scale of the lean, in CSS pixels.
   */
  span?: number;
  /**
   * @zh 形变区域的顶部边界，单位为 CSS 像素。
   * @en The top boundary of the lean, in CSS pixels from the viewport top.
   */
  above?: number;
}

export type SweepRun = (
  change?: SweepChange,
  trigger?: Element | null,
  playback?: SweepPlaybackOptions,
) => Promise<void>;

export interface SweepHandle {
  run(trigger?: Element | null, playback?: SweepPlaybackOptions): Promise<void>;
}

export interface RunSweepOptions extends Omit<SweepProps, 'scope'> {
  /** Defaults to the document viewport. */
  target?: HTMLElement | null;
  trigger?: Element | null;
  signal?: AbortSignal;
  onFinish?: () => void;
}
