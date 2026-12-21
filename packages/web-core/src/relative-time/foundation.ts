import {
  Duration,
  applyDuration,
  elapsedTimeParts,
  firstChange,
  getRelativeTimeUnit,
  getSingleUnit,
  isDuration,
  msUntilNextDay,
  msUntilOffsetChange,
  roundToSingleUnit,
  type RoundingOpts,
  type Unit,
  unitNames,
} from './duration.js';
import { dateTimeFormat, relativeTimeFormat, getLocale as intlLocale } from './intl-cache.js';
export type DeprecatedFormat = 'auto' | 'micro' | 'elapsed';
export type ResolvedFormat = 'duration' | 'relative' | 'datetime';
export type Format = DeprecatedFormat | ResolvedFormat;
export type FormatStyle = 'long' | 'short' | 'narrow';
export type AbsoluteFormat = 'compact';
export type Tense = 'auto' | 'past' | 'future';

const emptyDuration = new Duration();
const dateTimeFormatPattern =
  /^(\d{4}|(?!-000000)[+-]\d{6})(?:-(0[1-9]|1[0-2])(?:-(0[1-9]|[12]\d|3[01])(?:T(?:(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d(?:\.\d{1,3})?)?|24:00(?::00(?:\.0{1,3})?)?)(?:Z|[+-](?:[01]\d|2[0-3]):[0-5]\d)?)?)?)?$/;

export function isValidDateTimeFormat(value: string): boolean {
  const match = dateTimeFormatPattern.exec(value);
  if (!match || !Number.isFinite(Date.parse(value))) return false;
  const [, year, month = '1', day = '1'] = match;
  const calendar = new Date(0);
  calendar.setUTCFullYear(Number(year), Number(month) - 1, Number(day));
  return calendar.getUTCDate() === Number(day);
}

function resolveTime(date: Date | number, unix: boolean) {
  return typeof date === 'number' ? new Date(unix ? date * 1000 : date) : date;
}
export function relativeTimeDatetime(
  date: Date | number | null | undefined,
  datetime: string | undefined,
  unix = false,
) {
  if (date != null) return resolveTime(date, unix).toJSON() ?? undefined;
  if (datetime && isValidDateTimeFormat(datetime)) return datetime;
}

export class RelativeTimeUpdatedEvent extends Event {
  constructor(
    public oldText: string,
    public newText: string,
    public oldTitle: string,
    public newTitle: string,
  ) {
    super('relative-time-updated', { bubbles: true, composed: true });
  }
}

// Compact text changes at the day boundary. Text from a threshold can also turn relative.
type CompactAbsolute = false | 'day' | 'threshold';

function getUnitFactor(
  el: RelativeTimeFormat,
  compactAbsolute: CompactAbsolute,
  remainder: number,
): number {
  const date = el.date;
  if (!date) return Infinity;
  const now = el.now;
  if (compactAbsolute === 'day' || (compactAbsolute && date.getTime() <= now))
    return msUntilNextDay(now, el.timeZone);
  if (compactAbsolute) return Math.min(3600000, msUntilNextDay(now, el.timeZone));
  const precision = el.precision;
  const future = date.getTime() > now;
  if (el.format === 'duration' || el.format === 'elapsed') {
    if (precision === 'millisecond') return 16;
    const unit = precision === 'second' ? 1000 : precision === 'minute' ? 60000 : 3600000;
    const phase = remainder % unit;
    return future ? phase + 1 : unit - phase;
  }

  const distance = Math.abs(date.getTime() - now);
  const subsecondMicro = el.format === 'micro' && precision === 'millisecond';
  if (subsecondMicro && distance < 1000) return 16;

  // Use distance bands for rounded text and check sooner when approaching a faster band.
  const twoDays = 2 * 86400000;
  if (distance > twoDays) {
    const nextBand = future ? distance - twoDays : Infinity;
    return Math.min(60000, nextBand, msUntilNextDay(now, el.timeZone));
  }
  return subsecondMicro && future ? Math.min(1000, distance - 999) : 1000;
}

