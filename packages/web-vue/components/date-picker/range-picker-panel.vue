<template>
  <div :class="classNames">
    <PanelShortcuts v-if="showShortcuts && shortcutsPosition === 'left'" v-bind="shortcutsProps" />
    <div :class="`${prefixCls}-range-panel-wrapper`">
      <!-- panel -->
      <div :class="`${prefixCls}-range`">
        <div :class="`${prefixCls}-range-wrapper`">
          <template v-if="startHeaderMode || endHeaderMode">
            <YearPanel v-if="startHeaderMode === 'year'" v-bind="startPanelProps" />
            <YearPanel v-if="endHeaderMode === 'year'" v-bind="endPanelProps" />
            <MonthPanel
              v-else-if="startHeaderMode === 'month'"
              v-bind="startPanelProps"
              :abbreviation="abbreviation"
            />
            <MonthPanel
              v-else-if="endHeaderMode === 'month'"
              v-bind="endPanelProps"
              :abbreviation="abbreviation"
            />
          </template>
          <template v-else>
            <!-- week -->
            <template v-if="mode === 'week'">
              <WeekPanel v-bind="startPanelProps" :day-start-of-week="dayStartOfWeek">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'start' }"
                /></template>
              </WeekPanel>
              <WeekPanel v-bind="endPanelProps" :day-start-of-week="dayStartOfWeek">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'end' }"
                /></template>
              </WeekPanel>
            </template>
            <!-- month -->
            <template v-else-if="mode === 'month'">
              <MonthPanel v-bind="startPanelProps" :abbreviation="abbreviation">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'start' }"
                /></template>
              </MonthPanel>
              <MonthPanel v-bind="endPanelProps" :abbreviation="abbreviation">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'end' }"
                /></template>
              </MonthPanel>
            </template>
            <!-- year -->
            <template v-else-if="mode === 'year'">
              <YearPanel v-bind="startPanelProps">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'start' }"
                /></template>
              </YearPanel>
              <YearPanel v-bind="endPanelProps">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'end' }"
                /></template>
              </YearPanel>
            </template>
            <!-- quarter -->
            <template v-else-if="mode === 'quarter'">
              <QuarterPanel v-bind="startPanelProps">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'start' }"
                /></template>
              </QuarterPanel>
              <QuarterPanel v-bind="endPanelProps">
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'end' }"
                /></template>
              </QuarterPanel>
            </template>
            <!-- date -->
            <template v-else>
              <DatePanel
                :show-week="showWeek"
                v-model:currentView="currentDateView"
                v-bind="startPanelProps"
                is-range
                :value="value && value[0]"
                :footer-value="footerValue && footerValue[0]"
                :time-picker-value="timePickerValue && timePickerValue[0]"
                :day-start-of-week="dayStartOfWeek"
                :hide-not-in-view-dates="hideNotInViewDates"
                :show-time="showTime"
                :time-picker-props="timePickerProps"
                :disabled-time="getDisabledTimeFunc(0)"
                :disabled="disabled[0]"
                :now="now"
                @timePickerSelect="onStartTimePickerSelect"
              >
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'start' }"
                /></template>
              </DatePanel>
              <DatePanel
                :show-week="showWeek"
                v-model:currentView="currentDateView"
                v-bind="endPanelProps"
                is-range
                :value="value && value[1]"
                :footer-value="footerValue && footerValue[1]"
                :time-picker-value="timePickerValue && timePickerValue[1]"
                :day-start-of-week="dayStartOfWeek"
                :hide-not-in-view-dates="hideNotInViewDates"
                :show-time="showTime"
                :time-picker-props="timePickerProps"
                :disabled-time="getDisabledTimeFunc(1)"
                :disabled="disabled[1]"
                :now="now"
                @timePickerSelect="onEndTimePickerSelect"
              >
                <template #cell="scope"
                  ><slot name="cell" v-bind="{ ...scope, type: 'end' }"
                /></template>
              </DatePanel>
            </template>
          </template>
        </div>
      </div>
      <!-- footer -->
      <PanelFooter
        :prefix-cls="prefixCls"
        :show-today-btn="false"
        :show-confirm-btn="showConfirmBtn"
        :confirm-btn-disabled="confirmBtnDisabled"
        @confirmBtnClick="onConfirmBtnClick"
      >
        <template v-if="$slots.extra" #extra>
          <slot name="extra" />
        </template>
        <template v-if="showShortcuts && shortcutsPosition === 'bottom'" #btn>
          <PanelShortcuts v-bind="shortcutsProps" />
        </template>
      </PanelFooter>
    </div>
    <PanelShortcuts v-if="showShortcuts && shortcutsPosition === 'right'" v-bind="shortcutsProps" />
  </div>
