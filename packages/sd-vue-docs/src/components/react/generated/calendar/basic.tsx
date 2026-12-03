import type { CalendarEvent, CalendarInstance, CalendarId } from '@sdata/web-react';

/** @jsxImportSource react */
import { Button, Calendar, Input, Popover } from '@sdata/web-react';
import { type ComponentProps, useRef, useState } from 'react';

function eventTime(event: CalendarEvent) {
  return event.allDay ? '全天' : `${event._.startTimeFormatted24} – ${event._.endTimeFormatted24}`;
}

function formatValue(value: unknown): string {
  return value == null
    ? ''
    : typeof value === 'object'
      ? JSON.stringify(value, null, 2)
      : String(value);
}

export default function Example() {
  const calendar = useRef<CalendarInstance>(null);
  const [openEvent, setOpenEvent] = useState<CalendarId>();
  const [draft, setDraft] = useState<string | null>(null);
  const [currentView, setCurrentView] =
    useState<NonNullable<ComponentProps<typeof Calendar>['view']>>('week');
  const [statusMsg, setStatusMsg] = useState('');
  const [events] = useState(() => [
    {
      start: '2025-01-06 09:00',
      end: '2025-01-06 11:00',
      title: '产品需求评审',
      backgroundColor: 'rgba(var(--sd-blue-6), 0.16)',
      color: 'rgb(var(--sd-blue-9))',
    },
    {
      start: '2025-01-06 14:00',
      end: '2025-01-06 15:30',
      title: '技术方案讨论',
      backgroundColor: 'rgba(var(--sd-green-6), 0.16)',
      color: 'rgb(var(--sd-green-9))',
    },
    {
      start: '2025-01-07 09:30',
      end: '2025-01-07 10:00',
      title: '每日站会',
      backgroundColor: 'rgba(var(--sd-orange-6), 0.16)',
      color: 'rgb(var(--sd-orange-9))',
    },
    {
      start: '2025-01-07 10:00',
      end: '2025-01-07 11:30',
      title: '前端周会',
      backgroundColor: 'rgba(var(--sd-orange-6), 0.16)',
      color: 'rgb(var(--sd-orange-9))',
    },
    {
      start: '2025-01-07 14:00',
      end: '2025-01-07 15:00',
      title: '代码审查',
      backgroundColor: 'rgba(var(--sd-green-6), 0.16)',
      color: 'rgb(var(--sd-green-9))',
    },
    {
      start: '2025-01-08 10:00',
      end: '2025-01-08 11:00',
      title: '跨团队对齐会',
      backgroundColor: 'rgba(var(--sd-orange-6), 0.16)',
      color: 'rgb(var(--sd-orange-9))',
    },
    {
      start: '2025-01-08 14:00',
      end: '2025-01-08 15:30',
      title: '用户调研访谈',
      backgroundColor: 'rgba(var(--sd-purple-6), 0.16)',
      color: 'rgb(var(--sd-purple-9))',
    },
    {
      start: '2025-01-09 09:00',
      end: '2025-01-09 09:30',
      title: '每日站会',
      backgroundColor: 'rgba(var(--sd-orange-6), 0.16)',
      color: 'rgb(var(--sd-orange-9))',
    },
    {
      start: '2025-01-09 11:00',
      end: '2025-01-09 11:30',
      title: '1v1 团队沟通',
      backgroundColor: 'rgba(var(--sd-purple-6), 0.16)',
      color: 'rgb(var(--sd-purple-9))',
    },
    {
      start: '2025-01-09 15:00',
      end: '2025-01-09 16:30',
      title: '技术分享会',
      backgroundColor: 'rgba(var(--sd-green-6), 0.16)',
      color: 'rgb(var(--sd-green-9))',
    },
    {
      start: '2025-01-10 16:00',
      end: '2025-01-10 17:00',
      title: '周五下午茶',
      backgroundColor: 'rgba(var(--sd-purple-6), 0.16)',
      color: 'rgb(var(--sd-purple-9))',
    },
  ]);
  const onEventAction = (action: string, event: unknown) => {
    setStatusMsg(
      `${action}了事件「${typeof event === 'object' && event && 'title' in event ? String(event.title ?? '新事件') : '新事件'}」`,
    );
  };

  function setDetails(event: CalendarEvent, visible: boolean) {
    if (visible || openEvent === event._.id) {
      setOpenEvent(visible ? event._.id : undefined);
      setDraft(null);
    }
  }

  function duplicateEvent(event: CalendarEvent) {
    const { start, end, title, content, backgroundColor, color, allDay } = event;
    calendar.current?.view.createEvent({
      start,
      end,
      title: `${title || '未命名事件'}（副本）`,
      content,
      backgroundColor,
      color,
      allDay,
    });
    setDetails(event, false);
  }

  function undoLastChange() {
    const undone = calendar.current?.view.undo();
    if (undone) setOpenEvent(undefined);
    setStatusMsg(undone ? '已撤销上一步' : '没有可撤销的修改');
  }

  return (
    <>
      <div>
        <div className="sd:mb-2">
          <Button size="small" type="primary" onClick={undoLastChange}>
            撤销上一步
          </Button>
        </div>
        <Calendar
          ref={calendar}
          locale="zh-cn"
          view={currentView}
          onUpdateView={(next) => setCurrentView(next as typeof currentView)}
          viewDate={'2025-01-08'}
          events={events}
          snapToInterval={15}
          editableEvents={true}
          renderEvent={(event) => (
            <Popover
              trigger="click"
              position="right"
              scrollbar={false}
              popupVisible={openEvent === event._.id}
              onPopupVisibleChange={(visible) => setDetails(event, visible)}
              content={
                <section aria-label="日程详情" className="sd:w-64 sd:max-w-[calc(100vw-3rem)]">
                  <div className="sd:flex sd:items-center sd:justify-between sd:gap-3">
                    <strong>{event.title || '未命名事件'}</strong>
                    <Button size="small" type="text" onClick={() => setDetails(event, false)}>
                      关闭
                    </Button>
                  </div>
                  <p className="sd:my-3">
                    {event._.startFormatted} · {eventTime(event)}
                  </p>
                  {draft !== null ? (
                    <form
                      className="sd:flex sd:gap-2"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const title = draft.trim();
                        if (title && calendar.current?.view.updateEvent(event, { title })) {
                          setStatusMsg(`编辑了事件「${title}」`);
                        }
                        setDraft(null);
                      }}
                    >
                      <Input
                        value={draft}
                        onValueChange={setDraft}
                        aria-label="日程标题"
                        size="small"
                      />
                      <Button htmlType="submit" size="small" type="primary">
                        保存
                      </Button>
                    </form>
                  ) : (
                    <div className="sd:flex sd:gap-2">
                      <Button
                        size="small"
                        type="primary"
                        onClick={() => setDraft(event.title ?? '')}
                      >
                        编辑
                      </Button>
                      <Button size="small" type="secondary" onClick={() => duplicateEvent(event)}>
                        复制
                      </Button>
                      <Button
                        size="small"
                        type="text"
                        status="danger"
                        onClick={() => {
                          setDetails(event, false);
                          void event.delete(3);
                        }}
                      >
                        删除
                      </Button>
                    </div>
                  )}
                </section>
              }
            >
              <button
                type="button"
                className="sd:flex sd:h-full sd:w-full sd:cursor-pointer sd:flex-col sd:overflow-hidden sd:border-0 sd:bg-transparent sd:p-0 sd:text-start sd:text-inherit"
              >
                <span className="sd-calendar__event-title sd:block sd:truncate">
                  {event.title || '未命名事件'}
                </span>
                {!event.allDay && (
                  <span className="sd-calendar__event-time sd:block sd:truncate">
                    {eventTime(event)}
                  </span>
                )}
              </button>
            </Popover>
          )}
          onEventCreated={($event) => {
            onEventAction('创建', $event);
          }}
          onEventDelete={($event) => {
            onEventAction('删除', $event);
          }}
          onEventDropped={($event) => {
            onEventAction('移动', $event.event);
          }}
          style={{ height: '640px' }}
        />
        {statusMsg ? (
          <div
            role="status"
            className={
              'sd:mt-3 sd:flex sd:items-center sd:gap-2 sd:rounded sd:bg-gray-50 sd:px-3 sd:py-2 sd:text-sm sd:text-gray-600'
            }
          >
            <span className={'sd:inline-block sd:h-2 sd:w-2 sd:rounded-full sd:bg-blue-500'} />
            {formatValue(statusMsg)}
          </div>
        ) : null}
      </div>
    </>
  );
}
