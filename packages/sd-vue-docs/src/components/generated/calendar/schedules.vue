<template>
  <sd-calendar
    view="week"
    view-date="2026-06-15"
    :views="['day', 'week']"
    :time-from="8 * 60"
    :time-to="20 * 60"
    :schedules="schedules"
    :events="events"
    :special-hours="specialHours"
    editable-events
    :style="{
      'height': '620px',
      '--sd-calendar-min-cell-size': '20rem',
      '--sd-calendar-min-schedule-size': '12rem',
    }"
  />
</template>

<script setup lang="ts">
  const schedules = [
    { id: 'room-a', label: '大会议室', class: 'room room--a' },
    { id: 'room-b', label: '中会议室', class: 'room room--b' },
    { id: 'room-c', label: '小会议室', class: 'room room--c' },
  ];

  const events = [
    {
      start: '2026-06-15 09:00',
      end: '2026-06-15 11:30',
      title: '产品评审',
      class: 'event-meeting',
      schedule: 'room-a',
    },
    {
      start: '2026-06-17 14:00',
      end: '2026-06-17 16:30',
      title: '季度总结',
      class: 'event-review',
      schedule: 'room-a',
    },
    {
      start: '2026-06-15 14:00',
      end: '2026-06-15 15:30',
      title: '设计走查',
      class: 'event-design',
      schedule: 'room-b',
    },
    {
      start: '2026-06-16 09:30',
      end: '2026-06-16 10:30',
      title: '每日站会',
      class: 'event-standup',
      schedule: 'room-b',
    },
    {
      start: '2026-06-15 10:00',
      end: '2026-06-15 11:00',
      title: '1v1 面谈',
      class: 'event-private',
      schedule: 'room-c',
    },
    {
      start: '2026-06-18 14:00',
      end: '2026-06-18 16:00',
      title: '客户演示',
      class: 'event-demo',
      schedule: 'room-c',
    },
  ];

  const specialHours = {
    mon: {
      default: { from: 9 * 60, to: 18 * 60, class: 'open-all-day', label: '全天开放' },
    },
    tue: {
      default: { from: 9 * 60, to: 12 * 60, class: 'open-morning', label: '上午开放' },
      schedules: {
        'room-a': { from: 9 * 60, to: 18 * 60, class: 'room-a-full', label: '全天可用' },
      },
    },
    wed: {
      default: { from: 9 * 60, to: 18 * 60, class: 'open-all-day', label: '全天开放' },
      schedules: {
        'room-c': [
          { from: 9 * 60, to: 12 * 60, class: 'room-c-am', label: '上午' },
          { from: 13 * 60, to: 17 * 60, class: 'room-c-pm', label: '下午' },
        ],
      },
    },
    thu: {
      default: { from: 9 * 60, to: 18 * 60, class: 'open-all-day', label: '全天开放' },
    },
    fri: {
      default: { from: 9 * 60, to: 17 * 60, class: 'open-half-day', label: '半天开放' },
      schedules: {
        'room-b': { from: 9 * 60, to: 12 * 60, class: 'room-b-am', label: '仅上午' },
      },
    },
  };
</script>

<style lang="css">
  .sd-calendar__schedule.room--a {
    background-color: rgba(var(--sd-blue-6), 0.18);
  }
  .sd-calendar__schedule.room--b {
    background-color: rgba(var(--sd-green-6), 0.18);
  }
  .sd-calendar__schedule.room--c {
    background-color: rgba(var(--sd-orange-6), 0.18);
  }
  .sd-calendar__schedule--heading {
    font-size: 14px;
    font-weight: 600;
  }

  .sd-calendar__special-hours.open-all-day {
    background-color: rgba(var(--sd-purple-6), 0.12);
  }
  .sd-calendar__special-hours.open-morning {
    background-color: rgba(var(--sd-gold-6), 0.16);
  }
  .sd-calendar__special-hours.open-half-day {
    background-color: rgba(var(--sd-red-6), 0.12);
  }
  .sd-calendar__special-hours.room-a-full {
    background-color: rgba(var(--sd-blue-6), 0.14);
  }
  .sd-calendar__special-hours.room-c-am {
    background-color: rgba(var(--sd-orange-6), 0.16);
  }
  .sd-calendar__special-hours.room-c-pm {
    background-color: rgba(var(--sd-orange-6), 0.08);
  }
  .sd-calendar__special-hours.room-b-am {
    background-color: rgba(var(--sd-green-6), 0.14);
  }

  .sd-calendar__event.event-meeting {
    background-color: rgb(var(--sd-blue-2));
    border-color: rgb(var(--sd-blue-4));
    color: var(--sd-color-text-1);
  }
  .sd-calendar__event.event-review {
    background-color: rgb(var(--sd-purple-2));
    border-color: rgb(var(--sd-purple-4));
    color: var(--sd-color-text-1);
  }
  .sd-calendar__event.event-design {
    background-color: rgb(var(--sd-green-2));
    border-color: rgb(var(--sd-green-4));
    color: var(--sd-color-text-1);
  }
  .sd-calendar__event.event-standup {
    background-color: rgb(var(--sd-cyan-2));
    border-color: rgb(var(--sd-cyan-4));
    color: var(--sd-color-text-1);
  }
  .sd-calendar__event.event-private {
    background-color: rgb(var(--sd-orange-2));
    border-color: rgb(var(--sd-orange-4));
    color: var(--sd-color-text-1);
  }
  .sd-calendar__event.event-demo {
    background-color: rgb(var(--sd-red-2));
    border-color: rgb(var(--sd-red-4));
    color: var(--sd-color-text-1);
  }
</style>
