<template>
  <div :class="classNames">
    <PanelShortcuts v-if="showShortcutsInLeft" v-bind="shortcutsProps" />
    <div :class="`${prefixCls}-panel-wrapper`">
      <template v-if="headerMode">
        <YearPanel
          v-if="headerMode === 'year'"
          :header-value="headerPanelHeaderValue"
          :header-icons="headerIcons"
          :header-operations="headerPanelHeaderOperations"
          :disabled-date="disabledDate"
          @select="onHeaderPanelSelect"
        />
        <MonthPanel
          v-else-if="headerMode === 'month'"
          :header-value="headerPanelHeaderValue"
          :header-icons="headerIcons"
          :header-operations="headerPanelHeaderOperations"
          :abbreviation="abbreviation"
          :disabled-date="disabledDate"
          @select="onHeaderPanelSelect"
          @header-label-click="onMonthHeaderLabelClick"
        />
      </template>
      <template v-else>
        <WeekPanel
          v-if="mode === 'week'"
          v-bind="commonPanelProps"
          :day-start-of-week="dayStartOfWeek"
        >
          <template #cell="scope"><slot name="cell" v-bind="scope" /></template>
        </WeekPanel>
        <MonthPanel
          v-else-if="mode === 'month'"
          :abbreviation="abbreviation"
          v-bind="commonPanelProps"
        >
          <template #cell="scope"><slot name="cell" v-bind="scope" /></template>
        </MonthPanel>
        <YearPanel v-else-if="mode === 'year'" v-bind="commonPanelProps">
          <template #cell="scope"><slot name="cell" v-bind="scope" /></template>
        </YearPanel>
        <QuarterPanel v-else-if="mode === 'quarter'" v-bind="commonPanelProps">
          <template #cell="scope"><slot name="cell" v-bind="scope" /></template>
        </QuarterPanel>
        <DatePanel
          :show-week="showWeek"
          v-else
          v-bind="commonPanelProps"
          mode="date"
          :show-time="showTime"
          :hide-not-in-view-dates="hideNotInViewDates"
          :time-picker-props="timePickerProps"
          :day-start-of-week="dayStartOfWeek"
          :footer-value="footerValue"
          :time-picker-value="timePickerValue"
          :disabled-time="disabledTime"
          :now="mergedNow"
          @timePickerSelect="onTimePickerSelect"
        >
          <template #cell="scope"><slot name="cell" v-bind="scope" /></template>
        </DatePanel>
        <PanelFooter
          :prefix-cls="prefixCls"
          :show-today-btn="showNowBtn && !(showConfirmBtn || showShortcutsInBottom)"
          :show-confirm-btn="showConfirmBtn"
          :confirm-btn-disabled="confirmBtnDisabled"
          @todayBtnClick="onTodayBtnClick"
          @confirmBtnClick="onConfirmBtnClick"
        >
          <template v-if="$slots.extra" #extra>
            <slot name="extra" />
          </template>
          <template v-if="showShortcutsInBottom" #btn>
            <PanelShortcuts v-bind="shortcutsProps" />
          </template>
        </PanelFooter>
      </template>
    </div>
    <PanelShortcuts v-if="showShortcutsInRight" v-bind="shortcutsProps" />
  </div>
