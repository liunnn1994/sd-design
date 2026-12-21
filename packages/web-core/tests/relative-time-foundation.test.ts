import assert from 'node:assert/strict';
import { test } from 'node:test';

import DurationFormat from '../dist/relative-time/duration-format-ponyfill.js';
import { applyDuration, Duration, isDuration } from '../dist/relative-time/duration.js';
import {
  formatRelativeTime,
  isValidDateTimeFormat,
  relativeTimeDatetime,
} from '../dist/relative-time/foundation.js';
import { relativeTimeParts, relativeTimeRuns } from '../dist/relative-time/numbers.js';

test('relative, duration, micro and absolute modes share calendar and title rules', () => {
  const now = Date.UTC(2026, 1, 15);
  const base = { date: new Date(now - 12000), lang: 'en', timeZone: 'UTC' };
  assert.equal(formatRelativeTime(base, now)?.text, '12 seconds ago');
  assert.equal(formatRelativeTime({ ...base, format: 'duration' }, now)?.text, '12 seconds');
  assert.equal(formatRelativeTime({ ...base, format: 'elapsed' }, now)?.text, '12s');
  assert.equal(formatRelativeTime({ ...base, format: 'micro' }, now)?.text, '1m');
  assert.match(
    formatRelativeTime({ ...base, threshold: 'PT1S', absoluteFormat: 'compact' }, now)!.text,
    /Feb 14, 2026/,
  );
  assert.equal(formatRelativeTime({ datetime: 'invalid' }, now), null);
  assert.equal(formatRelativeTime({ ...base, title: 'custom' }, now)?.title, 'custom');
});
test('numeric fields preserve literal text, digit scripts and leading zeroes', () => {
  const parts = relativeTimeParts('منذ ٠٣:٠٩!', 'ar-EG');
  const rendered = parts
    .map((p) =>
      p.value === undefined ? p.text : new Intl.NumberFormat(p.locale, p.format).format(p.value),
    )
    .join('');
  assert.equal(rendered, 'منذ ٠٣:٠٩!');
});

test('keeps clock fields and decimal separators together without grouping adjacent words', () => {
  const runs = relativeTimeRuns('منذ ٠٣:٠٩:٠٢٫٥، بعد ١ يوم', 'ar-EG');
  assert.deepEqual(
    runs.map(({ numeric, parts }) => [numeric, parts.map(({ text }) => text).join('')]),
    [
      [false, 'منذ '],
      [true, '٠٣:٠٩:٠٢٫٥'],
      [false, '، بعد '],
      [false, '١'],
      [false, ' يوم'],
    ],
  );
});

test('calendar rounding crosses the DST boundary in the requested time zone', () => {
  const now = Date.parse('2026-03-08T08:00:00Z');
  const options = {
    datetime: '2026-03-09T07:00:00Z',
    lang: 'en',
    timeZone: 'America/Los_Angeles',
  } as const;
  assert.equal(formatRelativeTime(options, now)?.text, 'tomorrow');
  assert.equal(
    formatRelativeTime({ ...options, format: 'datetime', absoluteFormat: 'compact' }, now)?.delay,
    3600000,
  );
});

test('future automatic dates wake just inside the strict relative threshold', () => {
  const now = Date.UTC(2026, 5, 1);
  const options = { date: new Date(now + 70000), threshold: 'PT1M', lang: 'en' };
  for (const format of ['auto', 'relative'] as const) {
    for (const absoluteFormat of [undefined, 'compact'] as const) {
      const input = { ...options, format, absoluteFormat };
      const delay = formatRelativeTime(input, now)!.delay;
      assert.equal(delay, 10001);
      assert.equal(formatRelativeTime(input, now + delay)!.text, 'in 1 minute');
    }
  }
  assert.equal(
    formatRelativeTime({ ...options, format: 'datetime', year: 'numeric' }, now)!.delay,
    Infinity,
  );
});

