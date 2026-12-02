import type { DurationFormatOptions } from './duration-format-ponyfill.js';

import DurationFormat from './duration-format-ponyfill.js';
import { createCache, dateTimeFormat } from './intl-cache.js';
// ISO permits a fraction only on the last (smallest) specified unit.
const quantity = String.raw`(\d+(?:[.,]\d+(?=[YMWDHS]$))?)`;
const durationRe = new RegExp(
  `^[-+]?P(?=\\d|T\\d)(?:${quantity}Y)?(?:${quantity}M)?(?:${quantity}W)?(?:${quantity}D)?(?:T(?=\\d)(?:${quantity}H)?(?:${quantity}M)?(?:${quantity}S)?)?$`,
);

// `DurationFormat` normalizes its options on construction, so reuse one instance
// per (locale, options) combination rather than rebuilding it on every format.
const durationFormats = createCache<DurationFormat>();

// The option fields `DurationFormat` recognizes, in a fixed order. The cache key
// is built by reading only these fields so it is a faithful, semantic key: it
// ignores unrelated properties and never invokes caller-defined `toJSON`
// (unlike `JSON.stringify`), which would otherwise mis-key formatters or throw
// on circular structures for this public API.
const durationFormatOptionFields = [
  'style',
  'years',
  'yearsDisplay',
  'months',
  'monthsDisplay',
  'weeks',
  'weeksDisplay',
  'days',
  'daysDisplay',
  'hours',
  'hoursDisplay',
  'minutes',
  'minutesDisplay',
  'seconds',
  'secondsDisplay',
  'milliseconds',
  'millisecondsDisplay',
] as const;

function durationFormatKey(locale: string, opts: DurationFormatOptions): string {
  let key = locale;
  for (const field of durationFormatOptionFields) {
    key += `\u0000${opts[field] ?? ''}`;
  }
  return key;
}
export const unitNames = [
  'year',
  'month',
  'week',
  'day',
  'hour',
  'minute',
  'second',
  'millisecond',
] as const;
export type Unit = (typeof unitNames)[number];

export const isDuration = (str: string) => durationRe.test(str);
type Sign = -1 | 0 | 1;

// https://tc39.es/proposal-temporal/docs/duration.html
export class Duration {
  readonly sign: Sign;
  readonly blank: boolean;

  constructor(
    public readonly years = 0,
    public readonly months = 0,
    public readonly weeks = 0,
    public readonly days = 0,
    public readonly hours = 0,
    public readonly minutes = 0,
    public readonly seconds = 0,
    public readonly milliseconds = 0,
  ) {
    // Account for -0
    this.years ||= 0;
    this.sign ||= Math.sign(this.years) as Sign;
    this.months ||= 0;
    this.sign ||= Math.sign(this.months) as Sign;
    this.weeks ||= 0;
    this.sign ||= Math.sign(this.weeks) as Sign;
    this.days ||= 0;
    this.sign ||= Math.sign(this.days) as Sign;
    this.hours ||= 0;
    this.sign ||= Math.sign(this.hours) as Sign;
    this.minutes ||= 0;
    this.sign ||= Math.sign(this.minutes) as Sign;
    this.seconds ||= 0;
    this.sign ||= Math.sign(this.seconds) as Sign;
    this.milliseconds ||= 0;
    this.sign ||= Math.sign(this.milliseconds) as Sign;
    this.blank = this.sign === 0;
  }

  abs() {
    return new Duration(
      Math.abs(this.years),
      Math.abs(this.months),
      Math.abs(this.weeks),
      Math.abs(this.days),
      Math.abs(this.hours),
      Math.abs(this.minutes),
      Math.abs(this.seconds),
      Math.abs(this.milliseconds),
    );
  }

