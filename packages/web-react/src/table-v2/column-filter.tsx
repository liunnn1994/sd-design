import type { TableV2ColumnInstance } from '@sdata/web-core/table-v2/types';
import type { RowData } from '@tanstack/react-table';
import type { ReactNode, Ref } from 'react';

import {
  getTableV2FilterDraft,
  getTableV2FilterOptions,
  toggleTableV2FilterValues,
  usesTableV2Facets,
} from '@sdata/web-core/table-v2/filter';
import { getTableV2HeaderText } from '@sdata/web-core/table-v2/foundation';
import { useRef, useState } from 'react';

import type { InputInstance } from '../input/index.js';

import { Button } from '../button/index.js';
import { Checkbox } from '../checkbox/index.js';
import { PerformantEllipsis } from '../ellipsis/index.js';
import IconFilter from '../icon/icon-filter.js';
import IconSearch from '../icon/icon-search.js';
import { Input } from '../input/index.js';
import { useI18n } from '../locale/index.js';
import { Radio, RadioGroup } from '../radio/index.js';
import { Trigger } from '../trigger/index.js';

function FilterPanel<T extends RowData>({
  column,
  prefix,
  close,
  inputRef,
}: {
  column: TableV2ColumnInstance<T>;
  prefix: string;
  close: () => void;
  inputRef: Ref<InputInstance>;
}) {
  const { t } = useI18n();
  const multiple = column.columnDef.meta?.filterMultiple ?? true;
  const facets = usesTableV2Facets(column);
  const [search, setSearch] = useState(() => (facets ? '' : String(column.getFilterValue() ?? '')));
  const [draft, setDraft] = useState<unknown[]>(() => getTableV2FilterDraft(column));
  const options = facets
    ? getTableV2FilterOptions(column, search, t('table.filterEmptyValue'))
    : [];
  const values = options.map((option) => option.value);
  const tally = values.filter((value) => draft.includes(value)).length;
  const update = (valuesToToggle: unknown[], checked: boolean) =>
    setDraft((current) => toggleTableV2FilterValues(current, valuesToToggle, checked));
  const apply = () => {
    column.setFilterValue(facets ? draft : search);
    close();
  };

  return (
    <>
      <div className={`${prefix}-v2-filter-search`}>
        <Input
          ref={inputRef}
          size="small"
          allowClear
          prefix={<IconSearch />}
          placeholder={facets ? t('table.filterSearch') : getTableV2HeaderText(column)}
          inputAttrs={{
            'aria-label': facets ? t('table.filterSearch') : getTableV2HeaderText(column),
          }}
          value={search}
          onValueChange={setSearch}
          onPressEnter={() => {
            if (!facets) apply();
          }}
        />
      </div>
      {facets && (
        <>
          {multiple && (
            <div className={`${prefix}-v2-filter-all`}>
              <Checkbox
                uninjectGroupContext
                disabled={!values.length}
                modelValue={tally > 0 && tally === values.length}
                indeterminate={tally > 0 && tally < values.length}
                onChange={(value) => update(values, value === true)}
              >
                {t('table.filterSelectAll')}
              </Checkbox>
            </div>
          )}
          {!multiple && options.length > 0 ? (
            <RadioGroup
              aria-label={`Filter ${getTableV2HeaderText(column)}`}
              direction="vertical"
              className={`${prefix}-v2-filter-options`}
              value={options.find((option) => draft.includes(option.value))?.id ?? -1}
              onChange={(id) => {
                const choice = options.find((option) => option.id === id);
                if (choice) setDraft([choice.value]);
              }}
            >
              {options.map(({ id, label }) => (
                <Radio key={id} value={id}>
                  <PerformantEllipsis>{label}</PerformantEllipsis>
                </Radio>
              ))}
            </RadioGroup>
          ) : (
            <ul className={`${prefix}-v2-filter-options`}>
              {options.length ? (
                options.map(({ id, value, label }) => (
                  <li key={id}>
                    <Checkbox
                      uninjectGroupContext
                      modelValue={draft.includes(value)}
                      onChange={(checked) => update([value], checked === true)}
                    >
                      <PerformantEllipsis>{label}</PerformantEllipsis>
                    </Checkbox>
                  </li>
                ))
              ) : (
                <li className={`${prefix}-v2-filter-empty`}>{t('table.filterNoMatches')}</li>
              )}
            </ul>
          )}
        </>
      )}
      <div className={`${prefix}-v2-filter-actions`}>
        <Button
          size="mini"
          type="text"
          disabled={!column.getIsFiltered() && !(facets ? draft.length : search)}
          onClick={() => {
            column.setFilterValue(undefined);
            close();
          }}
        >
          {t('table.resetText')}
        </Button>
        <Button size="mini" type="primary" onClick={apply}>
          {t('table.okText')}
        </Button>
      </div>
    </>
  );
}

export function TableV2ColumnFilter<T extends RowData>({
  column,
  prefix,
  renderFilter,
  renderFilterIcon,
}: {
  column: TableV2ColumnInstance<T>;
  prefix: string;
  renderFilterIcon?: ((column: TableV2ColumnInstance<T>) => ReactNode) | undefined;
  renderFilter?: ((column: TableV2ColumnInstance<T>) => ReactNode) | undefined;
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const input = useRef<InputInstance>(null);
  const label = `Filter ${getTableV2HeaderText(column)}`;
  const close = () => {
    setOpen(false);
    button.current?.focus();
  };
  return (
    <Trigger
      trigger="click"
      position="br"
      popupOffset={6}
      escToClose
      ariaHasPopup="dialog"
      popupVisible={open}
      onPopupVisibleChange={setOpen}
      onShow={() => input.current?.focus()}
      content={
        <div
          role="dialog"
          aria-label={label}
          className={`${prefix}-v2-filter-panel`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.stopPropagation();
              close();
            }
          }}
        >
          {renderFilter ? (
            renderFilter(column)
          ) : (
            <FilterPanel column={column} prefix={prefix} close={close} inputRef={input} />
          )}
        </div>
      }
    >
      <button
        ref={button}
        type="button"
        aria-label={label}
        className={[
          `${prefix}-filters`,
          `${prefix}-v2-filter-button`,
          column.getIsFiltered() && `${prefix}-filters-active`,
          open && `${prefix}-filters-open`,
        ]
          .filter(Boolean)
          .join(' ')}
      >
        {renderFilterIcon ? renderFilterIcon(column) : <IconFilter aria-hidden="true" />}
      </button>
    </Trigger>
  );
}
