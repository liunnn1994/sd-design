import {
  actionColumnId,
  getCrudRowKey,
  getCrudTableOptions,
} from '@sdata/web-core/basic-crud-table/table-options';
import {
  createElement,
  useCallback,
  useImperativeHandle,
  useMemo,
  useRef,
  type MouseEvent,
} from 'react';

import type { BasicCrudTableActionSlotProps, BasicCrudTableProps } from './types.js';

import { Button, type ButtonProps } from '../button/index.js';
import { useConfig, usePrefix } from '../config-provider/index.js';
import { Link } from '../link/index.js';
import { useI18n } from '../locale/index.js';
import { Popconfirm } from '../popconfirm/index.js';
import { Space } from '../space/index.js';
import { Spin } from '../spin/index.js';
import {
  Table,
  type TableColumn,
  type TableColumnInstance,
  type TableScrollTarget,
  type TableData,
  type TableInstance,
} from '../table/index.js';
import { Toolbar, type ToolbarInstance } from '../toolbar/index.js';
import { BasicCrudModal, type CrudModalInstance } from './modal.js';
import { useCrudTable } from './use-table.js';

export function BasicCrudTable<Row extends TableData = TableData>(props: BasicCrudTableProps<Row>) {
  const { tableProps = {}, toolbarProps = {}, slots = {} } = props;
  const config = useConfig();
  const prefix = usePrefix('basic-crud-table');
  const { t } = useI18n();
  const toolbar = useRef<ToolbarInstance>(null);
  const modal = useRef<CrudModalInstance<Row>>(null);
  const table = useRef<
    TableInstance<Row> & { scrollIntoView: (target: TableScrollTarget) => void }
  >(null);
  const tableRef = tableProps.ref;
  const attachTable = useCallback(
    (instance: typeof table.current) => {
      table.current = instance;
      if (typeof tableRef === 'function') {
        const cleanup = tableRef(instance);
        return () => {
          table.current = null;
          if (typeof cleanup === 'function') cleanup();
          else tableRef(null);
        };
      }
      if (tableRef) tableRef.current = instance;
    },
    [tableRef],
  );
  const state = useCrudTable(
    {
      ...props,
      pagination: tableProps.pagination,
      defaultPageSize: config.pagination?.defaultPageSize,
    },
    toolbar,
    modal,
    table,
  );
  const { foundation } = state;
  useImperativeHandle(
    props.ref,
    () => ({
      fetchTableData: foundation.handleFetchData,
      search: foundation.handleSearch,
      reset: foundation.reset,
      resetToolbar: foundation.resetToolbar,
      resetTable: foundation.handleReset,
      create: foundation.handleCreate,
      edit: foundation.handleEdit,
      delete: foundation.executeDelete,
      get tableData() {
        return state.tableData.value;
      },
      get fetchData() {
        return state.state.fetchData;
      },
      get isCreate() {
        return modal.current?.type === 'create';
      },
      get modalRef() {
        return modal.current;
      },
    }),
    [foundation, state.tableData, state.state],
  );
  const render = (name: string, data: Record<string, unknown> = {}) => slots[name]?.(data);
  const names = (family: string, exclude: string[] = []) =>
    Object.keys(slots)
      .filter(
        (name) =>
          name.startsWith(`${family}__`) && !exclude.includes(name.slice(family.length + 2)),
      )
      .map((name) => name.slice(family.length + 2));
  const createButton = createElement(
    Button,
    {
      type: 'primary',
      ...props.createBtn,
      onClick(event: MouseEvent<HTMLButtonElement | HTMLAnchorElement>) {
        if (props.createBtn?.href !== undefined)
          props.createBtn.onClick?.(event as MouseEvent<HTMLAnchorElement>);
        else props.createBtn?.onClick?.(event as MouseEvent<HTMLButtonElement>);
        foundation.handleCreate();
      },
    } as ButtonProps,
    t('basicCrudTable.create'),
  );
  const action = (data: BasicCrudTableActionSlotProps<Row>) => {
    const row = data.record;
    const edit = typeof props.editBtn === 'function' ? props.editBtn(row) : props.editBtn;
    const remove = typeof props.deleteBtn === 'function' ? props.deleteBtn(row) : props.deleteBtn;
    const name = props.deleteNameKey
      ? state.state.pendingDeleteRow?.[props.deleteNameKey]
      : undefined;
    const content =
      state.state.customDeleteConfirmContent ??
      (name
        ? t('basicCrudTable.deleteNamedConfirm', String(name))
        : t('basicCrudTable.deleteConfirm'));
    return (
      <Space>
        {render('table__action_prepend', { ...data })}
        {props.showEdit !== false && (
          <Link
            ellipsis={false}
            {...edit}
            onClick={(event) => {
              edit?.onClick?.(event);
              void foundation.handleEdit(row, data);
            }}
          >
            {t('basicCrudTable.edit')}
          </Link>
        )}
        {props.showDelete !== false && (
          <Popconfirm
            content={content}
            type="warning"
            onBeforeOk={() => foundation.executeDelete(row)}
            onPopupVisibleChange={(visible) => {
              void foundation.handleDeletePopupChange(visible, row);
            }}
          >
            <Link ellipsis={false} status="danger" {...remove}>
              {t('basicCrudTable.delete')}
            </Link>
          </Popconfirm>
        )}
        {render('table__action_append', { ...data })}
      </Space>
    );
  };
  const latestAction = useRef(action);
  latestAction.current = action;
  // A stable cell component keeps the popconfirm open while async content loads.
  const renderAction = useCallback(
    ({
      row,
      column,
    }: {
      row: { original: Row; index: number };
      column: TableColumnInstance<Row>;
    }) => latestAction.current({ record: row.original, column, rowIndex: row.index }),
    [],
  );
  const actionTitle = t('basicCrudTable.actions');
  const { columns: inputColumns, slots: inputSlots, showActionColumn, actionWidth } = props;
  const columns = useMemo(() => {
    const result = inputColumns.map((column): TableColumn<Row> => {
      const id = column.id ?? ('accessorKey' in column ? column.accessorKey : undefined);
      const slot = id === undefined ? undefined : inputSlots?.[`table__${String(id)}`];
      return slot
        ? {
            ...column,
            cell: ({ row, column }) => slot({ record: row.original, column, rowIndex: row.index }),
          }
        : column;
    });
    if (showActionColumn !== false) {
      result.push({
        id: actionColumnId,
        header: actionTitle,
        size: actionWidth ?? 120,
        cell: renderAction,
      });
    }
    return result;
  }, [inputColumns, inputSlots, showActionColumn, actionWidth, actionTitle, renderAction]);
  const options = getCrudTableOptions(
    tableProps.options,
    state.state.current,
    state.state.pageSize,
    state.state.total,
    state.state.sorter.sort_by,
    props.sortMode !== 'local',
    props.showActionColumn !== false,
    foundation.handlePageChange,
    foundation.handlePageSizeChange,
    foundation.handleSortChange,
  );
  return (
    <section
      className={[
        prefix,
        props.className,
        props.fullHeight && `${prefix}-full-height`,
        state.loading.value && `${prefix}-loading`,
      ]
        .filter(Boolean)
        .join(' ')}
      aria-busy={state.loading.value}
      style={props.style}
    >
      {props.showHeader !== false && (
        <header className={`${prefix}-header`}>
          {slots.header__title ? (
            render('header__title', { title: props.title })
          ) : props.showTitle !== false && props.title ? (
            <h3 className={`${prefix}-title`}>{props.title}</h3>
          ) : null}
          {render('header__extra')}
          {props.showToolbar === false && props.showCreate !== false && (
            <div className={`${prefix}-header-actions`}>{createButton}</div>
          )}
          {props.showToolbar !== false && (
            <Toolbar
              {...toolbarProps}
              ref={toolbar}
              value={state.toolbarModel.value}
              onValueChange={(next) => {
                state.toolbarModel.value = next;
                toolbarProps.onValueChange?.(next);
              }}
              loading={state.loading.value}
              searchBtn={props.searchBtn}
              resetBtn={props.resetBtn}
              onSearch={(params) => {
                toolbarProps.onSearch?.(params);
                void foundation.handleSearch();
              }}
              onReset={() => {
                toolbarProps.onReset?.();
                void foundation.handleReset();
              }}
              slots={{
                ...toolbarProps.slots,
                ...Object.fromEntries(
                  names('toolbar', [
                    'default',
                    'action_prepend',
                    'action_middle',
                    'action_append',
                  ]).map((name) => [name, (data) => render(`toolbar__${name}`, { ...data })]),
                ),
              }}
              actionPrepend={
                slots.toolbar__action_prepend
                  ? render('toolbar__action_prepend')
                  : toolbarProps.actionPrepend
              }
              actionAppend={
                <>
                  {render('toolbar__action_middle')}
                  {props.showCreate !== false && createButton}
                  {render('toolbar__action_append')}
                </>
              }
            >
              {slots.toolbar__default ? render('toolbar__default') : toolbarProps.children}
            </Toolbar>
          )}
        </header>
      )}
      <Spin
        {...config.basicCrudTableSpinProps}
        {...props.spinProps}
        loading={state.loading.value}
        className={[
          `${prefix}-body`,
          props.spinProps?.className ?? config.basicCrudTableSpinProps?.className,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        <Table
          {...tableProps}
          ref={attachTable}
          columns={columns}
          data={state.tableData.value}
          options={options}
          scrollbar={tableProps.scrollbar ?? !!props.fullHeight}
          rowKey={tableProps.rowKey ?? getCrudRowKey}
          scroll={props.fullHeight ? { ...tableProps.scroll, y: '100%' } : tableProps.scroll}
          {...(slots.table__empty && { renderEmpty: () => render('table__empty') })}
          {...(slots.table__footer && { renderFooter: () => render('table__footer') })}
        />
      </Spin>
      <BasicCrudModal
        ref={modal}
        model={props.modalModel}
        defaultModel={props.defaultModalModel}
        visible={props.modalVisible}
        onModelChange={props.onModalModelChange}
        onVisibleChange={props.onModalVisibleChange}
        modalProps={props.modalProps}
        modalFormProps={props.modalFormProps}
        createApi={props.createApi}
        updateApi={props.updateApi}
        detailApi={props.detailApi}
        valueTransformer={props.valueTransformer}
        beforeSubmit={props.beforeModalSubmit}
        onSuccess={(result, context) => {
          void foundation.handleModalSuccess(result, context);
        }}
        onClose={props.onModalClose}
        onError={props.onError}
        slots={Object.fromEntries(
          names('modal').map((name) => [name, (data) => render(`modal__${name}`, { ...data })]),
        )}
      />
    </section>
  );
}
