<template>
  <div>
    <div class="sd:mb-2">
      <sd-button size="small" type="primary" @click="undoLastChange">撤销上一步</sd-button>
    </div>
    <sd-calendar
      ref="calendar"
      locale="zh-cn"
      v-model:view="currentView"
      view-date="2025-01-08"
      :events="events"
      :snap-to-interval="15"
      editable-events
      @event-created="onEventAction('创建', $event)"
      @event-delete="onEventAction('删除', $event)"
      @event-dropped="onEventAction('移动', $event.event)"
      style="height: 640px"
    >
      <template #event="{ event }">
        <sd-popover
          trigger="click"
          position="right"
          :scrollbar="false"
          :popup-visible="openEvent === event._.id"
          @popup-visible-change="setDetails(event, $event)"
        >
          <button
            type="button"
            class="sd:flex sd:h-full sd:w-full sd:cursor-pointer sd:flex-col sd:overflow-hidden sd:border-0 sd:bg-transparent sd:p-0 sd:text-start sd:text-inherit"
          >
            <span class="sd-calendar__event-title sd:block sd:truncate">{{
              event.title || '未命名事件'
            }}</span>
            <span v-if="!event.allDay" class="sd-calendar__event-time sd:block sd:truncate">{{
              eventTime(event)
            }}</span>
          </button>
          <template #content>
            <section aria-label="日程详情" class="sd:w-64 sd:max-w-[calc(100vw-3rem)]">
              <div class="sd:flex sd:items-center sd:justify-between sd:gap-3">
                <strong>{{ event.title || '未命名事件' }}</strong>
                <sd-button size="small" type="text" @click="setDetails(event, false)"
                  >关闭</sd-button
                >
              </div>
              <p class="sd:my-3">{{ event._.startFormatted }} · {{ eventTime(event) }}</p>
              <form
                v-if="draft !== null"
                class="sd:flex sd:gap-2"
                @submit.prevent="saveTitle(event)"
              >
                <sd-input v-model="draft" aria-label="日程标题" size="small" />
                <sd-button html-type="submit" size="small" type="primary">保存</sd-button>
              </form>
              <div v-else class="sd:flex sd:gap-2">
                <sd-button size="small" type="primary" @click="draft = event.title ?? ''"
                  >编辑</sd-button
                >
                <sd-button size="small" type="secondary" @click="duplicateEvent(event)"
                  >复制</sd-button
                >
                <sd-button size="small" type="text" status="danger" @click="deleteEvent(event)"
                  >删除</sd-button
                >
              </div>
            </section>
          </template>
        </sd-popover>
      </template>
    </sd-calendar>

    <div
      v-if="statusMsg"
      role="status"
      class="sd:mt-3 sd:flex sd:items-center sd:gap-2 sd:rounded sd:bg-gray-50 sd:px-3 sd:py-2 sd:text-sm sd:text-gray-600"
    >
      <span class="sd:inline-block sd:h-2 sd:w-2 sd:rounded-full sd:bg-blue-500"></span>
      {{ statusMsg }}
    </div>
  </div>
</template>

<script setup lang="ts">
  import { ref } from 'vue';

  import type {
    CalendarEvent,
    CalendarId,
    CalendarView,
  } from '../../../../../web-vue/components/calendar/types';

  const currentView = ref('week');
  const statusMsg = ref('');
  const calendar = ref<{ view: CalendarView }>();
  const openEvent = ref<CalendarId>();
  const draft = ref<string | null>(null);

  function eventTime(event: CalendarEvent) {
    return event.allDay
      ? '全天'
      : `${event._.startTimeFormatted24} – ${event._.endTimeFormatted24}`;
  }

  function setDetails(event: CalendarEvent, visible: boolean) {
    if (visible || openEvent.value === event._.id) {
      openEvent.value = visible ? event._.id : undefined;
      draft.value = null;
    }
  }

  function saveTitle(event: CalendarEvent) {
    const title = draft.value?.trim();
    if (title && calendar.value?.view.updateEvent(event, { title })) {
      statusMsg.value = `编辑了事件「${title}」`;
    }
    draft.value = null;
  }

  function undoLastChange() {
    const undone = calendar.value?.view.undo();
    if (undone) openEvent.value = undefined;
    statusMsg.value = undone ? '已撤销上一步' : '没有可撤销的修改';
  }

  function duplicateEvent(event: CalendarEvent) {
    const { start, end, title, content, backgroundColor, color, allDay } = event;
    calendar.value?.view.createEvent({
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

  function deleteEvent(event: CalendarEvent) {
    setDetails(event, false);
    void event.delete(3);
  }

  const events = [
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
  ];

  const onEventAction = (
    action: string,
    event: import('../../../../../web-vue/components/calendar/types').CalendarEvent,
  ) => {
    statusMsg.value = `${action}了事件「${event.title ?? '新事件'}」`;
  };
</script>