test('week precision keeps completed weeks after the larger units', () => {
  const now = Date.UTC(2026, 6, 1);
  const base = { lang: 'en', timeZone: 'UTC', precision: 'week' } as const;
  for (const [days, duration, relative] of [
    [-14, '2 weeks', '2 weeks ago'],
    [20, '2 weeks', 'in 2 weeks'],
    [6, '0 weeks', 'this week'],
  ] as const) {
    const input = { ...base, date: new Date(now + days * 86400000) };
    assert.equal(formatRelativeTime({ ...input, format: 'duration' }, now)?.text, duration);
    assert.equal(formatRelativeTime({ ...input, format: 'relative' }, now)?.text, relative);
  }
  const date = new Date(now - 44 * 86400000);
  assert.match(
    formatRelativeTime({ ...base, date, format: 'duration' }, now)!.text,
    /1 month.*2 weeks/,
  );
  assert.equal(
    formatRelativeTime(
      { ...base, date: new Date(now - 14 * 86400000), format: 'duration', precision: 'day' },
      now,
    )?.text,
    '14 days',
  );
});

test('compact time uses the same hour cycle as its title', () => {
  const date = new Date('2026-09-12T17:30:00Z');
  for (const [hourCycle, time] of [
    ['h23', '17:30'],
    ['h12', '5:30 PM'],
  ] as const) {
    const display = formatRelativeTime(
      {
        date,
        lang: 'en-US',
        timeZone: 'UTC',
        format: 'datetime',
        absoluteFormat: 'compact',
        hourCycle,
      },
      +date,
    )!;
    assert.ok(display.text.includes(time), display.text);
    assert.ok(display.title.includes(time), display.title);
  }
});

test('implicit years change at midnight in the display time zone', () => {
  for (const [timeZone, midnight] of [
    ['UTC', '2027-01-01T00:00:00Z'],
    ['America/New_York', '2027-01-01T05:00:00Z'],
  ]) {
    const boundary = Date.parse(midnight);
    const input = { datetime: '2026-09-12', lang: 'en-US', timeZone, format: 'datetime' } as const;
    const before = formatRelativeTime(input, boundary - 1000)!;
    assert.doesNotMatch(before.text, /2026/);
    assert.equal(before.delay, 1000);
    const after = formatRelativeTime(input, boundary)!;
    assert.match(after.text, /2026/);
    assert.equal(after.delay, Infinity);
    for (const year of ['numeric', '2-digit', ''] as const) {
      assert.equal(formatRelativeTime({ ...input, year }, boundary - 1000)!.delay, Infinity);
    }
    const next = { ...input, datetime: '2027-04-15' };
    assert.equal(formatRelativeTime(next, boundary - 1000)!.delay, 1000);
    assert.doesNotMatch(formatRelativeTime(next, boundary)!.text, /2027/);
  }
});

test('thresholds compare the timestamp before applying display precision or decomposing months', () => {
  const now = Date.UTC(2026, 1, 1);
  const base = { lang: 'en-US', timeZone: 'UTC', absoluteFormat: 'compact' } as const;
  for (const format of ['auto', 'relative', 'micro'] as const) {
    for (const sign of [-1, 1]) {
      const date = new Date(now + sign * 12 * 3600000);
      const input = { ...base, date, format, threshold: 'PT1H', precision: 'day' } as const;
      assert.equal(
        formatRelativeTime(input, now)?.text,
        formatRelativeTime({ ...input, format: 'datetime' }, now)?.text,
      );
    }
    const input = { ...base, datetime: '2026-03-03T01:00:00Z', format, threshold: 'P30D' };
    assert.equal(formatRelativeTime(input, now)?.text, 'Mar 3, 2026');
  }
  // From February 1, one calendar month spans 31 days back and 28 days forward.
  for (const [days, relative] of [
    [-30, true],
    [-31, false],
    [27, true],
    [28, false],
  ] as const) {
    const input = { ...base, date: new Date(now + days * 86400000), threshold: 'P1M' };
    const absoluteText = formatRelativeTime({ ...input, format: 'datetime' }, now)?.text;
    assert.equal(formatRelativeTime(input, now)?.text !== absoluteText, relative);
  }
  const atLimit = { ...base, date: new Date(now + 3600000), threshold: 'PT1H' } as const;
  assert.equal(
    formatRelativeTime(atLimit, now)?.text,
    formatRelativeTime({ ...atLimit, format: 'datetime' }, now)?.text,
  );
  assert.equal(formatRelativeTime({ ...atLimit, format: 'micro' }, now)?.text, '1h');
  assert.equal(
    formatRelativeTime({ ...atLimit, date: new Date(now + 3599999) }, now)?.text,
    'in 1 hour',
  );
});