function negateDuration(duration: Duration): Duration {
  return new Duration(
    -duration.years,
    -duration.months,
    -duration.weeks,
    -duration.days,
    -duration.hours,
    -duration.minutes,
    -duration.seconds,
    -duration.milliseconds,
  );
}

function getExplicitThreshold(el: RelativeTimeFormat): string | null {
  const threshold = el.options.threshold;
  return threshold && isDuration(threshold) ? threshold : null;
}

function getAffixes(formatter: Intl.DateTimeFormat, date: Date): readonly [string, string] {
  const parts = formatter.formatToParts(date);
  const first = parts[0];
  const last = parts[parts.length - 1];
  return [first?.type === 'literal' ? first.value : '', last?.type === 'literal' ? last.value : ''];
}

function stripAffixes(text: string, start: string, end: string): string | undefined {
  if (text.startsWith(start) && text.endsWith(end) && start.length + end.length <= text.length) {
    return text.slice(start.length, text.length - end.length);
  }
}

function formatCompactToday(
  date: Date,
  locale: string,
  timeZone: string | undefined,
  hourCycle: Intl.DateTimeFormatOptions['hourCycle'],
): string {
  const options = { timeZone, hourCycle };
  const today = relativeTimeFormat(locale, { numeric: 'auto' }).format(0, 'day');
  const time = dateTimeFormat(locale, { ...options, hour: 'numeric', minute: '2-digit' }).format(
    date,
  );
  const fallback = `${today} ${time}`;
  const pattern = dateTimeFormat(locale, { ...options, dateStyle: 'long', timeStyle: 'short' });
  if (/^(ja|zh|yue)(-|$)/.test(pattern.resolvedOptions().locale)) return fallback;

  const parts = pattern.formatToParts(date);
  if (parts.some((part) => part.type === 'unknown')) return fallback;
  const fields = parts.flatMap(({ type }, index) =>
    type === 'literal'
      ? []
      : [{ index, isTime: type === 'hour' || type === 'minute' || type === 'dayPeriod' }],
  );
  if (!fields.length) return fallback;

  // Find two contiguous groups of fields (date and time), in either order.
  const timeFirst = fields[0].isTime;
  const boundary = fields.findIndex((field) => field.isTime !== timeFirst);
  if (boundary < 1 || fields.slice(boundary).some((field) => field.isTime === timeFirst))
    return fallback;

  // Standalone fields can have their own affixes, e.g. the Korean day suffix "일".
  // Remove only matching affixes, leaving the combined pattern's connector literals intact.
  const dateAffixes = getAffixes(dateTimeFormat(locale, { ...options, dateStyle: 'long' }), date);
  const timeAffixes = getAffixes(dateTimeFormat(locale, { ...options, timeStyle: 'short' }), date);
  const [first, second] = timeFirst ? [timeAffixes, dateAffixes] : [dateAffixes, timeAffixes];
  const literals = (start: number, end?: number) =>
    parts
      .slice(start, end)
      .map((part) => part.value)
      .join('');
  const prefix = stripAffixes(literals(0, fields[0].index), '', first[0]);
  const separator = stripAffixes(
    literals(fields[boundary - 1].index + 1, fields[boundary].index),
    first[1],
    second[0],
  );
  const suffix = stripAffixes(literals(fields[fields.length - 1].index + 1), second[1], '');
  // An unmatched letter or number attached to a field may be part of that field, not a connector.
  if (
    prefix === undefined ||
    !separator ||
    suffix === undefined ||
    /^[\p{L}\p{M}\p{N}]|[\p{L}\p{M}\p{N}]$/u.test(separator)
  ) {
    return fallback;
  }

  return timeFirst
    ? `${prefix}${time}${separator}${today}${suffix}`
    : `${prefix}${today}${separator}${time}${suffix}`;
}