  static from(durationLike: unknown): Duration {
    if (typeof durationLike === 'string') {
      const str = String(durationLike).trim();
      const factor = str.startsWith('-') ? -1 : 1;
      const fields = str.match(durationRe)?.slice(1);
      if (!fields) return new Duration();
      const [seconds, fraction = ''] = (fields.pop() ?? '').split(/[.,]/);
      const parts = fields.map((value) => Number(value?.replace(',', '.') || 0) * factor);
      parts.push(Number(seconds) * factor, Number(fraction.padEnd(3, '0').slice(0, 3)) * factor);
      return new Duration(...parts);
    } else if (typeof durationLike === 'object') {
      const { years, months, weeks, days, hours, minutes, seconds, milliseconds } =
        durationLike as Record<string, number>;
      return new Duration(years, months, weeks, days, hours, minutes, seconds, milliseconds);
    }
    throw new RangeError('invalid duration');
  }

  static compare(one: unknown, two: unknown, now: number): -1 | 0 | 1 {
    const oneApplied = Math.abs(applyDuration(now, Duration.from(one)).getTime() - now);
    const twoApplied = Math.abs(applyDuration(now, Duration.from(two)).getTime() - now);
    return oneApplied > twoApplied ? -1 : oneApplied < twoApplied ? 1 : 0;
  }

  toLocaleString(locale: string, opts: DurationFormatOptions) {
    const key = durationFormatKey(locale, opts);
    let format = durationFormats.get(key);
    if (!format) durationFormats.set(key, (format = new DurationFormat(locale, opts)));
    return format.format(this);
  }
}

function shiftCalendar(instant: number, months: number, days: number, timeZone?: string): number {
  if (!months && !days) return instant;
  const shifted = new Date(wallClockTime(new Date(instant), timeZone));
  if (months) {
    const day = shifted.getUTCDate();
    shifted.setUTCMonth(shifted.getUTCMonth() + months + 1, 0);
    shifted.setUTCDate(Math.min(day, shifted.getUTCDate()));
  }
  const wall = +shifted + days * msPerDay;
  if (timeZone === 'UTC') return wall;
  // Use the earlier instant in a fold and advance across a gap, like a local Date setter.
  const candidate = wall - utcOffset(wall - msPerDay, timeZone);
  if (wallClockTime(new Date(candidate), timeZone) === wall) return candidate;
  const alternate = wall - utcOffset(wall + msPerDay, timeZone);
  return wallClockTime(new Date(alternate), timeZone) === wall
    ? alternate
    : Math.max(candidate, alternate);
}

export function applyDuration(date: Date | number, duration: Duration, timeZone = 'UTC'): Date {
  const months = duration.years * 12 + duration.months;
  const days = duration.weeks * 7 + duration.days;
  const elapsed =
    duration.hours * 3600000 +
    duration.minutes * 60000 +
    duration.seconds * 1000 +
    duration.milliseconds;
  const past = duration.sign < 0;
  const start = past ? shiftCalendar(Number(date) + elapsed, 0, days, timeZone) : Number(date);
  const whole = Math.trunc(months);
  let anchor = shiftCalendar(start, whole, past ? 0 : days, timeZone);
  if (months !== whole) {
    const next = shiftCalendar(start, whole + Math.sign(months), past ? 0 : days, timeZone);
    anchor += (next - anchor) * Math.abs(months - whole);
  }
  return new Date(anchor + (past ? 0 : elapsed));
}

export function elapsedTime(
  date: Date,
  precision: Unit = 'second',
  now = Date.now(),
  timeZone?: string,
): Duration {
  return elapsedTimeParts(date, precision, now, timeZone).duration;
}