test('long intervals on a single local date stay in hours in both directions', () => {
  const midnight = Date.UTC(2026, 5, 1),
    late = midnight + 23 * 3600000;
  const options = { lang: 'en', timeZone: 'UTC' };
  assert.equal(
    formatRelativeTime({ ...options, date: new Date(late) }, midnight)?.text,
    'in 23 hours',
  );
  assert.equal(
    formatRelativeTime({ ...options, date: new Date(midnight) }, late)?.text,
    '23 hours ago',
  );
  assert.equal(
    formatRelativeTime({ ...options, date: new Date(late + 3600000) }, midnight)?.text,
    'tomorrow',
  );
});

test('preferred absolute dates refresh when a future date becomes today', () => {
  const midnight = Date.UTC(2027, 0, 1);
  const options = {
    date: new Date(midnight + 60000),
    lang: 'en-US',
    timeZone: 'UTC',
    hourCycle: 'h23',
  } as const;
  const before = formatRelativeTime(options, midnight - 1000, true)!;
  assert.match(before.text, /2027/);
  assert.equal(before.delay, 1000);
  assert.equal(formatRelativeTime(options, midnight, true)?.text, 'Today 00:01 UTC');
});

test('countdowns wake on entry to a finer unit and fractional durations refresh at least every second', () => {
  const now = Date.UTC(2026, 0, 1);
  for (const distance of [3600000, 3600500, 60000]) {
    const options = { date: new Date(now + distance), lang: 'en' };
    const first = formatRelativeTime(options, now)!;
    assert.ok(first.delay <= (distance >= 3600000 ? 60000 : 1000));
  }
  const value = formatRelativeTime(
    { date: new Date(now - 7200123), format: 'duration', precision: 'millisecond' },
    now,
  )!;
  assert.ok(value.delay > 0 && value.delay <= 1000);
});

test('month-end arithmetic clamps dates and multi-unit durations use complete calendar anniversaries', () => {
  const january = Date.UTC(2026, 0, 31);
  assert.equal(
    applyDuration(january, Duration.from('P1M')).toISOString(),
    '2026-02-28T00:00:00.000Z',
  );
  assert.equal(
    applyDuration(Date.UTC(2024, 1, 29), Duration.from('P1Y')).toISOString(),
    '2025-02-28T00:00:00.000Z',
  );
  const base = { lang: 'en', timeZone: 'UTC', datetime: '2026-03-01T00:00:00Z' };
  assert.equal(formatRelativeTime(base, january)?.text, 'next month');
  assert.equal(
    formatRelativeTime({ ...base, threshold: 'P1M', absoluteFormat: 'compact' }, january)?.text,
    'Mar 1, 2026',
  );
  const start = Date.UTC(2026, 5, 1);
  assert.equal(
    formatRelativeTime(
      { ...base, date: new Date(start + 360 * 86400000), format: 'duration' },
      start,
    )?.text,
    '11 months, 26 days',
  );
  assert.equal(
    formatRelativeTime({ ...base, date: new Date(Date.UTC(2027, 5, 1)), format: 'duration' }, start)
      ?.text,
    '1 year',
  );
});

