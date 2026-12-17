import zhCN from '@sdata/web-core/locale/lang/zh-cn';
import { Calendar } from '@sdata/web-react/calendar';
import { ConfigProvider } from '@sdata/web-react/config-provider';
import { addI18nMessages, useLocale } from '@sdata/web-react/locale';
import { useState } from 'react';

export function CalendarLocaleRootFixture() {
  const week = new URLSearchParams(location.search).has('week');
  const view = week ? 'week' : 'month';
  const viewDate = week ? '2021-01-01' : '2025-01-08';
  const [message, setMessage] = useState(zhCN);
  const [locale, setLocale] = useState('en-us');
  const [showWeekNumbers, setShowWeekNumbers] = useState(week);
  const [size, setSize] = useState(0);
  return (
    <>
      <button
        onClick={() => setMessage({ ...zhCN, calendar: { ...zhCN.calendar, today: '回到今天' } })}
      >
        Provider message
      </button>
      <button
        onClick={() => {
          addI18nMessages(
            { 'calendar-test': { ...zhCN, locale: 'calendar-test' } },
            { overwrite: true },
          );
          useLocale('calendar-test');
        }}
      >
        Global language
      </button>
      <button
        onClick={() =>
          addI18nMessages(
            {
              'calendar-test': {
                ...zhCN,
                locale: 'calendar-test',
                calendar: { ...zhCN.calendar, today: '返回当天' },
              },
            },
            { overwrite: true },
          )
        }
      >
        Global message
      </button>
      <button onClick={() => setLocale('zh-cn')}>Chinese</button>
      <button onClick={() => setLocale('en')}>English alias</button>
      <button onClick={() => setSize(size + 1)}>Smaller</button>
      <button onClick={() => setShowWeekNumbers(!showWeekNumbers)}>Toggle week numbers</button>
      <ConfigProvider locale={message}>
        <Calendar
          id="provider"
          view={view}
          viewDate={viewDate}
          weekNumbers={showWeekNumbers}
          style={{ width: 800, height: 400 }}
        />
      </ConfigProvider>
      <Calendar
        id="english"
        view={view}
        viewDate={viewDate}
        weekNumbers={showWeekNumbers}
        locale={locale}
        sm={size > 0}
        xs={size > 1}
        style={{ width: 800, height: 400 }}
      />
      <Calendar
        id="global"
        view={view}
        viewDate={viewDate}
        weekNumbers={showWeekNumbers}
        startWeekOnSunday={week}
        style={{ width: 800, height: 400 }}
      />
    </>
  );
}