export function elapsedTimeParts(date: Date, precision: Unit, now: number, timeZone?: string) {
  const delta = date.getTime() - now;
  const sign = Math.sign(delta);
  let ms = Math.abs(delta);
  let month = 0;
  let monthChangeBefore: ((end: number) => number) | undefined;
  if (ms >= 27 * msPerDay) {
    const from = new Date(wallClockTime(new Date(now), timeZone));
    const to = new Date(wallClockTime(date, timeZone));
    let months =
      (to.getUTCFullYear() - from.getUTCFullYear()) * 12 + to.getUTCMonth() - from.getUTCMonth();
    const candidateMonths = months;
    let anchor = shiftCalendar(now, months, 0, timeZone);
    if ((anchor - +date) * sign > 0) {
      months -= sign;
      anchor = shiftCalendar(now, months, 0, timeZone);
    }
    month = Math.abs(months);
    if (month) ms = Math.abs(+date - anchor);
    if (timeZone !== 'UTC' && candidateMonths) {
      monthChangeBefore = (end) => {
        // The candidate can become a full month even when the current remainder uses another anchor.
        const candidates = [candidateMonths];
        if (months && months !== candidateMonths) candidates.push(months);
        return Math.min(
          ...candidates.map((count) =>
            firstChange(now, end, (time) => shiftCalendar(time, count, 0, timeZone) - time),
          ),
        );
      };
    }
  }
  const sec = Math.floor(ms / 1000);
  const min = Math.floor(sec / 60);
  const hr = Math.floor(min / 60);
  const day = Math.floor(hr / 24);
  const year = Math.floor(month / 12);
  const i = unitNames.indexOf(precision);
  const duration = new Duration(
    i >= 0 ? year * sign : 0,
    i >= 1 ? (month - year * 12) * sign : 0,
    precision === 'week' ? Math.floor(day / 7) * sign : 0,
    i >= 3 ? day * sign : 0,
    i >= 4 ? (hr - day * 24) * sign : 0,
    i >= 5 ? (min - hr * 60) * sign : 0,
    i >= 6 ? (sec - min * 60) * sign : 0,
    i >= 7 ? (ms - sec * 1000) * sign : 0,
  );
  return { duration, remainder: ms, monthChangeBefore };
}

const msPerDay = 24 * 60 * 60 * 1000;

// Wall-clock time of `date` in `timeZone` (or the local zone), read as if it were UTC
function wallClockTime(date: Date, timeZone?: string | undefined): number {
  if (timeZone === 'UTC') return Number(date);
  if (!timeZone) return Number(date) - date.getTimezoneOffset() * 60 * 1000;
  const parts = dateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    era: 'short',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) =>
    Number(parts.find((part) => part.type === type)?.value);
  // Era years count 1 BC, 2 BC, ... back from 1 AD, without a year zero
  const year =
    parts.find((part) => part.type === 'era')?.value === 'BC' ? 1 - get('year') : get('year');
  // Not Date.UTC, which reads years 0-99 as 1900-1999
  const wallClock = new Date(0);
  wallClock.setUTCFullYear(year, get('month') - 1, get('day'));
  wallClock.setUTCHours(get('hour'), get('minute'), get('second'), date.getMilliseconds());
  return Number(wallClock);
}

function calendarDaysBetween(a: Date, b: Date, timeZone?: string | undefined): number {
  return Math.abs(
    Math.floor(wallClockTime(b, timeZone) / msPerDay) -
      Math.floor(wallClockTime(a, timeZone) / msPerDay),
  );
}

function utcOffset(time: number, timeZone?: string | undefined): number {
  return wallClockTime(new Date(time), timeZone) - time;
}

// The interval is bounded to one local day, so an offset change can be located by bisection.
export function firstChange(start: number, end: number, read: (time: number) => number): number {
  const before = read(start);
  if (end <= start || read(end) === before) return Infinity;
  let changed = end;
  let unchanged = start;
  while (changed - unchanged > 1) {
    const mid = Math.floor((unchanged + changed) / 2);
    if (read(mid) === before) unchanged = mid;
    else changed = mid;
  }
  return changed - start;
}

export function msUntilOffsetChange(now: number, end: number, timeZone?: string): number {
  if (timeZone === 'UTC') return Infinity;
  return firstChange(now, end, (time) => utcOffset(time, timeZone));
}