test('threshold parser preserves fractional seconds and rejects missing components', () => {
  for (const invalid of ['P', 'PT', 'P1DT']) assert.equal(isDuration(invalid), false);
  for (const valid of ['P0D', 'PT0S', 'PT0.5S']) assert.ok(isDuration(valid));
  assert.equal(applyDuration(0, Duration.from('PT0.5S')).getTime(), 500);
  assert.equal(applyDuration(0, new Duration(0, 0, 0, 0, 0, 0, 0, -500)).getTime(), -500);
  assert.notEqual(Duration.compare({ milliseconds: 500 }, { seconds: 0 }, 0), 0);
  const base = { date: new Date(10000), lang: 'en', timeZone: 'UTC' };
  assert.equal(
    formatRelativeTime({ ...base, threshold: 'PT0.5S' }, 0)?.text,
    formatRelativeTime({ ...base, threshold: 'PT0S' }, 0)?.text,
  );
  assert.equal(formatRelativeTime({ ...base, threshold: 'PT' }, 0)?.text, 'in 10 seconds');
});

test('requested duration field styles override the overall style', () => {
  const format = new DurationFormat('en', {
    style: 'short',
    years: 'long',
    months: 'long',
    weeks: 'long',
    days: 'long',
  });
  assert.match(format.format(new Duration(2, 3, 4, 5)), /2 years.*3 months.*4 weeks.*5 days/);
});

test('locale, empty fields and micro precision are honored', () => {
  const now = Date.UTC(2026, 0, 31, 17);
  const base = {
    date: new Date(now),
    format: 'datetime',
    timeZone: 'UTC',
    lang: 'en-US-u-hc-h12',
  } as const;
  assert.match(formatRelativeTime({ ...base, hour: 'numeric' }, now)!.text, /5 PM/);
  assert.equal(
    formatRelativeTime({ ...base, timeZone: 'Europe/Londn' }, now)?.text,
    formatRelativeTime({ ...base, timeZone: undefined }, now)?.text,
  );
  assert.equal(
    formatRelativeTime({ ...base, weekday: '', day: '', month: '', year: '' }, now)?.text,
    '',
  );
  assert.equal(
    formatRelativeTime({ ...base, format: 'micro', precision: 'second' }, now)?.text,
    '0s',
  );
  assert.equal(
    formatRelativeTime(
      { ...base, date: new Date(now - 31 * 86400000), format: 'micro', tense: 'future' },
      now,
    )!.text,
    'in 0m',
  );
  assert.equal(relativeTimeParts('一二秒钟前', 'zh-CN-u-nu-hanidec')[0].value, 12);
});

test('rounded relative text is sampled within one second of a carry', () => {
  const now = Date.UTC(2026, 5, 1);
  for (const [offset, precision, change, before, after] of [
    [-6894000, 'second', 1000, '1 hour ago', '2 hours ago'],
    [6898000, 'second', 3001, 'in 2 hours', 'in 1 hour'],
    [-6894899, 'millisecond', 1, '1 hour ago', '2 hours ago'],
    [6900000, 'minute', 1, 'in 2 hours', 'in 1 hour'],
  ] as const) {
    const input = { date: new Date(now + offset), precision, lang: 'en', timeZone: 'UTC' };
    const initial = formatRelativeTime(input, now)!;
    assert.equal(initial.text, before);
    assert.equal(initial.delay, 1000);
    assert.equal(
      formatRelativeTime(input, now + Math.ceil(change / initial.delay) * initial.delay)?.text,
      after,
    );
  }
});

test('rounded weeks within one month stay weeks', () => {
  const start = Date.UTC(2026, 5, 1);
  const end = Date.UTC(2026, 5, 26);
  for (const [now, target, label] of [
    [start, end, 'in 4 weeks'],
    [end, start, '4 weeks ago'],
  ] as const)
    assert.equal(
      formatRelativeTime({ date: new Date(target), lang: 'en', timeZone: 'UTC' }, now)?.text,
      label,
    );
});

