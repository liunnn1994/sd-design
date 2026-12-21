import { useState } from 'react';
import { createRoot } from 'react-dom/client';

import { RelativeTime } from '../../src/relative-time/index.js';
import '../../styles/relative-time.scss';
function Example() {
  const [showTooltip, setShowTooltip] = useState(true);
  const [animated, setAnimated] = useState(true);
  const [invalid, setInvalid] = useState(false);
  const [datetime] = useState(() =>
    new Date(Date.now() - 12000).toISOString().replace('.000Z', '.0Z'),
  );
  const [event, setEvent] = useState('');
  if (location.search === '?unix')
    return <RelativeTime lang="en" unix date={10} to={30} format="relative" animated={false} />;
  return (
    <>
      <button onClick={() => setAnimated(!animated)}>切换动画</button>
      <button onClick={() => setInvalid(!invalid)}>切换时间</button>
      <button onClick={() => setShowTooltip(!showTooltip)}>切换提示</button>
      <RelativeTime
        showTooltip={showTooltip}
        datetime={invalid ? '2026-02-30T00:00:00Z' : datetime}
        lang="en"
        animated={animated}
        onRelativeTimeUpdated={(e) => setEvent(e.newText)}
      >
        待定
      </RelativeTime>
      <output>{event}</output>
    </>
  );
}
createRoot(document.getElementById('root')!).render(
  location.search === '?spring-threshold' || location.search === '?fall-threshold' ? (
    <RelativeTime
      datetime={
        location.search === '?spring-threshold'
          ? '2026-03-08T03:30:00-04:00'
          : '2026-10-31T01:30:00-04:00'
      }
      threshold="P1D"
      timeZone="America/New_York"
      lang="en"
      year="numeric"
      animated={false}
    />
  ) : location.search === '?month-threshold' || location.search === '?future-month-threshold' ? (
    <RelativeTime
      datetime={
        location.search === '?future-month-threshold'
          ? '2026-03-30T12:00:00Z'
          : '2026-02-28T12:00:00Z'
      }
      timeZone="UTC"
      threshold="P1M"
      year="numeric"
      lang="en"
      animated={false}
    />
  ) : location.search === '?inherited' ? (
    <>
      <section lang="en">
        <RelativeTime
          date={new Date('2020-10-22T12:00:00Z')}
          format="datetime"
          year="numeric"
          animated={false}
        />
      </section>
      <section lang="fr" />
    </>
  ) : location.search === '?preferred' ? (
    <RelativeTime
      datetime="2027-01-01T00:01:00Z"
      lang="en-US"
      timeZone="UTC"
      hourCycle="h23"
      animated={false}
    />
  ) : location.search === '?rtl' ? (
    <section dir="rtl">
      {[true, false].map((animated) => (
        <RelativeTime
          key={String(animated)}
          datetime="2026-06-01T01:23:00Z"
          format="datetime"
          absoluteFormat="compact"
          lang="ar-EG-u-nu-arab"
          timeZone="UTC"
          hourCycle="h23"
          animated={animated}
          showTooltip={false}
        />
      ))}
    </section>
  ) : location.search === '?year-boundary' ? (
    <RelativeTime
      datetime="2026-09-12T12:00:00Z"
      format="datetime"
      timeZone="UTC"
      lang="en-US"
      animated={false}
    />
  ) : (
    <Example />
  ),
);
