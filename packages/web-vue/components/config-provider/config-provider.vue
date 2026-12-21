<template>
  <ThemeProvider :theme="theme" :theme-mode="themeMode" :global="global">
    <slot />
  </ThemeProvider>
</template>

<script setup lang="ts">
  import type { PropType } from 'vue';
  import {
    computed,
    inject,
    provide,
    reactive,
    toRefs,
    getCurrentInstance,
    watch,
    useSlots,
    onBeforeUpdate,
  } from 'vue';

  import type { SpinProps } from '../spin';

  import { VirtualListProps } from '../_components/virtual-list/interface';
  import { Size } from '../_utils/constant';
  import { SdLang } from '../locale/interface';
  import {
    ConfigProviderColorPicker,
    ConfigProviderDatePicker,
    ConfigProviderDrawer,
    type JsonFormProviderConfig,
    ConfigProviderMessage,
    ConfigProviderNotification,
    ConfigProviderModal,
    ConfigProviderPagination,
    ConfigProviderTable,
    configProviderInjectionKey,
  } from './context';
  import { SdThemeConfig, SdThemeMode, normalizeTheme } from './theme';
  import ThemeProvider from './theme-provider.vue';

  defineOptions({ name: 'ConfigProvider' });

  const props = defineProps({
    /**
     * @zh 组件类名前缀
     * @en Component classname prefix
     */
    prefixCls: {
      type: String,
      default: 'sd',
    },
    /**
     * @zh 配置语言包
     * @en Configure language pack
     */
    locale: {
      type: Object as PropType<SdLang>,
    },
    /**
     * @zh 大小
     * @en Size
     * @version 2.14.0
     */
    componentDisabled: { type: Boolean, default: undefined },
    size: {
      type: String as PropType<Size>,
    },
    /**
     * @zh 是否默认开启清除按钮
     * @en Whether to enable clear buttons by default
     */
    allowClear: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 当按钮中是两个汉字时，自动在两个汉字中添加一个空格。
     * @en When there are two Chinese characters in the button, a space is automatically added between two Chinese characters.
     */
    autoInsertSpaceInButton: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否默认开启搜索
     * @en Whether to enable search by default
     */
    allowSearch: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 下拉类组件默认虚拟滚动参数，仅对 Select、AutoComplete、Cascader、TreeSelect 等下拉组件生效
     * @en Default virtual list props for dropdown-like components such as Select, AutoComplete, Cascader, and TreeSelect
     */
    virtualListProps: {
      type: Object as PropType<VirtualListProps>,
    },
    /**
     * @zh 是否全局生效
     * @en Is global effect
     * @version 2.25.0
     */
    global: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否在容器滚动时更新弹出框的位置
     * @us Whether to update the position of the popup when the container is scrolled
     * @version 2.25.0
     */
    updateAtScroll: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否在滚动时关闭弹出框
     * @en Whether to close the popover when scrolling
     * @version 2.46.0
     */
    scrollToClose: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh 是否交换时间
     * @en Whether to exchange time
     * @version 2.48.0
     */
    exchangeTime: {
      type: Boolean,
      default: true,
    },
    /**
     * @zh 视图的表现形式是从右开始向左结束
     * @en View starts from the right and ends on the left
     */
    rtl: {
      type: Boolean,
      default: false,
    },
    /**
     * @zh DatePicker 组件默认配置
     * @en Default config for DatePicker
     */
    datePicker: {
      type: Object as PropType<ConfigProviderDatePicker>,
    },
    /**
     * @zh Message 全局提示默认配置
     * @en Default config for global messages
     */
    message: {
      type: Object as PropType<ConfigProviderMessage>,
    },
    /**
     * @zh Notification 全局通知默认配置
     * @en Default config for global notifications
     */
    notification: {
      type: Object as PropType<ConfigProviderNotification>,
    },
    /**
     * @zh Modal 组件默认配置
     * @en Default config for Modal
     */
    modal: {
      type: Object as PropType<ConfigProviderModal>,
    },
    /**
     * @zh Drawer 组件默认配置
     * @en Default config for Drawer
     */
    drawer: {
      type: Object as PropType<ConfigProviderDrawer>,
    },
    /**
     * @zh Pagination 组件默认配置
     * @en Default config for Pagination
     */
    pagination: {
      type: Object as PropType<ConfigProviderPagination>,
    },
    /**
     * @zh ColorPicker 组件默认配置
     * @en Default config for ColorPicker
     */
    colorPicker: {
      type: Object as PropType<ConfigProviderColorPicker>,
    },
    /**
     * @zh Table 组件默认配置
     * @en Default config for Table
     */
    table: {
      type: Object as PropType<ConfigProviderTable>,
    },
    /**
     * @zh Spin 组件默认属性
     * @en Default props for Spin
     */
    spinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh BasicCrudTable 内部 Spin 的默认属性
     * @en Default props for Spin inside BasicCrudTable
     */
    basicCrudTableSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh Card 内部 Spin 的默认属性
     * @en Default props for Spin inside Card
     */
    cardSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh Cascader 内部 Spin 的默认属性
     * @en Default props for Spin inside Cascader
     */
    cascaderSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh List 内部 Spin 的默认属性
     * @en Default props for Spin inside List
     */
    listSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh QrCode 内部 Spin 的默认属性
     * @en Default props for Spin inside QrCode
     */
    qrCodeSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh Select 内部 Spin 的默认属性
     * @en Default props for Spin inside Select
     */
    selectSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh Table 内部 Spin 的默认属性，优先于 `spinProps`
     * @en Default props for Spin inside Table, taking precedence over `spinProps`
     */
    tableSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh Timeline 内部 Spin 的默认属性
     * @en Default props for Spin inside Timeline
     */
    timelineSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh Toolbar 内部 Spin 的默认属性
     * @en Default props for Spin inside Toolbar
     */
    toolbarSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh TreeSelect 内部 Spin 的默认属性
     * @en Default props for Spin inside TreeSelect
     */
    treeSelectSpinProps: {
      type: Object as PropType<SpinProps>,
    },
    /**
     * @zh JsonForm 组件默认配置
     * @en Default config for JsonForm
     */
    jsonForm: {
      type: Object as PropType<JsonFormProviderConfig>,
    },
    /**
     * @zh 主题配置对象
     * @en Runtime theme configuration object
     */
    theme: {
      type: Object as PropType<SdThemeConfig>,
    },
    /**
     * @zh 主题模式，可局部覆盖到当前 ConfigProvider 子树
     * @en Theme mode applied to the current ConfigProvider subtree
     */
    themeMode: {
      type: String as PropType<SdThemeMode>,
    },
  });

  /**
   * @zh 自定义空状态元素
   * @en Custom empty element
   * @slot empty
   * @binding {string} component
   * @version 2.28.0
   */
  /**
   * @zh 自定义加载中元素
   * @en Custom loading element
   * @slot loading
   * @version 2.28.0
   */
  const slots = useSlots();
  const {
    prefixCls,
    locale,
    size,
    allowClear,
    autoInsertSpaceInButton,
    allowSearch,
    virtualListProps,
    updateAtScroll,
    scrollToClose,
    exchangeTime,
    rtl,
    datePicker,
    message,
    notification,
    modal,
    drawer,
    pagination,
    colorPicker,
    table,
    spinProps,
    basicCrudTableSpinProps,
    cardSpinProps,
    cascaderSpinProps,
    listSpinProps,
    qrCodeSpinProps,
    selectSpinProps,
    tableSpinProps,
    timelineSpinProps,
    toolbarSpinProps,
    treeSelectSpinProps,
    jsonForm,
  } = toRefs(props);

  const parentConfig = inject(configProviderInjectionKey, undefined);
  const config = reactive({
    componentDisabled: computed(() => props.componentDisabled ?? parentConfig?.componentDisabled),
    slots: { ...slots },
    prefixCls,
    locale,
    size,
    allowClear,
    autoInsertSpaceInButton,
    allowSearch,
    virtualListProps,
    updateAtScroll,
    scrollToClose,
    exchangeTime,
    rtl,
    datePicker,
    message,
    notification,
    modal,
    drawer,
    pagination,
    colorPicker,
    table,
    spinProps,
    basicCrudTableSpinProps,
    cardSpinProps,
    cascaderSpinProps,
    listSpinProps,
    qrCodeSpinProps,
    selectSpinProps,
    tableSpinProps,
    timelineSpinProps,
    toolbarSpinProps,
    treeSelectSpinProps,
    jsonForm,
    theme: normalizeTheme(props.theme),
  });

  onBeforeUpdate(() => {
    config.slots = { ...slots };
  });

  watch(
    () => props.theme,
    (themeConfig) => {
      config.theme = normalizeTheme(themeConfig);
    },
    {
      immediate: true,
      deep: true,
    },
  );

  // 子树内永远提供本组件的 config（与 global=true 时 app 级 provide 的值是同一对象，语义不变）。
  // global=true 时额外注册到 app 级 provide，让子树外的组件也能注入。
  provide(configProviderInjectionKey, config);

  const instance = getCurrentInstance();
  watch(
    () => props.global,
    (global) => {
      if (global && instance) {
        instance.appContext.app.provide(configProviderInjectionKey, config);
      }
    },
    { immediate: true },
  );
  // 注意：Vue 的 provide 一旦注册无法撤销。global 在运行时从 true 切回 false 时，
  // app 级注入无法收回（子树外组件继续拿到 config）；子树内的生效范围由组件级
  // provide 决定，不受影响。app.provide 仅对之后创建的组件生效，已挂载的子树外
  // 组件不会重新注入——这是 Vue 提供体系的固有限制。
</script>