test('calendar thresholds and month remainders use zoned instants', () => {
  const now = Date.parse('2026-01-30T20:00:00-08:00');
  const base = { lang: 'en', timeZone: 'America/Los_Angeles', threshold: 'P1M' };
  assert.doesNotMatch(
    formatRelativeTime({ ...base, datetime: '2026-02-28T08:00:00-08:00' }, now)!.text,
    /^on /,
  );
  assert.match(
    formatRelativeTime({ ...base, datetime: '2026-02-28T20:00:00-08:00' }, now)!.text,
    /^on /,
  );
  for (const [from, to] of [
    ['2026-02-08T08:00:00-05:00', '2026-03-08T08:00:00-04:00'],
    ['2026-02-08T02:30:00-05:00', '2026-03-08T03:30:00-04:00'],
  ])
    assert.equal(
      +applyDuration(Date.parse(from), Duration.from('P1M'), 'America/New_York'),
      Date.parse(to),
    );
  const october = Date.parse('2026-10-01T01:30:00-04:00');
  for (const [offset, label] of [
    ['-04:00', '1 month'],
    ['-05:00', '1 month, 1 hour'],
  ])
    assert.equal(
      formatRelativeTime(
        {
          datetime: '2026-11-01T01:30:00' + offset,
          format: 'duration',
          lang: 'en',
          timeZone: 'America/New_York',
        },
        october,
      )?.text,
      label,
    );
});

test('a zone name can stand alone and fractional thresholds retain their unit', () => {
  assert.equal(
    formatRelativeTime(
      {
        date: new Date(0),
        format: 'datetime',
        year: '',
        month: '',
        day: '',
        weekday: '',
        timeZoneName: 'short',
        timeZone: 'UTC',
        lang: 'en',
      },
      0,
    )?.text,
    'UTC',
  );
  for (const [iso, ms] of [
    ['PT1.5H', 5400000],
    ['PT1H0,5M', 3630000],
    ['P0.5W', 302400000],
  ] as const)
    assert.equal(+applyDuration(0, Duration.from(iso)), ms);
  assert.equal(isDuration('PT0.5H2M'), false);
  assert.match(
    formatRelativeTime({ date: new Date(6000000), threshold: 'PT1.5H', lang: 'en' }, 0)!.text,
    /^on /,
  );
});

test('duration refresh follows the hour after a calendar month in Lord Howe', () => {
  const now = Date.parse('2026-11-03T12:59:59+11:00');
  const input = {
    datetime: '2026-10-03T12:00:00+10:30',
    timeZone: 'Australia/Lord_Howe',
    lang: 'en',
    format: 'duration',
    precision: 'hour',
  } as const;
  assert.equal(formatRelativeTime(input, now)?.text, '1 month');
  assert.equal(formatRelativeTime(input, now)?.delay, 1000);
  assert.equal(formatRelativeTime(input, now + 1000)?.text, '1 month, 1 hour');
});

test('past month threshold can reenter the relative range at midnight', () => {
  const now = Date.parse('2026-03-30T23:59:59Z');
  const input = {
    datetime: '2026-02-28T12:00:00Z',
    threshold: 'P1M',
    timeZone: 'UTC',
    year: 'numeric',
    lang: 'en',
  } as const;
  assert.equal(formatRelativeTime(input, now)?.text, 'on Feb 28, 2026');
  assert.equal(formatRelativeTime(input, now)?.delay, 1000);
  assert.equal(formatRelativeTime(input, now + 1000)?.text, '4 weeks ago');
  assert.equal(formatRelativeTime(input, Date.UTC(2026, 4, 1))?.delay, Infinity);
});

