import {
  formatRelativeTime,
  isValidDateTimeFormat,
  RelativeTimeUpdatedEvent,
  type RelativeTimeOptions,
} from './foundation.js';
import { clearIntlCache } from './intl-cache.js';

export interface RelativeTimeDisplay {
  locale: string;
  text: string;
  title: string | undefined;
  event: RelativeTimeUpdatedEvent | null;
}

export function displayedTimeEvent(
  element: HTMLTimeElement,
  display: RelativeTimeDisplay | undefined,
  previous: RelativeTimeDisplay | undefined,
  title: string | undefined,
) {
  if (display || !previous) return display?.event;
  const text = element.textContent ?? '';
  const newTitle = title ?? '';
  if (previous.text !== text || (previous.title ?? '') !== newTitle)
    return new RelativeTimeUpdatedEvent(previous.text, text, previous.title ?? '', newTitle);
}

export function connectRelativeTime(
  element: HTMLTimeElement,
  read: () => RelativeTimeOptions,
  publish: (value: RelativeTimeDisplay | undefined) => void,
) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let active = true;
  let lastInput: string | undefined;
  let previous: RelativeTimeDisplay | undefined;
  const view = element.ownerDocument.defaultView;
  function inherited(name: string) {
    return (
      element.closest('[' + name + ']')?.getAttribute(name) ||
      element.ownerDocument.documentElement.getAttribute(name) ||
      undefined
    );
  }
  function update() {
    if (!active) return;
    clearTimeout(timer);
    const options = read();
    if (
      options.datetime &&
      options.datetime !== lastInput &&
      !isValidDateTimeFormat(options.datetime)
    ) {
      console.warn(
        'The datetime attribute must use the ECMAScript date-time string format: ' +
          options.datetime,
      );
    }
    lastInput = options.datetime;
    const cycle = options.hourCycle || inherited('hour-cycle');
    const doc = element.ownerDocument;
    const result = formatRelativeTime(
      {
        ...options,
        lang: options.lang || inherited('lang'),
        timeZone: options.timeZone || inherited('time-zone'),
        hourCycle:
          cycle === 'h11' || cycle === 'h12' || cycle === 'h23' || cycle === 'h24'
            ? cycle
            : undefined,
      },
      Date.now(),
      [doc.documentElement, doc.body].some(
        (node) => node?.getAttribute('data-prefers-absolute-time') === 'true',
      ),
    );
    if (!result) {
      previous = undefined;
      publish(undefined);
      return;
    }
    const oldText = previous?.text ?? element.textContent ?? '';
    const customTitle = options.showTooltip === false ? undefined : options.title;
    const oldTitle = (previous ? previous.title : customTitle) ?? '';
    const title =
      options.showTooltip === false
        ? undefined
        : (customTitle ?? (options.noTitle ? undefined : result.title));
    const newTitle = title ?? '';
    if (
      !previous ||
      previous.text !== result.text ||
      previous.title !== title ||
      previous.locale !== result.locale
    ) {
      const event =
        oldText !== result.text || oldTitle !== newTitle
          ? new RelativeTimeUpdatedEvent(oldText, result.text, oldTitle, newTitle)
          : null;
      previous = { locale: result.locale, text: result.text, title, event };
      publish(previous);
    }
    if (active && Number.isFinite(result.delay)) timer = setTimeout(update, result.delay);
  }
  function languageChanged() {
    clearIntlCache();
    update();
  }
  update();
  const ancestors = new Set<Node>();
  const observer =
    view &&
    new view.MutationObserver((records) => {
      const moved = records.some((record) =>
        Array.from(record.removedNodes).some((node) => ancestors.has(node)),
      );
      if (moved || (element.isConnected && !ancestors.has(element.ownerDocument.documentElement))) {
        observeAncestors();
        update();
      } else if (records.some((record) => record.type === 'attributes')) update();
    });
  function observeAncestors() {
    observer?.disconnect();
    ancestors.clear();
    for (let node: Element | null = element; node; node = node.parentElement) {
      ancestors.add(node);
      observer?.observe(node, {
        attributes: true,
        childList: node !== element,
        attributeFilter: ['lang', 'hour-cycle', 'time-zone', 'data-prefers-absolute-time'],
      });
    }
    if (!element.isConnected)
      observer?.observe(element.ownerDocument, { childList: true, subtree: true });
  }
  observeAncestors();
  view?.addEventListener('languagechange', languageChanged);
  return {
    update,
    disconnect() {
      active = false;
      observer?.disconnect();
      clearTimeout(timer);
      view?.removeEventListener('languagechange', languageChanged);
    },
  };
}