</template>
<script setup lang="ts">
  import { computed, PropType, reactive, ref, toRefs, watch } from 'vue';

  import { getRangeDateShortcutValue } from '@sdata/web-core/date-picker/values';
  import { Dayjs } from 'dayjs';

  import type {
    ShortcutType,
    RangePickerProps,
    Mode,
    RangeDisabledTime,
    RangeDisabledDate,
    WeekStart,
    StartHeaderProps,
  } from './interface';

  import { isArray, isFunction } from '../_utils/is';
  import DatePanel from './panels/date/index.vue';
  import PanelFooter from './panels/footer.vue';
  import MonthPanel from './panels/month/index.vue';
  import QuarterPanel from './panels/quarter/index.vue';
  import PanelShortcuts from './panels/shortcuts.vue';
  import WeekPanel from './panels/week/index.vue';
  import YearPanel from './panels/year/index.vue';

  defineOptions({ name: 'DateRangePikerPanel' });

  const props = defineProps({
    mode: {
      type: String as PropType<Mode>,
      default: 'date',
    },
    value: {
      type: Array as PropType<Array<Dayjs | undefined>>,
      default: () => [],
    },
    footerValue: {
      type: Array as PropType<Array<Dayjs | undefined>>,
    },
    timePickerValue: {
      type: Array as PropType<Dayjs[]>,
    },
    showTime: {
      type: Boolean,
    },
    showConfirmBtn: {
      type: Boolean as PropType<boolean | undefined>,
    },
    prefixCls: {
      type: String,
      required: true,
    },
    shortcuts: {
      type: Array as PropType<ShortcutType[] | undefined>,
      default: () => [],
    },
    shortcutsPosition: {
      type: String as PropType<RangePickerProps['shortcutsPosition'] | undefined>,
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
      type: Function as PropType<RangeDisabledDate>,
    },
    disabledTime: {
      type: Function as PropType<RangeDisabledTime>,
    },
    timePickerProps: {
      type: Object as PropType<RangePickerProps['timePickerProps']>,
    },
    hideTrigger: {
      type: Boolean,
    },
    startHeaderProps: {
      type: Object as PropType<StartHeaderProps>,
      default: () => ({}),
    },
    endHeaderProps: {
      type: Object as PropType<StartHeaderProps>,
      default: () => ({}),
    },
    confirmBtnDisabled: {
      type: Boolean as PropType<boolean | undefined>,
    },
    disabled: {
      type: Array as PropType<boolean[]>,
      default: () => [false, false],
    },
    visible: {
      type: Boolean,
    },
    startHeaderMode: {
      type: String as PropType<'year' | 'month' | undefined>,
    },
    endHeaderMode: {
      type: String as PropType<'year' | 'month' | undefined>,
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
    'cell-mouse-enter': [_date: Dayjs];
    'time-picker-select': [_time: Dayjs, _type: 'start' | 'end'];
    'shortcut-click': [_value: Dayjs[], _shortcut: ShortcutType];
    'shortcut-mouse-enter': [_value: Dayjs[]];
    'shortcut-mouse-leave': [_value: Dayjs[]];
    'confirm': [];
    'start-header-label-click': [_type: 'year' | 'month'];
    'end-header-label-click': [_type: 'year' | 'month'];
    'start-header-select': [_date: Dayjs];
    'end-header-select': [_date: Dayjs];
  }>();

  const {
    prefixCls,
    shortcuts,
    shortcutsPosition,
    format,
    hideTrigger,
    value,
    disabledDate,
    disabledTime,
    startHeaderProps,
    endHeaderProps,
    visible,
    startHeaderMode,
    endHeaderMode,
    utcOffset,
    timezone,
  } = toRefs(props);

  const showShortcuts = computed(() => isArray(shortcuts.value) && shortcuts.value.length);

  const classNames = computed(() => [
    `${prefixCls.value}-range-container`,
    {
      [`${prefixCls.value}-range-container-panel-only`]: hideTrigger.value,
      [`${prefixCls.value}-range-container-shortcuts-placement-left`]:
        showShortcuts.value && shortcutsPosition.value === 'left',
      [`${prefixCls.value}-range-container-shortcuts-placement-right`]:
        showShortcuts.value && shortcutsPosition.value === 'right',
    },
  ]);

  const currentDateView = ref<'date' | 'time'>('date');

  watch(visible, (newVal, oldVal) => {
    if (newVal && !oldVal) {
      currentDateView.value = 'date';
    }
  });

  const getShortcutValue = (shortcut: ShortcutType) =>
    getRangeDateShortcutValue(shortcut, format.value, utcOffset?.value, timezone?.value);

  function onShortcutClick(shortcut: ShortcutType) {
    emit('shortcut-click', getShortcutValue(shortcut), shortcut);
  }
  function onShortcutMouseEnter(shortcut: ShortcutType) {
    emit('shortcut-mouse-enter', getShortcutValue(shortcut));
  }
  function onShortcutMouseLeave(shortcut: ShortcutType) {
    emit('shortcut-mouse-leave', getShortcutValue(shortcut));
  }

  function onPanelCellClick(date: Dayjs) {
    emit('cell-click', date);
  }

  function onPanelCellMouseEnter(date: Dayjs) {
    emit('cell-mouse-enter', date);
  }

  function onConfirmBtnClick() {
    emit('confirm');
  }

  function onStartTimePickerSelect(time: Dayjs) {
    emit('time-picker-select', time, 'start');
  }

  function onEndTimePickerSelect(time: Dayjs) {
    emit('time-picker-select', time, 'end');
  }

  function onStartPanelHeaderLabelClick(type: 'year' | 'month') {
    emit('start-header-label-click', type);
  }

  function onEndPanelHeaderLabelClick(type: 'year' | 'month') {
    emit('end-header-label-click', type);
  }

  function onStartHeaderPanelSelect(date: Dayjs) {
    emit('start-header-select', date);
  }

  function onEndHeaderPanelSelect(date: Dayjs) {
    emit('end-header-select', date);
  }

  function getDisabledDateFunc(index: 0 | 1) {
    return isFunction(disabledDate?.value)
      ? (current: Date) => disabledDate?.value?.(current, index === 0 ? 'start' : 'end') || false
      : undefined;
  }

  function getDisabledTimeFunc(index: 0 | 1) {
    return isFunction(disabledTime?.value)
      ? (current: Date) => disabledTime?.value?.(current, index === 0 ? 'start' : 'end') ?? {}
      : undefined;
  }

  const shortcutsProps = reactive({
    prefixCls,
    shortcuts,
    onItemClick: onShortcutClick,
    onItemMouseEnter: onShortcutMouseEnter,
    onItemMouseLeave: onShortcutMouseLeave,
  });

  const startPanelProps = computed(() => ({
    ...startHeaderProps.value,
    rangeValues: value.value,
    disabledDate: getDisabledDateFunc(0),
    onSelect: startHeaderMode?.value ? onStartHeaderPanelSelect : onPanelCellClick,
    onCellMouseEnter: onPanelCellMouseEnter,
    onHeaderLabelClick: onStartPanelHeaderLabelClick,
  }));

  const endPanelProps = computed(() => ({
    ...endHeaderProps.value,
    rangeValues: value.value,
    disabledDate: getDisabledDateFunc(1),
    onSelect: endHeaderMode?.value ? onEndHeaderPanelSelect : onPanelCellClick,
    onCellMouseEnter: onPanelCellMouseEnter,
    onHeaderLabelClick: onEndPanelHeaderLabelClick,
  }));
</script>