test('calendar days and weeks use the local clock across DST', () => {
  const now = Date.parse('2026-03-07T12:00:00-05:00');
  const base = { datetime: '2026-03-08T12:00:00-04:00', timeZone: 'America/New_York', lang: 'en' };
  assert.match(formatRelativeTime({ ...base, threshold: 'P1D' }, now)!.text, /^on /);
  assert.equal(formatRelativeTime({ ...base, threshold: 'PT24H' }, now)?.text, 'tomorrow');
  assert.equal(
    +applyDuration(now, Duration.from('P1W'), base.timeZone),
    Date.parse('2026-03-14T12:00:00-04:00'),
  );
  assert.equal(
    +applyDuration(Date.parse(base.datetime), Duration.from('-P1D'), base.timeZone),
    now,
  );
});

test('calendar thresholds wake at source and projected DST transitions', () => {
  for (const [start, datetime, before, after] of [
    ['2026-11-01T01:59:59-04:00', '2026-10-31T01:30:00-04:00', 'on Oct 31, 2026', 'yesterday'],
    ['2026-03-07T02:59:59-05:00', '2026-03-08T03:30:00-04:00', 'tomorrow', 'on Mar 8, 2026'],
  ] as const) {
    const now = Date.parse(start);
    const input = {
      datetime,
      threshold: 'P1D',
      timeZone: 'America/New_York',
      lang: 'en',
      year: 'numeric',
    } as const;
    assert.equal(formatRelativeTime(input, now)?.text, before);
    assert.equal(formatRelativeTime(input, now)?.delay, 1000);
    assert.equal(formatRelativeTime(input, now + 1000)?.text, after);
  }
});

test('the repeated hour can restart the calendar month remainder', () => {
  const now = Date.parse('2026-11-01T01:59:59-04:00');
  const input = {
    datetime: '2026-10-01T01:30:00-04:00',
    format: 'duration',
    precision: 'hour',
    timeZone: 'America/New_York',
    lang: 'en',
  } as const;
  assert.equal(formatRelativeTime(input, now)?.text, '1 month');
  assert.equal(formatRelativeTime(input, now)?.delay, 1000);
  assert.equal(formatRelativeTime(input, now + 1000)?.text, '31 days');
});

test('calendar scheduling recomputes at midnight and at a projected month offset change', () => {
  for (const [start, options, before, after] of [
    [
      '2026-02-28T23:59:59Z',
      { datetime: '2026-03-30T12:00:00Z', timeZone: 'UTC', threshold: 'P1M', year: 'numeric' },
      'on Mar 30, 2026',
      'in 4 weeks',
    ],
    [
      '2026-03-30T23:59:59Z',
      { datetime: '2026-02-28T12:15:00Z', timeZone: 'UTC', format: 'duration', precision: 'hour' },
      '1 month, 11 hours',
      '30 days, 11 hours',
    ],
    [
      '2026-02-08T02:59:59-05:00',
      {
        datetime: '2026-03-08T03:30:00-04:00',
        timeZone: 'America/New_York',
        format: 'duration',
        precision: 'hour',
      },
      '27 days, 23 hours',
      '1 month',
    ],
  ] as const) {
    const now = Date.parse(start);
    const input = { ...options, lang: 'en' };
    assert.equal(formatRelativeTime(input, now)?.text, before);
    assert.equal(formatRelativeTime(input, now + 1000)?.text, after);
    assert.equal(formatRelativeTime(input, now)?.delay, 1000);
  }
});

test('impossible dates use the same rejection in formatting and the time attribute', () => {
  for (const invalid of ['2026-02-30T00:00:00Z', '2026-02-29', '2026-04-31T24:00:00Z']) {
    assert.equal(isValidDateTimeFormat(invalid), false);
    assert.equal(relativeTimeDatetime(undefined, invalid), undefined);
    assert.equal(formatRelativeTime({ datetime: invalid }, 0), null);
  }
  for (const valid of [
    '2024-02-29T24:00:00Z',
    '2026-01',
    '+002024-02-29T00:00:00+10:00',
    '0000-02-29',
  ]) {
    assert.ok(isValidDateTimeFormat(valid));
    assert.equal(relativeTimeDatetime(undefined, valid), valid);
    assert.ok(formatRelativeTime({ datetime: valid }, 0));
  }
});

