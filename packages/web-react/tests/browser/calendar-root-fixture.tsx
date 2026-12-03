import type { CalendarEventInput, CalendarExposed, CalendarProps } from '@sdata/web-react/calendar';

import { Calendar } from '@sdata/web-react/calendar';
import { useRef, useState } from 'react';
const events = [{ id: 0, title: 'Meeting', start: '2026-11-03 10:00', end: '2026-11-03 11:00' }];

export function CalendarIndexFixture() {
  const api = useRef<CalendarExposed>(null);
  const [input, setInput] = useState(() => [
    { title: 'All-day spanning', start: '2025-01-07', end: '2025-01-09', allDay: true },
    { title: 'Timed spanning', start: '2025-01-08 10:00', end: '2025-01-10 11:00' },
    ...Array.from({ length: 98 }, (_, index) => ({
      title: `Earlier event ${index}`,
      start: '2024-01-01 10:00',
      end: '2024-01-01 11:00',
    })),
  ]);
  return (
    <>
      <button
        onClick={() =>
          setInput([
            ...input,
            { title: 'New appointment', start: '2025-01-08 08:00', end: '2025-01-08 09:00' },
          ])
        }
      >
        Add event at the index threshold
      </button>
      <button onClick={() => api.current?.view.next()}>Next day</button>
      <Calendar
        ref={api}
        style={{ height: 400 }}
        view="day"
        viewDate="2025-01-08"
        allDayEvents
        events={input}
      />
    </>
  );
}

