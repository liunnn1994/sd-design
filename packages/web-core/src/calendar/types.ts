export type CalendarId = string | number;
export type CalendarConfirmSaved = {
  (id: CalendarId): void;
  begin(): void;
  commit<T extends CalendarEventInput & { id: CalendarId }>(saved: T): T;
  cancel(): void;
};
export interface CalendarRange {
  start: Date;
  end: Date;
  schedule?: CalendarId | null | undefined;
}
export interface SpecialHoursRange {
  from: number;
  to: number;
  class?: string;
  label?: string;
  allowEvents?: boolean;
}
export interface SpecialHoursDay {
  default: SpecialHoursRange[];
  schedules: Record<string, SpecialHoursRange[]>;
}
export type SpecialHours = Record<string, SpecialHoursDay>;
export interface DisallowedHours {
  hasAny: boolean;
  byWeekday: Record<
    string,
    { default?: SpecialHoursRange[]; schedules?: Record<string, SpecialHoursRange[]> }
  >;
}
export interface CalendarEventMeta {
  id: CalendarId;
  multiday: boolean;
  startFormatted: string;
  endFormatted: string;
  startMinutes: number;
  endMinutes: number;
  startTimeFormatted24: string;
  startTimeFormatted12: string;
  endTimeFormatted24: string;
  endTimeFormatted12: string;
  duration: number;
  cachedStart?: number;
  cachedEnd?: number;
  deleting?: boolean;
  deleted?: boolean;
  fireCreated?: boolean;
  dragging?: boolean;
  draggingGhost?: boolean;
  resizing?: boolean;
  settledAt?: number;
  $el?: HTMLElement | null;
  register?: (node: HTMLElement) => void;
  unregister?: () => void;
}
export interface CalendarEvent extends CalendarRange {
  [key: string]: unknown;
  _: CalendarEventMeta;
  title?: string;
  content?: string;
  class?: string;
  backgroundColor?: string;
  background?: boolean;
  color?: string;
  allDay?: boolean;
  recurring?: boolean;
  draggable?: boolean;
  resizable?: boolean;
  deletable?: boolean;
  delete: (stage?: number) => Promise<boolean | void>;
  isOverlapping: (at?: CalendarRange | null) => number;
  getOverlappingEvents: (at?: CalendarRange | null) => CalendarEvent[];
}
export interface CalendarEventInput {
  [key: string]: unknown;
  start: Date | string;
  end: Date | string;
  schedule?: CalendarId | null | undefined;
  allDay?: boolean;
  _?: CalendarEventMeta;
}
export interface CalendarDragData extends Partial<
  Pick<CalendarEvent, 'id' | 'title' | 'schedule' | 'allDay'>
> {
  start?: Date;
  end?: Date;
  duration?: number;
  _?: Partial<CalendarEventMeta>;
  [key: string]: unknown;
}
export interface CalendarEventInteraction<E extends Event = Event> {
  e: E;
  event: CalendarEvent;
}
export interface CalendarEventDragEnd extends CalendarEventInteraction<DragEvent> {
  external: boolean;
}
export interface CalendarEventResize extends CalendarEventInteraction<MouseEvent | TouchEvent> {
  overlaps: CalendarEvent[];
}
export interface CalendarEventResizeEnd extends CalendarEventResize {
  original: CalendarEvent | null;
}
export interface CalendarEventDrop {
  e: DragEvent;
  event: CalendarDragData &
    CalendarRange & {
      getOverlappingEvents: CalendarEvent['getOverlappingEvents'];
    };
  overlaps: CalendarEvent[];
  cell: CalendarCell;
  external: boolean;
}
export interface CalendarEventDropped {
  e: DragEvent;
  event: CalendarEvent | CalendarEventDrop['event'] | undefined;
  originalEvent: CalendarDragData;
  cell: CalendarCell;
  external: boolean;
}
export interface CalendarCell extends CalendarRange {
  highlighted?: boolean;
  highlightedSchedule?: CalendarId | null;
  isDisabled?: boolean;
}
export interface CalendarTexts {
  dropOverlap?: string;
  dropBlocked?: string;
  monthsGenitive?: string[];
  weekDays: string[];
  weekDaysShort: string[];
  weekDaysMin: string[];
  months: string[];
  years: string;
  year: string;
  month: string;
  week: string;
  day: string;
  days: string;
  today: string;
  noEvent: string;
  allDay: string;
  deleteEvent: string;
  createEvent: string;
  dateFormat: string;
  am: string;
  pm: string;
  truncations: boolean;
  dateLocale?: string;
}
export type CalendarEmit = (
  event:
    | 'event-created'
    | 'event-delete'
    | 'event-drag-end'
    | 'event-drag-start'
    | 'event-dropped'
    | 'ready'
    | 'update:events'
    | 'update:selectedDate'
    | 'update:view'
    | 'update:viewDate'
    | 'view-change',
  ...args: unknown[]
) => void;

export type CalendarListener = {
  bivarianceHack(
    ...args: unknown[]
  ): boolean | CalendarEvent | void | Promise<boolean | CalendarEvent | void>;
}['bivarianceHack'];

export type SpecialHoursInput = Record<
  string,
  | SpecialHoursRange
  | SpecialHoursRange[]
  | {
      default?: SpecialHoursRange | SpecialHoursRange[];
      schedules?: Record<string, SpecialHoursRange | SpecialHoursRange[]>;
    }
>;