test('micro honors relative style and uses the shared subsecond cadence', () => {
  const base = { format: 'micro', lang: 'en', tense: 'future', formatStyle: 'long' } as const;
  assert.equal(formatRelativeTime({ ...base, date: new Date(120000) }, 0)?.text, 'in 2 minutes');
  assert.equal(
    formatRelativeTime({ ...base, date: new Date(123), precision: 'millisecond' }, 0)?.text,
    'in 0.123 seconds',
  );
  assert.equal(
    formatRelativeTime({ ...base, date: new Date(-123), precision: 'millisecond' }, 0)?.text,
    'in 0 seconds',
  );
  for (const format of ['micro', 'elapsed', 'duration'] as const)
    assert.equal(
      formatRelativeTime({ format, precision: 'millisecond', date: new Date(-1) }, 0)?.delay,
      16,
    );
  assert.equal(formatRelativeTime({ format: 'micro', date: new Date(0) }, 0)?.delay, 1000);
});

test('one to three fractional digits preserve the instant and native attribute', () => {
  const now = Date.parse('2026-06-01T10:00:00Z');
  for (const [fraction, milliseconds] of [
    ['1', 100],
    ['12', 120],
    ['123', 123],
  ] as const) {
    const datetime = '2026-06-01T10:00:00.' + fraction + 'Z';
    assert.ok(isValidDateTimeFormat(datetime));
    assert.equal(relativeTimeDatetime(undefined, datetime), datetime);
    assert.equal(
      formatRelativeTime(
        { datetime, format: 'duration', precision: 'millisecond', lang: 'en' },
        now,
      )?.text,
      `${milliseconds} milliseconds`,
    );
  }
  for (const invalid of [
    '2026-02-30T10:00:00.1Z',
    '2026-06-01T10:00:00.1234Z',
    '2026-06-01T24:00:00.1Z',
  ])
    assert.equal(isValidDateTimeFormat(invalid), false);
});

test('distant relative and micro text do not need near-target ticks', () => {
  const now = Date.UTC(2026, 5, 8, 12);
  const lastWeek = new Date(now - 7 * 86400000);
  const base = { lang: 'en', timeZone: 'UTC' };
  assert.equal(formatRelativeTime({ ...base, date: lastWeek }, now)?.text, 'last week');
  assert.equal(formatRelativeTime({ ...base, date: lastWeek }, now)?.delay, 60000);
  const micro = { ...base, format: 'micro', precision: 'millisecond' } as const;
  assert.equal(formatRelativeTime({ ...micro, date: lastWeek }, now)?.text, '1w');
  assert.equal(formatRelativeTime({ ...micro, date: lastWeek }, now)?.delay, 60000);
  assert.equal(
    formatRelativeTime({ ...micro, date: new Date(now + 2 * 86400000 + 250) }, now)?.delay,
    250,
  );
  assert.equal(formatRelativeTime({ ...micro, date: new Date(now + 1250) }, now)?.delay, 251);
  assert.equal(formatRelativeTime({ ...micro, date: new Date(now + 999) }, now)?.delay, 16);
});

test('epoch timestamps use explicit units and fixed references do not schedule updates', () => {
  assert.equal(relativeTimeDatetime(0, undefined, true), '1970-01-01T00:00:00.000Z');
  assert.equal(relativeTimeDatetime(10, undefined), '1970-01-01T00:00:00.010Z');
  assert.equal(
    formatRelativeTime({ date: 10, to: 30, unix: true, format: 'relative' })?.delay,
    Infinity,
  );
  assert.equal(formatRelativeTime({ date: 10, to: NaN }), undefined);
});