// Real time until the calendar date changes in either direction, following offset changes such as DST
export function msUntilNextDay(now: Date | number, timeZone?: string | undefined): number {
  const start = Number(now);
  let offset = utcOffset(start, timeZone);
  const today = Math.floor((start + offset) / msPerDay);
  const nextDay = (today + 1) * msPerDay;
  let time = start;
  for (let i = 0; i < 3; i++) {
    const midnight = nextDay - offset;
    const change = msUntilOffsetChange(time, midnight, timeZone);
    if (!Number.isFinite(change)) return midnight - start;
    time += change;
    offset = utcOffset(time, timeZone);
    if (Math.floor((time + offset) / msPerDay) !== today) return time - start;
  }
  return time - start;
}

export interface RoundingOpts {
  relativeTo: Date | number;
  // Exact date, as durations from elapsedTime are truncated to their precision
  date: Date | number;
  timeZone?: string | undefined;
}

const carryMilliseconds = 900;
const carrySeconds = 55;
const carryMinutes = 55;

export function roundToSingleUnit(
  duration: Duration,
  { relativeTo = Date.now(), date, timeZone }: Partial<RoundingOpts> = {},
): Duration {
  relativeTo = new Date(relativeTo);
  if (duration.blank) return duration;
  const sign = duration.sign;
  const years = Math.abs(duration.years);
  let months = Math.abs(duration.months);
  let weeks = Math.abs(duration.weeks);
  let days = Math.abs(duration.days);
  let hours = Math.abs(duration.hours);
  let minutes = Math.abs(duration.minutes);
  let seconds = Math.abs(duration.seconds);
  let milliseconds = Math.abs(duration.milliseconds);

  if (milliseconds >= carryMilliseconds) seconds += Math.round(milliseconds / 1000);
  if (seconds || minutes || hours || days || weeks || months || years) {
    milliseconds = 0;
  }

  if (seconds >= carrySeconds) minutes += Math.round(seconds / 60);
  if (minutes || hours || days || weeks || months || years) seconds = 0;

  if (minutes >= carryMinutes) hours += Math.round(minutes / 60);
  if (hours || days || weeks || months || years) minutes = 0;

  if ((days || hours >= 21) && !weeks && !months && !years) {
    // "yesterday" is a calendar day, not 24 hours, and a 23 hour DST day can span two dates
    const calendarDays = calendarDaysBetween(
      relativeTo,
      date === undefined ? applyDuration(relativeTo, duration) : new Date(date),
      timeZone,
    );
    if (calendarDays) {
      days = calendarDays;
    } else {
      // Keep hours on the same local date, including a 25-hour DST day.
      hours += days * 24;
      days = 0;
    }
  } else if (days && hours >= 12) {
    days += Math.round(hours / 24);
  } else if (!days && hours >= 21) {
    days += Math.round(hours / 24);
  }
  if (days || weeks || months || years) hours = 0;

  if (days >= 6 && !months && !years) weeks += Math.round(days / 7);
  if (years) months = 0;
  if (years || months) weeks = 0;
  if (years || months || weeks) days = 0;

  return new Duration(
    years * sign,
    months * sign,
    weeks * sign,
    days * sign,
    hours * sign,
    minutes * sign,
    seconds * sign,
    milliseconds * sign,
  );
}

export function getRelativeTimeUnit(
  duration: Duration,
  opts?: Partial<RoundingOpts>,
): [number, Intl.RelativeTimeFormatUnit] {
  return getSingleUnit(roundToSingleUnit(duration, opts));
}

// Unit of a duration already rounded by roundToSingleUnit, which is not idempotent
export function getSingleUnit(rounded: Duration): [number, Intl.RelativeTimeFormatUnit] {
  if (rounded.blank) return [0, 'second'];
  for (const unit of unitNames) {
    if (unit === 'millisecond') continue;
    const val = rounded[`${unit}s` as keyof Duration] as number;
    if (val) return [val, unit];
  }
  return [0, 'second'];
}