export function CalendarRootFixture() {
  const creation = new URLSearchParams(location.search).get('creation');
  const delayed =
    creation === 'delayed' || creation === 'delayed-with-id' || creation === 'keep-meta';
  const api = useRef<CalendarExposed>(null);
  const [input, setInput] = useState<CalendarEventInput[]>(events);
  const pendingSave = useRef<{ finish: () => void; writeBack: () => void; fail: () => void }>(null);
  const [undoResult, setUndoResult] = useState<boolean>();
  const [ready, setReady] = useState(0);
  const [mounted, setMounted] = useState(true);
  const [diy, setDiy] = useState(false);
  const [custom, setCustom] = useState(false);
  const [wholeCell, setWholeCell] = useState(false);
  const [clicks, setClicks] = useState(0);
  const [callbackPayload, setCallbackPayload] = useState('');
  const [selected, setSelected] = useState('');
  const [view, setView] = useState('');
  const onEventCreated: NonNullable<CalendarProps['onEventCreated']> = (draft, confirmSaved) => {
    const { id, start, end, title } = draft;
    if (creation === 'rejected') {
      setInput(events.map((event) => ({ ...event })));
    } else if (creation === 'refreshed') {
      setInput([
        ...events,
        { id: 'refreshed-meeting', start, end, title, content: 'Different agenda' },
      ]);
    } else if (delayed) {
      confirmSaved?.begin();
      const saved =
        creation === 'keep-meta'
          ? { ...draft, id: 'saved-meeting', title: 'Saved meeting' }
          : { id: 'saved-meeting', start, end, title };
      let writeBack = saved;
      pendingSave.current = {
        finish: () => {
          writeBack = confirmSaved?.commit(saved) ?? saved;
        },
        writeBack: () => setInput([...events, writeBack]),
        fail: () => confirmSaved?.cancel(),
      };
    } else if (creation === 'assigned') {
      confirmSaved?.begin();
      void Promise.resolve({ id: 'saved-meeting', start, end, title: title?.trim() }).then(
        (saved) => {
          const committed = confirmSaved?.commit(saved) ?? saved;
          setInput((current) => [...current, committed]);
        },
      );
    } else {
      setInput((current) => [...current, { id, start, end, title }]);
    }
  };
  return (
    <>
      <button
        onClick={() =>
          api.current!.view.createEvent({
            id:
              creation === 'rejected'
                ? 0
                : creation === 'delayed-with-id' || creation === 'keep-meta'
                  ? 'saved-meeting'
                  : creation
                    ? undefined
                    : 'new-meeting',
            start: '2026-11-03 12:00',
            end: '2026-11-03 13:00',
            title: creation === 'assigned' ? ' New meeting ' : 'New meeting',
            content: 'Draft agenda',
          })
        }
      >
        Create meeting
      </button>
      {delayed && (
        <>
          <button onClick={() => pendingSave.current!.finish()}>Finish save</button>
          <button onClick={() => setInput(api.current!.view.events.map((event) => ({ ...event })))}>
            Echo draft from parent
          </button>
          <button
            onClick={() =>
              setInput(
                api.current!.view.events.map(({ id, start, end, title }) => ({
                  id,
                  start,
                  end,
                  title,
                })),
              )
            }
          >
            Echo draft business fields
          </button>
          <button onClick={() => pendingSave.current!.writeBack()}>Write back save</button>
          <button onClick={() => pendingSave.current!.fail()}>Fail save</button>
        </>
      )}
      <button onClick={() => api.current!.view.events[0].delete(3)}>Delete meeting</button>
      <button onClick={() => setInput([{ ...events[0], title: 'Restored meeting' }])}>
        Restore meeting from parent
      </button>
      <button
        onClick={() => {
          const view = api.current!.view;
          view.updateEvent(view.events[0], { title: 'Edited meeting' });
        }}
      >
        Edit meeting
      </button>
      <button
        onClick={() => setInput(input.map((event) => ({ ...event, title: 'Parent update' })))}
      >
        Replace title from parent
      </button>
      <button onClick={() => setUndoResult(api.current!.view.undo())}>Undo action</button>
      <output data-testid="undo-result">{String(undoResult)}</output>
      <output data-testid="controlled-event-ids">{input.map((event) => event.id).join(',')}</output>
      <output data-testid="controlled-event-title">{String(input[0]?.title ?? '')}</output>
      <button onClick={() => api.current?.view.scrollToTime(600)}>Scroll ten</button>
      <button onClick={() => api.current?.view.scrollTop()}>Scroll top</button>
      <button onClick={() => api.current?.view.next()}>API next</button>
      <button onClick={() => setMounted(!mounted)}>Mount</button>
      <button onClick={() => setDiy(!diy)}>DIY</button>
      <button onClick={() => setCustom(!custom)}>Custom</button>
      <button onClick={() => setWholeCell(!wholeCell)}>Whole cell</button>
      {mounted && (
        <Calendar
          ref={api}
          id="calendar-root"
          className="custom-root"
          aria-label="Appointments"
          style={{ width: 700, height: 400 }}
          locale="en"
          view="week"
          viewDate="2026-11-03"
          events={input}
          onEventCreated={onEventCreated}
          onUpdateEvents={(next) =>
            setInput(next.map(({ id, start, end, title }) => ({ id, start, end, title })))
          }
          editableEvents
          weekNumbers
          onReady={({ config }) => {
            if (config.ready) setReady((n) => n + 1);
          }}
          onUpdateView={setView}
          onUpdateSelectedDate={(date) => setSelected(date.toISOString())}
          onCellClick={({ cell, view, cursor }) => {
            setClicks((count) => count + 1);
            setCallbackPayload(`${view.id}:${cell.start.getDate()}:${cursor.date instanceof Date}`);
          }}
          onEventClick={({ e, event }) =>
            setCallbackPayload(`${e.type}:${event.title}:${event._.duration}`)
          }
          renderCell={
            wholeCell ? (cell) => <b data-testid="whole-cell">{cell.start.getDate()}</b> : undefined
          }
          renderEventCount={wholeCell ? () => <b data-testid="hidden-count">hidden</b> : undefined}
          renderDiy={
            diy
              ? (calendar) => (
                  <button data-testid="diy" onClick={() => calendar.view.switch('day')}>
                    {calendar.view.id}
                  </button>
                )
              : undefined
          }
          renderTitle={
            custom
              ? (current) => (
                  <span data-testid="title">
                    {current.id}:{current.events.length}
                  </span>
                )
              : undefined
          }
          renderEvent={custom ? (event) => <b data-testid="event">{event.title}</b> : undefined}
          renderWeekNumber={
            custom ? (number) => <b data-testid="week-number">W{number}</b> : undefined
          }
        />
      )}
      <output data-testid="ready">{ready}</output>
      <output data-testid="view">{view}</output>
      <output data-testid="selected">{selected}</output>
      <output data-testid="clicks">{clicks}</output>
      <output data-testid="callback-payload">{callbackPayload}</output>
    </>
  );
}
