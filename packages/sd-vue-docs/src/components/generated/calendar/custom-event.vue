<template>
  <sd-calendar
    view="week"
    view-date="2025-01-08"
    :views="['day', 'week']"
    :events="events"
    :time-from="9 * 60"
    :time-to="18 * 60"
    style="height: 560px"
  >
    <template #event="{ event }">
      <div
        style="
          display: flex;
          align-items: flex-start;
          gap: 6px;
          padding: 2px 4px;
          font-size: 12px;
          line-height: 1.4;
        "
      >
        <span
          :style="{
            flexShrink: 0,
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: event.backgroundColor,
            marginTop: '4px',
          }"
        ></span>
        <div style="min-width: 0; overflow: hidden">
          <div
            style="font-weight: 600; white-space: nowrap; text-overflow: ellipsis; overflow: hidden"
          >
            {{ event.title }}
          </div>
          <div style="opacity: 0.8; font-size: 11px; white-space: nowrap">
            {{ event._.startTimeFormatted24 }} - {{ event._.endTimeFormatted24 }}
          </div>
          <div
            v-if="event.location"
            style="
              opacity: 0.7;
              font-size: 11px;
              white-space: nowrap;
              text-overflow: ellipsis;
              overflow: hidden;
            "
          >
            📍 {{ event.location }}
          </div>
        </div>
      </div>
    </template>
  </sd-calendar>
</template>

<script setup lang="ts">
  const events = [
    {
      start: '2025-01-06 09:00',
      end: '2025-01-06 11:00',
      title: '产品规划会议',
      backgroundColor: 'rgb(var(--sd-blue-2))',
      color: 'var(--sd-color-text-1)',
      location: '3F-会议室A',
    },
    {
      start: '2025-01-07 10:00',
      end: '2025-01-07 11:30',
      title: '设计走查',
      backgroundColor: 'rgb(var(--sd-green-2))',
      color: 'var(--sd-color-text-1)',
      location: '线上',
    },
    {
      start: '2025-01-08 14:00',
      end: '2025-01-08 15:30',
      title: '开发同步会',
      backgroundColor: 'rgb(var(--sd-orange-2))',
      color: 'var(--sd-color-text-1)',
      location: '5F-开放区',
    },
    {
      start: '2025-01-09 09:30',
      end: '2025-01-09 10:30',
      title: '用户访谈',
      backgroundColor: 'rgb(var(--sd-purple-2))',
      color: 'var(--sd-color-text-1)',
      location: '线上',
    },
    {
      start: '2025-01-10 15:00',
      end: '2025-01-10 16:00',
      title: '发布准备',
      backgroundColor: 'rgb(var(--sd-red-2))',
      color: 'var(--sd-color-text-1)',
      location: '3F-会议室B',
    },
  ];
</script>