export interface RelativeTimeOptions {
  /** @zh 是否显示时间提示 @en Show the time tooltip. */
  showTooltip?: boolean | undefined;
  /** @zh 数字滚动动画 @en Animate numeric fields with NumberFlow. */
  animated?: boolean | undefined;
  /**
   * @zh 秒的显示格式
   * @en Second field style.
   */
  second?: 'numeric' | '2-digit' | '' | undefined;
  /**
   * @zh 分钟的显示格式
   * @en Minute field style.
   */
  minute?: 'numeric' | '2-digit' | '' | undefined;
  /**
   * @zh 小时的显示格式
   * @en Hour field style.
   */
  hour?: 'numeric' | '2-digit' | '' | undefined;
  /**
   * @zh 星期的显示格式
   * @en Weekday field style.
   */
  weekday?: FormatStyle | '' | undefined;
  /**
   * @zh 日期的显示格式
   * @en Day field style.
   */
  day?: 'numeric' | '2-digit' | '' | undefined;
  /**
   * @zh 月份的显示格式
   * @en Month field style.
   */
  month?: FormatStyle | 'numeric' | '2-digit' | '' | undefined;
  /**
   * @zh 年份的显示格式
   * @en Year field style.
   */
  year?: 'numeric' | '2-digit' | '' | undefined;
  /**
   * @zh 时区名称的显示格式
   * @en Time zone name style.
   */
  timeZoneName?: Intl.DateTimeFormatOptions['timeZoneName'] | undefined;
  /**
   * @zh 切换为绝对日期的 ISO 8601 时长
   * @en ISO 8601 duration before switching to an absolute date.
   */
  threshold?: string | undefined;
  /**
   * @zh 持续时长的最小单位
   * @en Smallest duration unit.
   */
  precision?: Unit | undefined;
  /**
   * @zh 时间显示模式
   * @en Time display mode.
   */
  format?: Format | undefined;
  /**
   * @zh 时间单位的文本长度
   * @en Width of formatted unit names.
   */
  formatStyle?: FormatStyle | undefined;
  /**
   * @zh 绝对日期的紧凑显示预设
   * @en Compact preset for absolute dates.
   */
  absoluteFormat?: AbsoluteFormat | undefined;
  /**
   * @zh 关闭自动标题
   * @en Suppress the generated title.
   */
  noTitle?: boolean | undefined;
  /**
   * @zh ISO 日期时间字符串
   * @en ISO date-time string.
   */
  datetime?: string | undefined;
  /**
   * @zh 用 Date 或时间戳指定时间
   * @en Timestamp supplied as a Date or number.
   */
  date?: Date | number | null | undefined;
  unix?: boolean | undefined;
  to?: Date | number | undefined;
  /**
   * @zh 限制相对时间的方向
   * @en Restrict relative formatting to the past or future.
   */
  tense?: Tense | undefined;
  /**
   * @zh 绝对日期前缀
   * @en Prefix for absolute dates.
   */
  prefix?: string | undefined;
  /**
   * @zh 语言标签
   * @en Language tag.
   */
  lang?: string | undefined;
  /**
   * @zh IANA 时区
   * @en IANA time zone.
   */
  timeZone?: string | undefined;
  /**
   * @zh 小时制
   * @en Hour cycle.
   */
  hourCycle?: Intl.DateTimeFormatOptions['hourCycle'] | undefined;
  /**
   * @zh 自定义提示文字
   * @en Custom tooltip text.
   */
  title?: string | undefined;
}
class RelativeTimeFormat {
  readonly date: Date | null;
  readonly timeZone?: string;
  constructor(
    readonly options: RelativeTimeOptions,
    readonly now: number,
    readonly preferAbsolute: boolean,
  ) {
    const date =
      options.date != null
        ? resolveTime(options.date, !!options.unix)
        : new Date(relativeTimeDatetime(undefined, options.datetime) ?? NaN);
    this.date = Number.isNaN(+date) ? null : date;
    if (
      options.timeZone &&
      typeof Intl !== 'undefined' &&
      typeof Intl.DateTimeFormat === 'function'
    ) {
      try {
        this.timeZone = dateTimeFormat('en', {
          timeZone: options.timeZone,
        }).resolvedOptions().timeZone;
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
      }
    }
  }

