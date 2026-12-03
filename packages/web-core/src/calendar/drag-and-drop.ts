import type { CalendarDragHost, CalendarDragAdapter } from './drag-host.js';
import type { CalendarEvent, CalendarId, CalendarCell, CalendarDragData } from './types.js';
type CalendarDragEvent = DragEvent;

import { eventRangeViolatesAllowEvents } from './special-hours-allow-events.js';
import { minutesToPercentage, pxToPercentage, percentageToMinutes } from './utils/conversions.js';

/**
 * Events drag and drop composable.
 */

export function createCalendarDragSession(
  createState: <State extends object>(state: State) => State = (state) => state,
) {
  const viewBeforeDrag = createState({ id: null as string | null, date: null as Date | null }); // To go back if cancelling.
  let viewChanged = false;
  let cancelViewChange = true;
  let preview: HTMLDivElement | undefined;
  let previewSource:
    | { duration: number; grabAt: number; schedule: CalendarEvent['schedule'] }
    | undefined;
  const clearPreview = () => {
    preview?.remove();
    preview = undefined;
  };
  const dragOverCell = createState({
    el: null as HTMLElement | null,
    cell: null as CalendarCell | null,
    timeout: undefined as ReturnType<typeof setTimeout> | undefined,
    calendarUid: null as CalendarId | null,
  });
  function clearDragHover() {
    clearPreview();
    clearTimeout(dragOverCell.timeout);
    if (dragOverCell.cell) {
      dragOverCell.cell!.highlighted = false;
      dragOverCell.cell!.highlightedSchedule = null;
    }
    Object.assign(dragOverCell, {
      el: null as HTMLElement | null,
      cell: null as CalendarCell | null,
      timeout: undefined as ReturnType<typeof setTimeout> | undefined,
      calendarUid: null as CalendarId | null,
    });
  }
  const dragging = createState({
    eventId: null as CalendarId | null,
    fromCalendar: null as CalendarId | null,
    toCalendar: null as CalendarId | null,
    removeSource: null as (() => void) | null,
  });

  return function createDragAndDrop(calendar: CalendarDragHost, adapter: CalendarDragAdapter) {
    const { config, view, eventsManager, emit, uid: calendarUid } = calendar;
    const prefixCls = calendar.prefixCls;
    let disposed = false;
    let dragVisualTimer: ReturnType<typeof setTimeout> | undefined;
    let dragElement: HTMLElement | null = null;
    function clearDragVisual() {
      clearTimeout(dragVisualTimer);
      dragVisualTimer = undefined;
      dragElement?.classList.remove(`${prefixCls}__event--dragging-original`);
      dragElement?.classList.remove(`${prefixCls}__event--dragging-ghost`);
      dragElement = null;
    }
    adapter.onDispose(() => {
      disposed = true;
      clearDragVisual();
      if (dragOverCell.calendarUid === calendarUid || dragging.fromCalendar === calendarUid)
        clearDragHover();
      if (dragging.fromCalendar === calendarUid) {
        previewSource = undefined;
        Object.assign(dragging, {
          eventId: null,
          fromCalendar: null,
          toCalendar: null,
          removeSource: null,
        });
      } else if (dragging.toCalendar === calendarUid) dragging.toCalendar = null;
    });

    /**
     * Calculate event start time based on cursor position.
     * When click and drag an event the cursor can be anywhere in the event,
     * when dropping the event, we need to subtract the cursor position in the event.
     *
     * @param {Object} e The associated DOM event.
     */
    const getEventStart = (e: CalendarDragEvent, cursorGrabAt: number) => {
      const isHzl = config.horizontal;
      const { clientX, clientY } = e;
      // currentTarget is the cell DOM node, whereas target is whatever DOM node we drop the event on.
      const { top, left } = (e.currentTarget as HTMLElement).getBoundingClientRect();

      if (isHzl) {
        const x = clientX - left - cursorGrabAt;
        return percentageToMinutes(
          (x * 100) / (e.currentTarget as HTMLElement).clientWidth,
          config,
        );
      } else {
        const y = clientY - top - cursorGrabAt;
        return percentageToMinutes(pxToPercentage(y, e.currentTarget as HTMLElement), config);
      }
    };

    /**
     * On drop, update event start and end times in the event.
     * When the event comes from an external source, it may contain a duration in minutes without dates.
     *
     * @param {Object} e The associated DOM event.
     * @param {Object} transferData The transfer data from the HTML5 dragging event.
     * @param {Date} cellDate The hovered cell starting date.
     */
    const computeNewEventStartEnd = (
      e: CalendarDragEvent,
      transferData: { duration?: number; start?: Date; end?: Date },
      cellDate: Date,
      grabAt = ~~e.dataTransfer!.getData('cursor-grab-at'),
    ) => {
      // If no duration calculate it from event end - event start
      // before we modify the start and end.
      const duration =
        transferData.duration ||
        deltaMinutes(transferData.start, transferData.end) ||
        config.timeStep;

      // Force the start of the event at previous midnight minimum.
      let startTimeMinutes = Math.max(getEventStart(e, grabAt), 0);

      // On drop, snap to time every X minutes if the option is on.
      if (config.snapToInterval) {
        const plusHalfSnapTime = startTimeMinutes + config.snapToInterval / 2;
        startTimeMinutes = plusHalfSnapTime - (plusHalfSnapTime % config.snapToInterval);
      }

      const start = new Date(new Date(cellDate).setMinutes(startTimeMinutes));
      // Force the end of the event at next midnight maximum.
      const endTimeMinutes = Math.min(startTimeMinutes + duration, 24 * 60);
      const end = new Date(new Date(cellDate).setMinutes(endTimeMinutes));

      return { start, end };
    };

    // Convert milliseconds to minutes.
    const deltaMinutes = (date1?: Date, date2?: Date) =>
      Math.round(((date2?.getTime() ?? NaN) - (date1?.getTime() ?? NaN)) / 60000);

    const scheduleTarget = (e: CalendarDragEvent) =>
      (e.target as HTMLElement).closest<HTMLElement>('[data-schedule]');

    const dropSchedule = (e: CalendarDragEvent) => {
      const schedule = scheduleTarget(e)?.dataset.schedule;
      return schedule
        ? (config.schedules?.find((item) => String(item.id) === schedule)?.id ?? schedule)
        : undefined;
    };

    const isDropBlocked = (
      start: Date,
      end: Date,
      schedule: CalendarId | undefined | null,
      allDay: boolean,
    ) =>
      !allDay &&
      config.time &&
      !!config.specialHoursDisallowed?.hasAny &&
      eventRangeViolatesAllowEvents({
        start,
        end,
        schedule,
        disallowed: config.specialHoursDisallowed,
        hasSchedules: !!config.schedules?.length,
      });

    const formatTime = (minutes: number) => {
      const hour = Math.floor(minutes / 60);
      const minute = String(minutes % 60).padStart(2, '0');
      if (config.twelveHour) {
        const meridiem = hour % 24 < 12 ? calendar.texts?.am || 'AM' : calendar.texts?.pm || 'PM';
        return `${hour % 12 || 12}:${minute} ${meridiem}`;
      }
      return `${String(hour).padStart(2, '0')}:${minute}`;
    };

    /**
     * On event drag start, only possible if editableEvent is true.
     * /!\ This is using the native HTML5 drag & drop.
     *
     * @param {Object} e The associated DOM event.
     * @param {Object} event The event being dragged.
     */
    const eventDragStart = (e: CalendarDragEvent, event: CalendarEvent) => {
      // Cancel the drag if trying to drag event from a text selection or from the resizer.
      if ((e.target as Node).nodeType === 3 || calendar.touch.isResizingEvent)
        return e.preventDefault();

      e.dataTransfer!.effectAllowed = 'move';
      e.dataTransfer!.dropEffect = 'move';

      // Fix for Chrome on Windows: use a small transparent image as drag image
      // const img = new Image()
      // img.src = 'data:image/gifbase64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7' // 1px transparent GIF
      // try {
      //   // Some browsers might not support this, so use try/catch
      //   e.dataTransfer!.setDragImage(img, 0, 0)
      // }
      // catch (err) {
      //   console.warn('Failed to set drag image:', err)
      // }

      // Transfer the event's data to the receiver (when successfully drag & dropping out of Calendar).
      // Notice: in Firefox the drag is prevented if there is no dataTransfer.setData().
      const cleanEvent = {
        ...event,
        _: { id: event._.id, duration: deltaMinutes(event.start, event.end) },
      };

      try {
        e.dataTransfer!.setData('text/plain', ''); // Add fallback data type for Chrome.
        e.dataTransfer!.setData('event', JSON.stringify(cleanEvent));
        // When click and drag an event the cursor can be anywhere in the event,
        // when later dropping the event, we need to subtract the cursor position in the event.
        // Use offsetX for horizontal layout, offsetY for vertical.
        e.dataTransfer!.setData(
          'cursor-grab-at',
          String(config.horizontal ? e.offsetX : e.offsetY),
        ); // In pixels.
      } catch (err) {
        console.warn('Calendar: Failed to set drag data:', err);
        return e.preventDefault(); // Prevent drag if we can't set the data.
      }

      dragging.eventId = event._.id;
      dragging.fromCalendar = calendarUid;
      previewSource = {
        duration: cleanEvent._.duration,
        grabAt: ~~(config.horizontal ? e.offsetX : e.offsetY),
        schedule: event.schedule,
      };
      dragging.removeSource = () => {
        if (disposed) return;
        // Moving is governed by drag eligibility, independently of the delete control.
        const index = config.events.findIndex((item) => item._.id === event._.id);
        if (index === -1) return;
        eventsManager.clearUndo();
        config.events.splice(index, 1);
        emit('update:events', config.events);
        emit('event-delete', event);
      };

      // Emit `event-drag-start` and return the updated event.
      // `external` is when the event is not coming from this Calendar instance.
      emit('event-drag-start', {
        e,
        event,
      });

      // Add CSS class to the event clone and original for styling while dragging.
      clearDragVisual();
      const eventDomNode = (e.target as HTMLElement).closest<HTMLElement>(`.${prefixCls}__event`);
      dragElement = eventDomNode;
      eventDomNode!.classList.add(`${prefixCls}__event--dragging-ghost`); // Add a class to the dragging clone.
      // Update classes right after the dragging clone is created.
      dragVisualTimer = setTimeout(() => {
        dragVisualTimer = undefined;
        eventDomNode!.classList.add(`${prefixCls}__event--dragging-original`); // Add a class to the original event.
        eventDomNode!.classList.remove(`${prefixCls}__event--dragging-ghost`); // Remove the ghost class.
      }, 0);

      viewChanged = false;
      Object.assign(viewBeforeDrag, { id: view.id, date: view.firstCellDate });

      cancelViewChange = true; // Re-init the cancel view: should cancel unless a cell received the event.

      calendar.touch.isDraggingEvent = true; // For the global dragging class and cursor.
    };

    /**
     * On event drag end, when releasing the event.
     *
     * @param {Object} event The event being dragged.
     */
    const eventDragEnd = (e: CalendarDragEvent, event: CalendarEvent) => {
      clearDragHover();
      previewSource = undefined;
      dragging.eventId = null;

      clearDragVisual();

      // When dropping the event, cancel view change if no cell received the event (in cellDragDrop).
      if (viewChanged && cancelViewChange && viewBeforeDrag.id) {
        view.switch(viewBeforeDrag.id!, viewBeforeDrag.date!);
      }

      // Emit `event-drag-end` and return the updated event.
      // `external` is when the event is not coming from this Calendar instance.
      emit('event-drag-end', {
        e,
        event,
        external: dragging.fromCalendar !== calendarUid,
      });

      dragging.fromCalendar = null;
      dragging.toCalendar = null;
      dragging.removeSource = null;
      calendar.touch.isDraggingEvent = false; // For the global dragging class and cursor.
    };

    /**
     * On cell/schedule enter with a dragging event.
     * Highlight the cell, and if on `years`, `year`, `month` view,
     * set a timer to go deeper on drag hold over this cell.
     *
     * @param {Object} e The associated DOM event.
     * @param {Object} cell The cell component's $data.
     * @param {Date} cellDate The hovered cell starting date.
     */
    const cellDragEnter = (e: CalendarDragEvent, cell: CalendarCell) => {
      const { start: cellDate } = cell;
      const target = e.currentTarget;

      // Cancel dragEnter event if hovering a child.
      if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) return;
      if (
        target === dragOverCell.el ||
        !(target as HTMLElement).classList.contains(`${prefixCls}__cell`)
      )
        return false;

      // Un-highlight the previous cell.
      if (dragOverCell.el) dragOverCell.cell!.highlighted = false;
      clearPreview();

      Object.assign(dragOverCell, {
        el: target,
        cell,
        calendarUid,
        timeout: clearTimeout(dragOverCell.timeout),
      });
      cell.highlighted = true;

      // On `years`, `year` & `month` views, go to narrower view on drag and hold.
      if (['years', 'year', 'month'].includes(view.id)) {
        dragOverCell.timeout = setTimeout(() => {
          if (view.narrowerView) {
            viewChanged = true;
            view.switch(view.narrowerView, cellDate);
          }
        }, 2000);
      }
    };

    /**
     * On cell/schedule drag over, highlight the cell being hovered,
     * Useful when starting to drag event on the same cell/schedule it's in.
     * Warning: This is fired repeatedly as long as you stay over this cell/schedule.
     *
     * @param {Object} e The associated DOM event.
     * @param {Object} cell The cell component's $data.
     * @param {Date} cellDate The hovered cell starting date.
     * @param {Number|String} schedule The optional schedule being hovered if any.
     */
    const cellDragOver = (e: CalendarDragEvent, cell: CalendarCell, allDay = false) => {
      const { schedule } = cell;
      e.preventDefault();
      cell.highlighted = true;
      if (schedule || schedule === 0) cell.highlightedSchedule = schedule;

      // Native drag data can only be read at drop, so preview internal drags from the session.
      if (!previewSource) return;
      const range = allDay
        ? { start: cell.start, end: cell.end }
        : computeNewEventStartEnd(e, previewSource, cell.start, previewSource.grabAt);
      const target = e.currentTarget as HTMLElement;
      const lane = scheduleTarget(e);
      const container = lane && target.contains(lane) ? lane : target;
      const destination = dropSchedule(e) ?? previewSource.schedule ?? null;
      const blocked = isDropBlocked(range.start, range.end, destination, allDay);
      const overlap =
        !blocked &&
        eventsManager.getEventsInRange(range.start, range.end, {
          excludeIds:
            dragging.fromCalendar === calendarUid && dragging.eventId !== null
              ? [dragging.eventId]
              : [],
          schedule: destination,
          background: false,
          exactTime: config.time && !allDay,
          allDay,
        }).length > 0;
      if (!preview || preview.parentElement !== container) {
        clearPreview();
        preview = target.ownerDocument.createElement('div');
        preview.className = `${prefixCls}__drop-preview`;
        preview.setAttribute('role', 'status');
        const label = target.ownerDocument.createElement('span');
        label.className = `${prefixCls}__drop-preview-label`;
        preview.append(label);
        container.append(preview);
      }
      const nextDay = new Date(cell.start).setHours(24, 0, 0, 0);
      const start =
        range.start.getTime() >= nextDay
          ? 1440
          : range.start.getHours() * 60 + range.start.getMinutes();
      const end =
        range.end.getTime() >= nextDay ? 1440 : range.end.getHours() * 60 + range.end.getMinutes();
      const time =
        allDay || !config.time
          ? calendar.texts?.allDay || 'All day'
          : `${formatTime(start)} – ${formatTime(end)}`;
      const label = blocked
        ? `${time} · ${calendar.texts?.dropBlocked || 'Unavailable time'}`
        : overlap
          ? `${time} · ${calendar.texts?.dropOverlap || 'Overlapping event'}`
          : time;
      const previewLabel = preview.firstElementChild!;
      if (previewLabel.textContent !== label) previewLabel.textContent = label;
      preview.dataset.conflict = blocked ? 'blocked' : overlap ? 'overlap' : '';
      if (!allDay && config.time && ['day', 'days', 'week'].includes(view.id)) {
        const from = Math.max(0, Math.min(100, minutesToPercentage(start, config)));
        const to = Math.max(from, Math.min(100, minutesToPercentage(end, config)));
        Object.assign(
          preview.style,
          config.horizontal
            ? { left: `${from}%`, right: 'auto', width: `${to - from}%` }
            : { top: `${from}%`, height: `${to - from}%` },
        );
      }
    };

    /**
     * When event drag leaves a cell/schedule.
     * Remove the cell/schedule highlighted state.
     * Warning: cell dragleave event happens AFTER another cell dragenter!
     *
     * @param {Object} e The associated DOM event.
     * @param {Object} cell The cell component's $data.
     */
    const cellDragLeave = (e: CalendarDragEvent, cell: CalendarCell) => {
      e.preventDefault();

      if ((e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) return;
      if (preview && (e.currentTarget as HTMLElement).contains(preview)) clearPreview();

      cell.highlightedSchedule = null;

      // Only cancel the timer if leaving the current cell to no other one.
      // If leaving this cell to enter another, a cancel is done in cellDragEnter,
      // and a new timer is started.
      if (dragOverCell.cell === cell) {
        clearTimeout(dragOverCell.timeout);
        Object.assign(dragOverCell, { el: null, cell: null, timeout: undefined });
        cell.highlighted = false;
      }
    };

    /**
     * On successful event drop into a cell/schedule.
     * Change the event start and end time and remove the event dragging state
     * and cell/schedule highlighted state.
     *
     * @param {Object} e The associated DOM event.
     * @param {Object} cell The cell component's $data.
     * @param {Boolean} allDay Whether the event is dropped as all-day.
     */
    const cellDragDrop = async (e: CalendarDragEvent, cell: CalendarCell, allDay = false) => {
      const sourceCalendar = dragging.fromCalendar;
      const sourceEventId = dragging.eventId;
      const removeSource = dragging.removeSource;
      const external = sourceCalendar !== calendarUid;
      // Needed to prevent navigation to the text set in dataTransfer from eventDragStart().
      e.preventDefault();
      clearPreview();

      clearTimeout(dragOverCell.timeout); // Clear the timer if dropping before it fires.
      Object.assign(dragOverCell, { el: null, cell: null, timeout: undefined });

      // Step 1: Extract the event data from the dataTransfer and cell data from the cell param.
      // ----------------------------------------------------
      const incomingEvent = JSON.parse(
        e.dataTransfer!.getData('event') || '{}',
      ) as CalendarDragData;
      if (incomingEvent.start) incomingEvent.start = new Date(incomingEvent.start); // Convert the string to Date.
      if (incomingEvent.end) incomingEvent.end = new Date(incomingEvent.end); // Convert the string to Date.

      // Step 2: Compute the new event start and end times from the dropped coords in cell.
      // ----------------------------------------------------
      let event: CalendarEvent | undefined;
      let newStart;
      let newEnd;
      if (allDay) {
        newStart = new Date(cell.start);
        newEnd = new Date(cell.end);
      } else
        ({ start: newStart, end: newEnd } = computeNewEventStartEnd(e, incomingEvent, cell.start));

      // Can drop on any DOM node, but look for a `schedule` in the ancestors and apply it if any.
      const newSchedule = dropSchedule(e);

      let onAcceptedDrop: (modifiedEvent: boolean | CalendarEvent | void) => void = () => {};

      // Step 3: Find the event in the config.events array (source of truth) if any and prepare the event
      // for drop approval request.
      // ----------------------------------------------------
      // The event is coming from this Calendar, find it in the events array.
      if (dragging.fromCalendar === calendarUid) {
        event = eventsManager.getEvent(incomingEvent._!.id!);

        if (event) {
          event._.dragging = false;

          onAcceptedDrop = (modifiedEvent) => {
            const before: Partial<CalendarEvent> = { ...event!, schedule: event!.schedule };
            event!.start = newStart;
            event!.end = newEnd;
            event!.allDay = allDay;
            if (newSchedule !== undefined) event!.schedule = newSchedule;
            // Allow event to be modified by the external handler except for the _ property.
            if (modifiedEvent && typeof modifiedEvent === 'object') {
              const { _, ...cleanModifiedEvent } = modifiedEvent;
              for (const key of Object.keys(cleanModifiedEvent)) {
                if (!Object.hasOwn(before, key)) before[key] = undefined;
              }
              Object.assign(event!, cleanModifiedEvent);
            }
            eventsManager.recordEventChange(event!, before);
          };
        } else {
          // Case where events are fetched from the backend and removed from the array when not in the view.
          // So it won't be found in the config.events array.
          // const duration = incomingEvent.endTimeMinutes - incomingEvent.startTimeMinutes
          // // Pass exactly the same event as it was before the view change (same eventId as well) except dates.
          // const { start, end, ...cleanIncomingEvent } = incomingEvent
          // event = eventsManager.createEvent(cellDate, duration, { ...cleanIncomingEvent, schedule })
        }
      }
      // If the event is not coming from this Calendar but from another Calendar or an external source,
      // create the event in this Calendar.
      else {
        event = {
          ...incomingEvent,
          start: newStart,
          end: newEnd,
          allDay,
          ...(newSchedule !== undefined && { schedule: newSchedule }),
          _: {
            id: incomingEvent._?.id || incomingEvent.id,
            duration: deltaMinutes(newStart, newEnd),
          },
          getOverlappingEvents: () => {
            return eventsManager.getEventsInRange(newStart, newEnd, {
              schedule: newSchedule,
              exactTime: true,
            });
          },
        } as CalendarEvent;
        onAcceptedDrop = (modifiedEvent) => {
          event = eventsManager.createEvent(event!, !removeSource);
          // Allow event to be modified by the external handler except for the _ property.
          if (modifiedEvent && typeof modifiedEvent === 'object') {
            const { _, ...cleanModifiedEvent } = modifiedEvent;
            Object.assign(event!, cleanModifiedEvent);
          }
        };
      }

      const scheduleForCheck =
        newSchedule !== undefined
          ? newSchedule
          : event?.schedule !== undefined
            ? event.schedule
            : incomingEvent?.schedule;
      // Step 4: Call the external event drop handler if any, to ask for drop approval.
      // Then update the event in the events array (source of truth).
      // ----------------------------------------------------
      let acceptDrop: boolean | CalendarEvent | void = true;
      const { drop: dropEventHandler } = config.eventListeners.event;
      if (isDropBlocked(newStart, newEnd, scheduleForCheck, allDay)) {
        acceptDrop = false;
      } else if (dropEventHandler) {
        // acceptDrop may be false, true or a modified event object.
        try {
          acceptDrop = await dropEventHandler({
            e,
            event: { ...event, start: newStart, end: newEnd, schedule: newSchedule },
            overlaps: event!.getOverlappingEvents({
              start: newStart,
              end: newEnd,
              schedule: newSchedule,
            }),
            cell,
            external,
          });
        } catch (error) {
          console.warn('Calendar: Event drop handler rejected the drop.', error);
          acceptDrop = false;
        }
        // Can externally use event.isOverlapping() to check if the event overlaps with other events.
      }
      // If the event drop is accepted, add the event to the events array (source of truth).
      if (disposed) return;
      if (acceptDrop !== false) {
        onAcceptedDrop(acceptDrop);
        if (event && external && removeSource) {
          eventsManager.clearUndo();
          removeSource();
        }
      }

      // Refresh event metadata so the index and display reflect the new position.
      if (event && acceptDrop !== false) {
        event._.settledAt = Date.now();
        eventsManager.refreshEventMeta(event);
      }

      cell.highlighted = false;
      cell.highlightedSchedule = null;
      if (dragging.fromCalendar === sourceCalendar && dragging.eventId === sourceEventId) {
        cancelViewChange = acceptDrop === false;
        dragging.toCalendar = acceptDrop === false ? null : calendarUid;
      }

      // Emit `event-dropped` and return the updated event.
      // `external` is when the event is not coming from this Calendar instance.
      emit('event-dropped', {
        e,
        cell,
        event,
        originalEvent: incomingEvent,
        external,
      });
    };

    return {
      eventDragStart,
      eventDragEnd,
      cellDragEnter,
      cellDragOver,
      cellDragLeave,
      cellDragDrop,
    };
  };
}
