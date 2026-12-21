import type { CSSProperties, InjectionKey, PublicProps, Ref, Slots } from 'vue';

export type { JsonFormProviderConfig } from '../json-form/types';
import type { VirtualListProps } from '../_components/virtual-list/interface';
import type { Size } from '../_utils/constant';
import type { ButtonProps } from '../button';
import type { ShortcutType, WeekStart } from '../date-picker/interface';
import type { EllipsisTooltipProps } from '../ellipsis';
import type { JsonFormProviderConfig } from '../json-form/types';
import type { SdLang } from '../locale/interface';
import type { PaginationProps } from '../pagination';
import type { PaginationSelectProps } from '../pagination/interface';
import type { ScrollbarProps } from '../scrollbar';
import type { SpinProps as SpinOwnProps } from '../spin/interface';
import type { TableProps, TablePagePosition } from '../table';
import type { SDThemeNormalized, SdThemeMode } from './theme';

type SpinProps = SpinOwnProps & PublicProps;

export interface ConfigProviderModal {
  mask?: boolean;
  maskClosable?: boolean;
  maskStyle?: CSSProperties;
  alignCenter?: boolean;
  escToClose?: boolean;
  draggable?: boolean;
  closable?: boolean;
  titleAlign?: 'start' | 'center';
  titleEllipsisTooltip?: boolean | EllipsisTooltipProps;
  top?: number | string;
  footer?: boolean;
  hideCancel?: boolean;
  okText?: string;
  cancelText?: string;
  okButtonProps?: ButtonProps;
  cancelButtonProps?: ButtonProps;
  width?: number | string;
}

export interface ConfigProviderDrawer {
  placement?: 'top' | 'right' | 'bottom' | 'left';
  mask?: boolean;
  maskClosable?: boolean;
  escToClose?: boolean;
  closable?: boolean;
  header?: boolean;
  footer?: boolean;
  titleEllipsisTooltip?: boolean | EllipsisTooltipProps;
  hideCancel?: boolean;
  okText?: string;
  cancelText?: string;
  okButtonProps?: ButtonProps;
  cancelButtonProps?: ButtonProps;
  width?: number | string;
  height?: number | string;
}

export interface ConfigProviderDatePicker {
  shortcuts?: ShortcutType[];
  shortcutsPosition?: 'left' | 'bottom' | 'right';
  previewShortcut?: boolean;
  showConfirmBtn?: boolean;
  showNowBtn?: boolean;
  dayStartOfWeek?: WeekStart;
  abbreviation?: boolean;
}

export interface ConfigProviderPagination {
  pageSizeOptions?: number[];
  defaultPageSize?: number;
  showTotal?: boolean;
  showMore?: boolean;
  showJumper?: boolean;
  showPageSize?: boolean;
  autoAdjust?: boolean;
  baseSize?: number;
  bufferSize?: number;
  pageSizeProps?: PaginationSelectProps;
}

export interface ConfigProviderColorPicker {
  swatchColors?: string[];
}

export interface ConfigProviderTable {
  bordered?: TableProps<Record<string, unknown>>['bordered'];
  hoverable?: boolean;
  stripe?: boolean;
  pagination?: boolean | PaginationProps;
  pagePosition?: TablePagePosition;
  indentSize?: number;
  showHeader?: boolean;
  filterIconAlignLeft?: boolean;
  hideExpandButtonOnEmpty?: boolean;
  columnResizable?: boolean;
  summaryText?: string;
  stickyHeader?: boolean | number;
  scrollbar?: boolean | ScrollbarProps;
  showEmptyTree?: boolean;
}

export interface ConfigProviderMessage {
  deduplicate?: boolean;
  /** 是否将消息类型纳入去重比较，默认 true */
  deduplicateByType?: boolean;
}

export interface ConfigProviderNotification {
  deduplicate?: boolean;
  /** 是否将消息类型纳入去重比较，默认 true */
  deduplicateByType?: boolean;
}

export interface ConfigProvider {
  slots: Slots;
  prefixCls?: string;
  locale?: SdLang | undefined;
  componentDisabled?: boolean | undefined;
  size?: Size | undefined;
  allowClear?: boolean;
  allowSearch?: boolean;
  virtualListProps?: VirtualListProps | undefined;
  autoInsertSpaceInButton?: boolean;
  updateAtScroll?: boolean;
  scrollToClose?: boolean;
  exchangeTime?: boolean;
  rtl?: boolean;
  datePicker?: ConfigProviderDatePicker | undefined;
  message?: ConfigProviderMessage | undefined;
  notification?: ConfigProviderNotification | undefined;
  modal?: ConfigProviderModal | undefined;
  drawer?: ConfigProviderDrawer | undefined;
  pagination?: ConfigProviderPagination | undefined;
  colorPicker?: ConfigProviderColorPicker | undefined;
  table?: ConfigProviderTable | undefined;
  spinProps?: SpinProps | undefined;
  basicCrudTableSpinProps?: SpinProps | undefined;
  cardSpinProps?: SpinProps | undefined;
  cascaderSpinProps?: SpinProps | undefined;
  listSpinProps?: SpinProps | undefined;
  qrCodeSpinProps?: SpinProps | undefined;
  selectSpinProps?: SpinProps | undefined;
  tableSpinProps?: SpinProps | undefined;
  timelineSpinProps?: SpinProps | undefined;
  toolbarSpinProps?: SpinProps | undefined;
  treeSelectSpinProps?: SpinProps | undefined;
  jsonForm?: JsonFormProviderConfig | undefined;
  theme?: SDThemeNormalized;
}

export const configProviderInjectionKey: InjectionKey<ConfigProvider> = Symbol('SDConfigProvider');

export const themePopupContainerInjectionKey: InjectionKey<Ref<HTMLElement | null>> =
  Symbol('SDThemePopupContainer');

export const inheritedThemeInjectionKey: InjectionKey<{
  variables: Ref<Record<string, string>>;
  mode: Ref<SdThemeMode | undefined>;
}> = Symbol('SDInheritedTheme');
