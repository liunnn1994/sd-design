<template>
  <div :class="prefixCls">
    <div :class="`${prefixCls}-header`">
      <slot
        name="title"
        :count-total="dataInfo.data.length"
        :count-selected="dataInfo.selected.length"
        :search-value="filter"
        :checked="checked"
        :indeterminate="indeterminate"
        :on-select-all-change="handleSelectAllChange"
        :on-clear="handleClear"
      >
        <span :class="`${prefixCls}-header-title`">
          <span
            v-if="allowClear || simple || !showSelectAll"
            :class="`${prefixCls}-header-title-simple`"
          >
            {{ title }}
          </span>
          <checkbox
            v-else
            :model-value="checked"
            :indeterminate="indeterminate"
            :disabled="disabled"
            uninject-group-context
            @change="handleSelectAllChange"
          >
            {{ title }}
          </checkbox>
        </span>
        <icon-hover
          v-if="allowClear"
          :disabled="disabled"
          :class="`${prefixCls}-header-clear-btn`"
          @click="handleClear"
        >
          <icon-delete />
        </icon-hover>
        <span v-else-if="!simple" :class="`${prefixCls}-header-count`">
          {{ dataInfo.selected.length }} / {{ dataInfo.data.length }}
        </span>
      </slot>
    </div>
    <div v-if="showSearch" :class="`${prefixCls}-search`">
      <input-search
        v-model="filter"
        :disabled="disabled"
        v-bind="inputSearchProps"
        @change="handleSearch"
      />
    </div>
    <div :class="`${prefixCls}-body`">
      <Scrollbar v-if="filteredData.length > 0">
        <slot
          :data="filteredData"
          :selected-keys="transferCtx?.selected"
          :on-select="transferCtx?.onSelect"
        >
          <list :class="`${prefixCls}-list`" :bordered="false">
            <transfer-list-item
              v-for="item of filteredData"
              :key="item.value"
              :type="type"
              :data="item"
              :simple="simple"
              :allow-clear="allowClear"
              :disabled="disabled || item.disabled"
            />
          </list>
        </slot>
      </Scrollbar>
      <Empty v-else :class="`${prefixCls}-empty`" />
    </div>
    <Pagination
      v-if="pageInfo.pages > 1"
      size="mini"
      simple
      :total="matches.length"
      :page-size="pageSize!"
      :current="pageInfo.page"
      :disabled="disabled"
      @change="current = $event"
    />
  </div>
</template>

<script setup lang="ts">
  import { computed, inject, PropType, ref, watch } from 'vue';

  import {
    getTransferPage,
    createTransferViewFoundation,
  } from '@sdata/web-core/transfer/foundation';

  import IconHover from '../_components/icon-hover.vue';
  import { getPrefixCls } from '../_utils/global-config';
  import Checkbox from '../checkbox';
  import Empty from '../empty/empty.vue';
  import IconDelete from '../icon/icon-delete';
  import Input from '../input';
  import List from '../list';
  import Pagination from '../pagination';
  import Scrollbar from '../scrollbar';
  import { transferInjectionKey } from './context';
  import { DataInfo, TransferItem } from './interface';
  import TransferListItem from './transfer-list-item.vue';

  defineOptions({ name: 'TransferView' });

  const InputSearch = Input.Search;

  const props = defineProps({
    type: {
      type: String as PropType<'source' | 'target'>,
      required: true,
    },
    dataInfo: {
      type: Object as PropType<DataInfo>,
      required: true,
    },
    title: String,
    data: {
      type: Array as PropType<TransferItem[]>,
      required: true,
    },
    disabled: Boolean,
    allowClear: Boolean,
    selected: {
      type: Array as PropType<string[]>,
      required: true,
    },
    pageSize: Number as PropType<number | undefined>,
    filterOption: Function as PropType<
      ((query: string, item: TransferItem, direction: 'source' | 'target') => boolean) | undefined
    >,
    showSearch: Boolean,
    showSelectAll: Boolean,
    simple: Boolean,
    inputSearchProps: {
      type: Object as import('vue').PropType<Record<string, unknown> | undefined>,
    },
  });

  const emit = defineEmits<{
    search: [_value: string, _type: 'source' | 'target'];
  }>();

  const prefixCls = getPrefixCls('transfer-view');
  const filter = ref('');
  const transferCtx = inject(transferInjectionKey, undefined);

  const foundation = createTransferViewFoundation({
    getDataInfo: () => props.dataInfo,
    getSelected: () => props.selected,
    getFilter: () => filter.value,
    isDisabled: () => props.disabled,
    onSelect: (value) => transferCtx?.onSelect(value),
    moveTo: (values, target) => transferCtx?.moveTo(values, target),
  });
  const checked = computed(foundation.isChecked);
  const indeterminate = computed(foundation.isIndeterminate);
  const handleSelectAllChange = foundation.selectAll;
  const matches = computed(() => {
    const { filterOption, type } = props;
    return foundation.getFilteredData(
      filterOption && ((query, item) => filterOption(query, item, type)),
    );
  });

  const current = ref(1);
  const pageInfo = computed(() => getTransferPage(matches.value, current.value, props.pageSize));
  const filteredData = computed(() => pageInfo.value.items);
  watch(filter, () => {
    current.value = 1;
  });
  watch(
    () => pageInfo.value.page,
    (page) => {
      current.value = page;
    },
  );
  const handleSearch = (value: string) => {
    emit('search', value, props.type);
  };

  const handleClear = foundation.clear;
</script>