  #getFormattedTitle(
    date: Date,
    locale: string,
    timeZone: string | undefined,
    hourCycle: Intl.DateTimeFormatOptions['hourCycle'],
  ): string | undefined {
    return dateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
      timeZone,
      hourCycle,
    }).format(date);
  }

  #thresholdLimit(date: Date) {
    const format = this.format;
    let threshold;
    if (format === 'micro') {
      threshold = getExplicitThreshold(this);
    } else if (
      (format === 'auto' || format === 'relative') &&
      this.tense === 'auto' &&
      Intl.RelativeTimeFormat
    ) {
      threshold = this.threshold;
    }
    if (!threshold) return;
    const duration = Duration.from(threshold);
    const direction = date.getTime() < this.now ? -1 : 1;
    const directed = duration.sign === direction ? duration : negateDuration(duration);
    const timeZone = this.timeZone ?? dateTimeFormat(this.locale).resolvedOptions().timeZone;
    const limitAt = (now: number) => Math.abs(+applyDuration(now, directed, timeZone) - now);
    return {
      limit: limitAt(this.now),
      calendarLimitAt:
        duration.years || duration.months || duration.weeks || duration.days ? limitAt : undefined,
    };
  }

  #resolveFormat(distance: number, limit: number | undefined): ResolvedFormat {
    const format = this.format;
    if (format === 'micro')
      return limit !== undefined && distance > limit ? 'datetime' : 'duration';
    if (format === 'duration' || format === 'elapsed') return 'duration';
    if (
      format !== 'datetime' &&
      Intl.RelativeTimeFormat &&
      (this.tense !== 'auto' || (limit !== undefined && distance < limit))
    )
      return 'relative';
    return 'datetime';
  }

  #getMicroDuration(duration: Duration, rounding: RoundingOpts): Duration {
    const direction = Math.sign(Number(rounding.date) - this.now);
    if ((this.tense === 'past' && direction > 0) || (this.tense === 'future' && direction < 0))
      return emptyDuration;
    // Micro's minute display has a one-minute minimum for nonzero intervals.
    if (duration.blank && direction && this.precision === 'minute')
      return Duration.from({ minutes: direction });
    return roundToSingleUnit(duration, rounding);
  }

  #getMicroRelativeFormat(duration: Duration, locale: string, rounding: RoundingOpts): string {
    const relativeFormat = relativeTimeFormat(locale, {
      numeric: 'always',
      style: this.formatStyle,
    });
    const direction = this.tense === 'past' ? -1 : 1;
    if (this.precision === 'millisecond' && Math.abs(Number(rounding.date) - this.now) < 1000) {
      // RelativeTimeFormat supports fractional seconds but has no millisecond unit.
      return relativeFormat.format(
        ((duration.sign === direction ? Math.abs(duration.milliseconds) : 0) * direction) / 1000,
        'second',
      );
    }
    duration = this.#getMicroDuration(duration, rounding);
    const [int, unit] = getSingleUnit(duration);
    return relativeFormat.format(
      Math.abs(int) * direction,
      duration.blank && this.precision !== 'millisecond' ? this.precision : unit,
    );
  }

  #getDurationFormat(duration: Duration, locale: string, rounding: RoundingOpts): string {
    const format = this.format;
    const style = this.formatStyle;
    const tense = this.tense;
    if (format === 'micro') {
      duration = this.#getMicroDuration(duration, rounding);
    } else if (
      (tense === 'past' && duration.sign !== -1) ||
      (tense === 'future' && duration.sign !== 1)
    ) {
      duration = emptyDuration;
    }
    const display = `${this.precision}sDisplay`;
    if (duration.blank) {
      return emptyDuration.toLocaleString(locale, { style, [display]: 'always' });
    }
    return duration.abs().toLocaleString(locale, { style });
  }

  #getRelativeFormat(duration: Duration, locale: string, rounding: RoundingOpts): string {
    const relativeFormat = relativeTimeFormat(locale, {
      numeric: 'auto',
      style: this.formatStyle,
    });
    const tense = this.tense;
    if (tense === 'future' && duration.sign !== 1) duration = emptyDuration;
    if (tense === 'past' && duration.sign !== -1) duration = emptyDuration;
    const [int, unit] = getRelativeTimeUnit(duration, rounding);
    if (unit === 'second' && Math.abs(int) < 10) {
      return relativeFormat.format(0, this.precision === 'millisecond' ? 'second' : this.precision);
    }
    return relativeFormat.format(int, unit);
  }

  #getDateTimeFormat(
    date: Date,
    locale: string,
    timeZone: string | undefined,
    hourCycle: Intl.DateTimeFormatOptions['hourCycle'],
  ): string {
    const fields = {
      second: this.second,
      minute: this.minute,
      hour: this.hour,
      weekday: this.weekday,
      day: this.day,
      month: this.month,
      year: this.year,
    };
    const hasFields = Object.values(fields).some(Boolean);
    if (!hasFields && !this.timeZoneName) return '';
    const formatter = dateTimeFormat(locale, {
      ...fields,
      timeZoneName: this.timeZoneName,
      timeZone,
      hourCycle,
    });
    const text = hasFields
      ? formatter.format(date)
      : (formatter.formatToParts(date).find((part) => part.type === 'timeZoneName')?.value ?? '');
    return `${this.prefix} ${text}`.trim();
  }

  #isToday(date: Date, locale: string, timeZone: string | undefined, now = this.now): boolean {
    const formatter = dateTimeFormat(locale, {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    });
    return formatter.format(now) === formatter.format(date);
  }

  #isCurrentYear(date: Date, locale: string, timeZone: string | undefined): boolean {
    const now = new Date(this.now);
    const formatter = dateTimeFormat(locale, {
      timeZone,
      year: 'numeric',
    });
    return formatter.format(now) === formatter.format(date);
  }

  // If current day, shows "Today" + time.
  // If current year, shows date without year.
  // In all other scenarios, show full date.
  #getUserPreferredAbsoluteTimeFormat(
    date: Date,
    locale: string,
    timeZone: string | undefined,
    hourCycle: Intl.DateTimeFormatOptions['hourCycle'],
  ): string {
    const timeOnlyOptions: Intl.DateTimeFormatOptions = {
      hour: 'numeric',
      minute: '2-digit',
      timeZoneName: 'short',
      timeZone,
      hourCycle,
    };

    if (this.#isToday(date, locale, timeZone)) {
      const relativeFormatter = relativeTimeFormat(locale, { numeric: 'auto' });
      let todayText = relativeFormatter.format(0, 'day');
      todayText = todayText.charAt(0).toLocaleUpperCase(locale) + todayText.slice(1);
      const timeOnly = dateTimeFormat(locale, timeOnlyOptions).format(date);

      return `${todayText} ${timeOnly}`;
    }

    const timeAndDateOptions: Intl.DateTimeFormatOptions = {
      ...timeOnlyOptions,
      day: 'numeric',
      month: 'short',
    };
    if (this.#isCurrentYear(date, locale, timeZone)) {
      return dateTimeFormat(locale, timeAndDateOptions).format(date);
    }
    return dateTimeFormat(locale, {
      ...timeAndDateOptions,
      year: 'numeric',
    }).format(date);
  }

  get second() {
    const second = this.options.second;
    if (second === 'numeric' || second === '2-digit') return second;
  }

  get minute() {
    const minute = this.options.minute;
    if (minute === 'numeric' || minute === '2-digit') return minute;
  }

  get hour() {
    const hour = this.options.hour;
    if (hour === 'numeric' || hour === '2-digit') return hour;
  }

  get weekday() {
    const weekday = this.options.weekday;
    if (weekday === 'long' || weekday === 'short' || weekday === 'narrow') {
      return weekday;
    }
    if (this.format === 'datetime' && weekday !== '') return this.formatStyle;
  }

  get day() {
    const day = this.options.day ?? 'numeric';
    if (day === 'numeric' || day === '2-digit') return day;
  }

  get month() {
    const format = this.format;
    let month = this.options.month;
    if (month === '') return;
    month ??= format === 'datetime' ? this.formatStyle : 'short';
    if (
      month === 'numeric' ||
      month === '2-digit' ||
      month === 'short' ||
      month === 'long' ||
      month === 'narrow'
    ) {
      return month;
    }
  }

  get year() {
    const year = this.options.year;
    if (year === 'numeric' || year === '2-digit') return year;

    const date = this.date;
    if (
      this.options.year === undefined &&
      !(date && this.#isCurrentYear(date, this.locale, this.timeZone))
    ) {
      return 'numeric';
    }
  }

  get timeZoneName() {
    const name = this.options.timeZoneName;
    if (
      name === 'long' ||
      name === 'short' ||
      name === 'shortOffset' ||
      name === 'longOffset' ||
      name === 'shortGeneric' ||
      name === 'longGeneric'
    ) {
      return name;
    }
  }

  /** @deprecated */
  get prefix(): string {
    return this.options.prefix ?? (this.format === 'datetime' ? '' : 'on');
  }

  get threshold(): string {
    const threshold = this.options.threshold;
    return threshold && isDuration(threshold) ? threshold : 'P30D';
  }

  get tense(): Tense {
    const tense = this.options.tense;
    if (tense === 'past') return 'past';
    if (tense === 'future') return 'future';
    return 'auto';
  }

  get precision(): Unit {
    const precision = this.options.precision;
    if (precision && unitNames.includes(precision)) return precision;
    if (this.format === 'micro') return 'minute';
    return 'second';
  }

  get format(): Format {
    const format = this.options.format;
    if (format === 'datetime') return 'datetime';
    if (format === 'relative') return 'relative';
    if (format === 'duration') return 'duration';
    if (format === 'micro') return 'micro';
    if (format === 'elapsed') return 'elapsed';
    return 'auto';
  }

  get absoluteFormat(): AbsoluteFormat | undefined {
    if (this.options.absoluteFormat === 'compact') return 'compact';
  }

  get formatStyle(): FormatStyle {
    const formatStyle = this.options.formatStyle;
    if (formatStyle === 'long') return 'long';
    if (formatStyle === 'short') return 'short';
    if (formatStyle === 'narrow') return 'narrow';
    const format = this.format;
    if (format === 'elapsed' || format === 'micro') return 'narrow';
    if (format === 'datetime') return 'short';
    return 'long';
  }

  get locale() {
    try {
      return intlLocale(this.options.lang || 'default').toString();
    } catch {
      return 'default';
    }
  }

  resolve() {
    const date = this.date;
    if (!date || typeof Intl === 'undefined' || !Intl.DateTimeFormat) return null;
    const { now, locale, timeZone } = this;
    const hourCycle =
      this.options.hourCycle ??
      dateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions().hourCycle;
    const title =
      this.options.title ?? this.#getFormattedTitle(date, locale, timeZone, hourCycle) ?? '';
    const { duration, remainder, monthChangeBefore } = elapsedTimeParts(
      date,
      this.precision,
      now,
      timeZone,
    );
    const rounding = { relativeTo: now, date, timeZone };
    const distance = Math.abs(date.getTime() - now);
    const { limit, calendarLimitAt } = this.#thresholdLimit(date) ?? {};
    const format = this.#resolveFormat(distance, limit);
    let newText = '';

    // Experimental: Enable absolute time if users prefers it, but never for `duration` format
    const displayUserPreferredAbsoluteTime =
      this.preferAbsolute && (format !== 'duration' || this.format === 'micro');
    const compactAbsolute =
      this.absoluteFormat === 'compact' &&
      (displayUserPreferredAbsoluteTime || format === 'datetime');
    const compactToday = compactAbsolute && this.#isToday(date, locale, timeZone, now);
    if (compactAbsolute) {
      newText = compactToday
        ? formatCompactToday(date, locale, timeZone, hourCycle)
        : dateTimeFormat(locale, {
            timeZone,
            month: 'short',
            day: 'numeric',
            year: 'numeric',
          }).format(date);
    } else if (displayUserPreferredAbsoluteTime) {
      newText = this.#getUserPreferredAbsoluteTimeFormat(date, locale, timeZone, hourCycle);
    } else {
      if (format === 'duration') {
        if (this.format === 'micro' && this.tense !== 'auto' && Intl.RelativeTimeFormat) {
          newText = this.#getMicroRelativeFormat(duration, locale, rounding);
        } else {
          newText = this.#getDurationFormat(duration, locale, rounding);
        }
      } else if (format === 'relative') {
        newText = this.#getRelativeFormat(duration, locale, rounding);
      } else {
        newText = this.#getDateTimeFormat(date, locale, timeZone, hourCycle);
      }
    }

    const isFuture = date.getTime() > now;
    const compactBoundary =
      compactAbsolute &&
      !compactToday &&
      !isFuture &&
      this.#isToday(date, locale, timeZone, now + msUntilNextDay(now, timeZone));
    const shouldObserve = compactAbsolute
      ? compactToday || isFuture || compactBoundary
      : !displayUserPreferredAbsoluteTime && (format === 'relative' || format === 'duration');
    const boundary =
      compactAbsolute &&
      (displayUserPreferredAbsoluteTime || this.format === 'datetime' ? 'day' : 'threshold');
    let delay = shouldObserve
      ? Math.min(3600000, getUnitFactor(this, boundary, remainder))
      : Infinity;
    if (
      !compactAbsolute &&
      (displayUserPreferredAbsoluteTime ||
        (format === 'datetime' && this.options.year === undefined)) &&
      (isFuture || this.#isCurrentYear(date, locale, timeZone))
    ) {
      // The locale's calendar year can change at midnight in the display time zone.
      delay = Math.min(delay, msUntilNextDay(now, timeZone));
    }
    const nearCalendarThreshold =
      !displayUserPreferredAbsoluteTime &&
      calendarLimitAt &&
      limit !== undefined &&
      Math.abs(distance - limit) <= 4 * 86400000;
    if (!displayUserPreferredAbsoluteTime && limit !== undefined) {
      // At equality micro still shows duration, while auto already shows the absolute date.
      const inclusive = this.format === 'micro';
      if (isFuture && format === 'datetime' && (limit > 0 || inclusive)) {
        delay = Math.min(delay, 3600000, distance - limit + (inclusive ? 0 : 1));
      } else if (!isFuture && format !== 'datetime') {
        delay = Math.min(delay, limit - distance + (inclusive ? 1 : 0));
      }
    }
    const observingCalendarMonths =
      shouldObserve &&
      !compactAbsolute &&
      (this.format === 'duration' || this.format === 'elapsed') &&
      distance >= 27 * 86400000;
    if (nearCalendarThreshold || observingCalendarMonths) {
      // Month-end clamping can change a calendar boundary at local midnight.
      delay = Math.min(delay, msUntilNextDay(now, timeZone));
      if (timeZone !== 'UTC') {
        const offsetChange = msUntilOffsetChange(now, now + delay, timeZone);
        const end = now + Math.min(delay, offsetChange - 1);
        delay = Math.min(delay, offsetChange);
        // The projected date can cross an offset change before the current local clock does.
        if (nearCalendarThreshold) delay = Math.min(delay, firstChange(now, end, calendarLimitAt));
        if (observingCalendarMonths && monthChangeBefore)
          delay = Math.min(delay, monthChangeBefore(end));
      }
    }
    return {
      text: newText,
      locale,
      title,
      delay,
    };
  }
}
export function formatRelativeTime(
  options: RelativeTimeOptions,
  now = Date.now(),
  preferAbsolute = false,
) {
  const reference = options.to !== undefined ? +resolveTime(options.to, !!options.unix) : now;
  if (!Number.isFinite(reference)) return;
  const result = new RelativeTimeFormat(options, reference, preferAbsolute).resolve();
  if (result && options.to !== undefined) result.delay = Infinity;
  return result;
}