</template>
<script setup lang="ts">
  import { computed, PropType, reactive, toRefs, watch } from 'vue';

  import { getDateShortcutValue } from '@sdata/web-core/date-picker/values';
  import { Dayjs } from 'dayjs';

  import { getNow } from '../_utils/date';
  import { TimePickerProps } from '../time-picker/interface';
  import useHeaderValue from './hooks/use-header-value';
  import {
    DisabledDate,
    DisabledTime,
    HeaderIcons,
    HeaderOperations,
    ShortcutType,
    WeekStart,
  } from './interface';
  import DatePanel from './panels/date/index.vue';
  import PanelFooter from './panels/footer.vue';
  import MonthPanel from './panels/month/index.vue';
  import QuarterPanel from './panels/quarter/index.vue';
  import PanelShortcuts from './panels/shortcuts.vue';
  import WeekPanel from './panels/week/index.vue';
  import YearPanel from './panels/year/index.vue';

  defineOptions({ name: 'DatePikerPanel' });

  const props = defineProps({
    mode: {
      type: String,
    },
    headerMode: {
      type: String as PropType<'year' | 'month' | undefined>,
    },
    prefixCls: {
      type: String,
      required: true,
    },
    value: {
      type: Object as PropType<Dayjs | undefined>,
    },
    headerValue: {
      type: Object as PropType<Dayjs>,
      required: true,
    },
    timePickerValue: {
      type: Object as PropType<Dayjs>,
    },
    showTime: {
      type: Boolean,
    },
    showConfirmBtn: {
      type: Boolean as PropType<boolean | undefined>,
    },
    shortcuts: {
      type: Array as PropType<ShortcutType[] | undefined>,
      default: () => [],
    },
    shortcutsPosition: {
      type: String as PropType<'left' | 'bottom' | 'right' | undefined>,
      default: 'bottom',
    },
    format: {
      type: String,
      required: true,
    },
    showWeek: Boolean,
    dayStartOfWeek: {
      type: Number as PropType<WeekStart | undefined>,
      default: 0,
    },
    disabledDate: {
      type: Function as PropType<DisabledDate>,
    },
    disabledTime: {
      type: Function as PropType<DisabledTime>,
    },
    timePickerProps: {
      type: Object as PropType<Partial<TimePickerProps>>,
    },
    hideTrigger: {
      type: Boolean,
    },
    confirmBtnDisabled: {
      type: Boolean as PropType<boolean | undefined>,
    },
    showNowBtn: {
      type: Boolean as PropType<boolean | undefined>,
    },
    headerIcons: {
      type: Object as PropType<HeaderIcons>,
      default: () => ({}),
    },
    headerOperations: {
      type: Object as PropType<HeaderOperations>,
    },
    abbreviation: {
      type: Boolean as PropType<boolean | undefined>,
    },
    hideNotInViewDates: {
      type: Boolean,
    },
    utcOffset: {
      type: Number,
    },
    timezone: {
      type: String,
    },
    now: {
      type: Object as PropType<Dayjs>,
    },
  });

  const emit = defineEmits<{
    'cell-click': [_date: Dayjs];
    'time-picker-select': [_time: Dayjs];
    'shortcut-click': [_value: Dayjs, _shortcut: ShortcutType];
    'shortcut-mouse-enter': [_value: Dayjs];
    'shortcut-mouse-leave': [_value: Dayjs];
    'confirm': [];
    'today-btn-click': [_value: Dayjs];
    'header-label-click': [_type: 'year' | 'month'];
    'header-select': [_date: Dayjs];
    'month-header-click': [];
  }>();

  const {
    prefixCls,
    shortcuts,
    shortcutsPosition,
    format,
    value,
    disabledDate,
    hideTrigger,
    showNowBtn,
    showConfirmBtn,
    headerValue,
    headerIcons,
    headerOperations,
    headerMode,
    utcOffset,
    timezone,
    now,
  } = toRefs(props);

  const hasShortcuts = computed(() => Boolean(shortcuts.value && shortcuts.value.length));

  const showShortcutsNowBtn = computed(() =>
    Boolean(showNowBtn?.value && showConfirmBtn?.value && !hasShortcuts.value),
  );

  const showShortcuts = computed(() => showShortcutsNowBtn.value || hasShortcuts.value);

  const showShortcutsInLeft = computed(
    () => showShortcuts.value && shortcutsPosition.value === 'left',
  );

  const showShortcutsInRight = computed(
    () => showShortcuts.value && shortcutsPosition.value === 'right',
  );

  const showShortcutsInBottom = computed(
    () => showShortcuts.value && shortcutsPosition.value === 'bottom',
  );

  const classNames = computed(() => [
    `${prefixCls.value}-container`,
    {
      [`${prefixCls.value}-container-panel-only`]: hideTrigger.value,
      [`${prefixCls.value}-container-shortcuts-placement-left`]: showShortcutsInLeft.value,
      [`${prefixCls.value}-container-shortcuts-placement-right`]: showShortcutsInRight.value,
    },
  ]);

  const footerValue = computed(() => value?.value || getNow(utcOffset?.value, timezone?.value));
  const mergedNow = computed(() => now?.value || getNow(utcOffset?.value, timezone?.value));

  const {
    headerValue: headerPanelHeaderValue,
    setHeaderValue: setHeaderPanelHeaderValue,
    headerOperations: headerPanelHeaderOperations,
  } = useHeaderValue(
    reactive({
      mode: headerMode,
      format,
    }),
  );

  watch(
    headerValue,
    (val) => {
      setHeaderPanelHeaderValue(val);
    },
    { immediate: true },
  );

  const getShortcutValue = (shortcut: ShortcutType) =>
    getDateShortcutValue(shortcut, format.value, utcOffset?.value, timezone?.value);

  function onShortcutClick(shortcut: ShortcutType) {
    emit('shortcut-click', getShortcutValue(shortcut), shortcut);
  }
  function onShortcutMouseEnter(shortcut: ShortcutType) {
    emit('shortcut-mouse-enter', getShortcutValue(shortcut));
  }
  function onShortcutMouseLeave(shortcut: ShortcutType) {
    emit('shortcut-mouse-leave', getShortcutValue(shortcut));
  }

  function onPanelSelect(date: Dayjs) {
    emit('cell-click', date);
  }
  function onTimePickerSelect(time: Dayjs) {
    emit('time-picker-select', time);
  }

  function onTodayBtnClick() {
    emit('today-btn-click', mergedNow.value);
  }

  function onConfirmBtnClick() {
    emit('confirm');
  }

  function onPanelHeaderLabelClick(type: 'year' | 'month') {
    emit('header-label-click', type);
  }

  function onHeaderPanelSelect(date: Dayjs) {
    emit('header-select', date);
  }

  function onMonthHeaderLabelClick() {
    emit('month-header-click');
  }

  const shortcutsProps = reactive({
    prefixCls,
    shortcuts,
    showNowBtn: showShortcutsNowBtn,
    onItemClick: onShortcutClick,
    onItemMouseEnter: onShortcutMouseEnter,
    onItemMouseLeave: onShortcutMouseLeave,
    onNowClick: onTodayBtnClick,
  });

  const commonPanelProps = reactive({
    value,
    headerValue,
    headerIcons,
    headerOperations,
    disabledDate,
    onSelect: onPanelSelect,
    onHeaderLabelClick: onPanelHeaderLabelClick,
  });
</script>
