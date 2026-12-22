import type { MessagePosition, NoticeItem } from '@sdata/web-core/notice/types';

import { AppContext, RenderFunction } from 'vue';

import { MessageType } from '../_utils/constant';
import { RenderContent } from '../_utils/types';
export { MESSAGE_POSITION } from '@sdata/web-core/notice/types';
export type { MessagePosition } from '@sdata/web-core/notice/types';

export interface MessageMethod {
  /**
   * @zh 显示信息提示
   * @en Show info message
   */
  info: (config: string | MessageConfig, appContext?: AppContext) => MessageReturn;
  /**
   * @zh 显示成功提示
   * @en Show success message
   */
  success: (config: string | MessageConfig, appContext?: AppContext) => MessageReturn;
  /**
   * @zh 显示警告提示
   * @en Show warning message
   */
  warning: (config: string | MessageConfig, appContext?: AppContext) => MessageReturn;
  /**
   * @zh 显示错误提示
   * @en Show error message
   */
  error: (config: string | MessageConfig, appContext?: AppContext) => MessageReturn;
  /**
   * @zh 显示加载中提示
   * @en Show loading message
   */
  loading: (config: string | MessageConfig, appContext?: AppContext) => MessageReturn;
  /**
   * @zh 显示提示
   * @en Show message
   * @version 2.41.0
   */
  normal: (config: string | MessageConfig, appContext?: AppContext) => MessageReturn;
  /**
   * @zh 清空全部提示
   * @en Clear all messages
   */
  clear: (position?: MessagePosition) => void;
}

export interface MessageConfig {
  /**
   * @zh 是否去重；优先于 ConfigProvider，false 时允许重复弹出
   * @en Whether to deduplicate; overrides ConfigProvider, false allows duplicates
   */
  deduplicate?: boolean;
  /**
   * @zh 是否将类型纳入去重比较，默认 true；优先于 ConfigProvider
   * @en Whether to include type when deduplicating, defaults to true; overrides ConfigProvider
   */
  deduplicateByType?: boolean;
  /**
   * @zh 内容
   * @en Content
   */
  content: RenderContent;
  /**
   * @zh 唯一id
   * @en Unique id
   */
  id?: string;
  /**
   * @zh 消息的图标
   * @en Message icon
   */
  icon?: RenderFunction;
  /**
   * @zh 消息的位置
   * @en Location of the message
   * @type 'top'|'bottom'
   */
  position?: MessagePosition;
  /**
   * @zh 是否显示图标
   * @en Whether to show icon
   */
  showIcon?: boolean;
  /**
   * @zh 是否显示关闭按钮
   * @en Whether to show the close button
   */
  closable?: boolean;
  /**
   * @zh 消息显示的持续时间
   * @en The duration of the message display
   */
  duration?: number;
  /**
   * @zh 悬停时是否暂停自动关闭计时
   * @en Whether to pause the auto-close timer on hover
   */
  pauseOnHover?: boolean;
  /**
   * @zh 关闭时的回调函数
   * @en Callback function when closing
   * @param id
   */
  onClose?: (id: number | string) => void;
  /**
   * @zh 设置鼠标移入后不会自动关闭
   * @en The mouse to move into the component will not automatically close
   * @version 2.39.0
   */
  resetOnHover?: boolean;
}

export interface MessageReturn {
  /**
   * @zh 关闭当前消息
   * @en Close current message
   */
  close: () => void;
}

export interface MessageItem extends Omit<NoticeItem<RenderContent>, 'title'> {
  type?: MessageType | 'loading' | 'normal';
  icon?: RenderFunction;
  resetOnHover?: boolean;
}
