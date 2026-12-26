## [5.1.1](https://github.com/liunnn1994/sd-design/compare/web-react-v5.1.0...web-react-v5.1.1) (2026-12-26)

### Bug Fixes

* **icon:** 修复日历图标掉帧跨过动画终点时重复播放的问题 ([f261c30](https://github.com/liunnn1994/sd-design/commit/f261c30163af527a12b88c1fb0e0750d381971c7))

# [5.1.0](https://github.com/liunnn1994/sd-design/compare/web-react-v5.0.1...web-react-v5.1.0) (2026-12-24)

### Bug Fixes

* 🐛 修复响应式折叠重新测量标签位置时，TransitionGroup 错误触发了位移动画的问题 ([249453a](https://github.com/liunnn1994/sd-design/commit/249453ab4b672d066b871fd0968d79699eee63ea))

### Features

* 🆕 更新依赖 ([6a3a8bc](https://github.com/liunnn1994/sd-design/commit/6a3a8bc5986ebf59f27f251d0eb6a8e271c8a61d))

## [5.0.1](https://github.com/liunnn1994/sd-design/compare/web-react-v5.0.0...web-react-v5.0.1) (2026-12-22)

### Bug Fixes

* **icon:** 切换触发方式时保留图标状态并校验文档动画完整轨迹 ([262f0e8](https://github.com/liunnn1994/sd-design/commit/262f0e83978649bdb163c73dc47a734b611eaf22))
* **icon:** 区分换图和属性更新并保留真实图标的引用清理 ([8d35c44](https://github.com/liunnn1994/sd-design/commit/8d35c44afa2e18a31628e599fe98a14c590e282f))
* **icon:** 整控件悬停时默认线性图标只播放一轮并触发后加载的图标 ([70cebf1](https://github.com/liunnn1994/sd-design/commit/70cebf158a3c952e8af1f91558c0506933178944))
* **icon:** 稳定 React 回调引用并修复聚焦重播与动态换图漏播 ([279c67d](https://github.com/liunnn1994/sd-design/commit/279c67d9d56a01cb6bb5a9bf6b156d712fcb76f2))
* **react:** 从按钮与链接图标容器绑定动效并保留自定义引用语义 ([ecc4b16](https://github.com/liunnn1994/sd-design/commit/ecc4b16fa9e47dc293b89366877871d151ed8f4f))

# [5.0.0](https://github.com/liunnn1994/sd-design/compare/web-react-v4.1.0...web-react-v5.0.0) (2026-12-22)

### Bug Fixes

* **icon:** 由图标显式选择父级触发动画 ([dea1d2b](https://github.com/liunnn1994/sd-design/commit/dea1d2b2752c29f61055bba54314e2a57f67a57d))
* **icon:** 禁用链接和树节点时同步禁用父级图标触发 ([78292fa](https://github.com/liunnn1994/sd-design/commit/78292facd5dab6516f0b5db0ae7cce85cd90bf15))
* 悬停整个按钮和链接等控件时播放插槽图标动画 ([b9f165f](https://github.com/liunnn1994/sd-design/commit/b9f165f91ca70b1cd6fe95d91a1c1b95789269e2))

### BREAKING CHANGES

* **icon:** Vue 和 React 的 Button、Link 等组件会自动将图标插槽中未受控图标的默认触发方式和 `trigger="hover"` 设为 `parent`，悬停文字、图标或留白均可播放动画。显式指定的其他触发方式和通过 `hover` 属性控制的状态保持不变。Core 移除 bindIconHover 和 generatedIcons。

# [4.1.0](https://github.com/liunnn1994/sd-design/compare/web-react-v4.0.0...web-react-v4.1.0) (2026-12-22)

### Bug Fixes

* **icon:** 仅扩展悬停热区并保留图标原有点击和触发方式 ([a005a47](https://github.com/liunnn1994/sd-design/commit/a005a47d51b1f0cd36114cabdb1aed206b156535))
* **icon:** 合并双端组件图标悬停修复并保留主线组件增强 ([fc759d5](https://github.com/liunnn1994/sd-design/commit/fc759d5c55c796958278a766fd0c2b6d96fdca3b))
* **icon:** 复用图标原生父级触发并保持菜单悬停和受控状态 ([acdc478](https://github.com/liunnn1994/sd-design/commit/acdc478f7d5f537a35c17a858d8e913450379aad))
* **icon:** 悬停整个交互组件时播放图标区域的悬停动画 ([99c8d52](https://github.com/liunnn1994/sd-design/commit/99c8d5279820243714012a50f2a5289f59eb3a70))
* **icon:** 统一宿主悬停状态并回收图标监听，支持异步图标 ([248fb08](https://github.com/liunnn1994/sd-design/commit/248fb087cc85be29571a7beda226ef89842eb1a8))

### Features

* **image:** 完善响应式图片的备用图切换和预览恢复 ([c7d4a34](https://github.com/liunnn1994/sd-design/commit/c7d4a341225434ac25ad01448d38b63776028813))
* **input-tag:** 支持分隔符批量创建并同步受控草稿的提交状态 ([f80af0a](https://github.com/liunnn1994/sd-design/commit/f80af0a205db038562485ba06c245d2a8437cf07))
* **scrollbar:** 支持边缘触发距离并修复连续触底漏报 ([d3f218c](https://github.com/liunnn1994/sd-design/commit/d3f218c0049225f5a3ffe371aeaa43a0946b1828))
* **slider:** 支持限制区间滑块交叉并同步无障碍取值范围 ([bc08a54](https://github.com/liunnn1994/sd-design/commit/bc08a5456562e86b20df4675bba217b859a5356d))
* **verification-code:** 支持验证码自动填充并统一粘贴与多字符输入 ([e7f204c](https://github.com/liunnn1994/sd-design/commit/e7f204c23fdf32de0d02574aec037eb2c71285c1))
* 补齐 Vue 与 React 组件的表单、导航和数据展示能力 ([9028f66](https://github.com/liunnn1994/sd-design/commit/9028f66b0bc3063f3b39ef15f88dd5f3ae3ed893))

# [4.0.0](https://github.com/liunnn1994/sd-design/compare/web-react-v3.2.0...web-react-v4.0.0) (2026-12-18)

### Bug Fixes

* 🐛 修复文档首页线框入场延迟和自动滚动问题 ([2df8b7a](https://github.com/liunnn1994/sd-design/commit/2df8b7adf1faf174f5915ca7d66fa58f2d12b544))

### Features

* 🆕 优化架构 ([215bf32](https://github.com/liunnn1994/sd-design/commit/215bf327e5d9f5b40deafc326a612e85ba854c7f))
* 🆕 优化组件交互动效和文档站预览体验 ([c0ed1bd](https://github.com/liunnn1994/sd-design/commit/c0ed1bddd146a402d511abf3d24fb8174fd53cba))
* 🆕 更新 icon 组件 ([33bed7c](https://github.com/liunnn1994/sd-design/commit/33bed7cc6370fd58e36db02c344e14a18ec1552c))
* 🆕 更新 uploader 组件 ([118f54c](https://github.com/liunnn1994/sd-design/commit/118f54c40522ace0956a24235fe95495ddca6c63))
* 优化上传组件 ([bffa4ea](https://github.com/liunnn1994/sd-design/commit/bffa4eafd443c4aac436a0061e90b12bd5bff6c0))

### BREAKING CHANGES

* 不再自己维护 icon，直接使用 kubai
* 使用 filepond 作为基座

# [3.2.0](https://github.com/liunnn1994/sd-design/compare/web-react-v3.1.1...web-react-v3.2.0) (2026-12-15)

### Features

* 🆕 更新全部依赖 ([1a6bb16](https://github.com/liunnn1994/sd-design/commit/1a6bb16efbf6b4125a77568ef39a77f1775d3233))

## [3.1.1](https://github.com/liunnn1994/sd-design/compare/web-react-v3.1.0...web-react-v3.1.1) (2026-12-13)


### Bug Fixes

* **docs:** 修复首次高亮期间主题切换丢失并稳定窄屏工具栏测试 ([7522c3f](https://github.com/liunnn1994/sd-design/commit/7522c3f7d042c0927bec0ee7104d37532b7f7ffa))


### Performance Improvements

* 优化 Vue 和 React 组件的大数据处理与交互性能 ([a2e1df0](https://github.com/liunnn1994/sd-design/commit/a2e1df0e4d76a368383693ce21fe8a5924821f92))

# [3.1.0](https://github.com/liunnn1994/sd-design/compare/web-react-v3.0.0...web-react-v3.1.0) (2026-12-12)


### Features

* **sweep:** 新增 Vue 和 React 扫光过渡组件并接入文档站主题切换 ([a60a3e8](https://github.com/liunnn1994/sd-design/commit/a60a3e88e54d348b4169d3054b4bed5c0bfbfbcd))

# [3.0.0](https://github.com/liunnn1994/sd-design/compare/web-react-v2.2.4...web-react-v3.0.0) (2026-12-10)


* feat(table)!: 以新版表格替换旧版 Table ([bc9afcd](https://github.com/liunnn1994/sd-design/commit/bc9afcd6e52632a6dbbe1f85089bbbe72c6519e8))


### Features

* 🆕 新增 tablev2 ([71597a7](https://github.com/liunnn1994/sd-design/commit/71597a768cbee3de99c6054be83fdeff169a7aa3))
* 迁移所有 table 组件的功能到 tablev2 ([663751f](https://github.com/liunnn1994/sd-design/commit/663751f10dd233308198e48e331af3303985effa))


### BREAKING CHANGES

* Vue 与 React 的 Table 改用 TanStack 列定义与 options 状态。移除 TableV2 名称、旧版列组件和对应深入口，BasicCrudTable 同步采用新版列定义。

## [2.2.4](https://github.com/liunnn1994/sd-design/compare/web-react-v2.2.3...web-react-v2.2.4) (2026-12-05)


### Bug Fixes

* **dropdown:** show keyboard focus outline ([f593935](https://github.com/liunnn1994/sd-design/commit/f593935f6ca892780fd2d3e29d4595d29cc0c7c6))

## [2.2.3](https://github.com/liunnn1994/sd-design/compare/web-react-v2.2.2...web-react-v2.2.3) (2026-12-03)


### Bug Fixes

* **table:** enable keyboard scrolling in table viewports ([4f73d00](https://github.com/liunnn1994/sd-design/commit/4f73d00ad170ed42f1c2ad9234d58576baa7ec65))

## [2.2.2](https://github.com/liunnn1994/sd-design/compare/web-react-v2.2.1...web-react-v2.2.2) (2026-12-03)


### Bug Fixes

* **basic-crud-table:** restore pagination after a failed fetch ([158f5a7](https://github.com/liunnn1994/sd-design/commit/158f5a7115e36f02b53e8ad66b197abb18c43d01))

## [2.2.1](https://github.com/liunnn1994/sd-design/compare/web-react-v2.2.0...web-react-v2.2.1) (2026-12-03)


### Bug Fixes

* **table:** keep headers on one line and scroll on overflow ([a967207](https://github.com/liunnn1994/sd-design/commit/a96720756f553e9b62a9242c61e8d7c8309b35ce))

# [2.2.0](https://github.com/liunnn1994/sd-design/compare/web-react-v2.1.0...web-react-v2.2.0) (2026-12-03)


### Features

* 优化日历组件 ([2a8d277](https://github.com/liunnn1994/sd-design/commit/2a8d2777f09a83aa149a4ea21a5f81d7764056ed))

# [2.1.0](https://github.com/liunnn1994/sd-design/compare/web-react-v2.0.5...web-react-v2.1.0) (2026-12-02)


### Bug Fixes

* **ci:** keep React docs routes out of browser fixtures ([9cfe255](https://github.com/liunnn1994/sd-design/commit/9cfe25554595afd1daaced11e3fd821cb39b79e6))
* correct relative time, CRUD sorting and Sass imports ([12903b1](https://github.com/liunnn1994/sd-design/commit/12903b1c3fe9370aaefb6885b0135d9f7ed97e2e))
* **table:** 保留可滚动表格最后一行的横线 ([e9db90d](https://github.com/liunnn1994/sd-design/commit/e9db90dc183f83ed6a8fa93cec08ae7e8701ab1d))


### Features

* 🆕 优化 relative-time 的交互和尺寸显示 ([d597865](https://github.com/liunnn1994/sd-design/commit/d59786549ea778290eff5d565d349b609f8aec60))
* 🆕 新增 relative-time 组件 ([5159fe0](https://github.com/liunnn1994/sd-design/commit/5159fe00596715c2b9887eee18476e11c27b7519))

## [2.0.5](https://github.com/liunnn1994/sd-design/compare/web-react-v2.0.4...web-react-v2.0.5) (2026-12-02)


### Bug Fixes

* **table:** 让空状态图片在可见表格区域居中 ([e377df1](https://github.com/liunnn1994/sd-design/commit/e377df154d618a9b1e1e0e92ba6edf5c5feab3b5))

## [2.0.4](https://github.com/liunnn1994/sd-design/compare/web-react-v2.0.3...web-react-v2.0.4) (2026-12-02)


### Bug Fixes

* **modal:** 限制弹窗宽度并保留窄屏确认操作 ([80d593b](https://github.com/liunnn1994/sd-design/commit/80d593bfeda55d83cfe65ed1d5e57202820c2c28))
* **toolbar:** 为窄容器的筛选项保留可用宽度 ([6aafa8b](https://github.com/liunnn1994/sd-design/commit/6aafa8b0e27005f6f4099c37251350a551fef08e))
* **toolbar:** 让窄容器内的操作按钮换行 ([7fa7db1](https://github.com/liunnn1994/sd-design/commit/7fa7db19d4b7c5259a32f2dfc73a4b4e96419397))

## [2.0.3](https://github.com/liunnn1994/sd-design/compare/web-react-v2.0.2...web-react-v2.0.3) (2026-12-01)


### Bug Fixes

* preserve local CRUD sorting and mutation pagination ([91978cb](https://github.com/liunnn1994/sd-design/commit/91978cb757f13545b6f70b04128a5fd9b40c72db))

## [2.0.2](https://github.com/liunnn1994/sd-design/compare/web-react-v2.0.1...web-react-v2.0.2) (2026-12-01)


### Bug Fixes

* preserve CRUD pagination during remote sorting ([da7064e](https://github.com/liunnn1994/sd-design/commit/da7064e038f7684bf37553237ba112857df5ba30))

## [2.0.1](https://github.com/liunnn1994/sd-design/compare/web-react-v2.0.0...web-react-v2.0.1) (2026-12-01)


### Bug Fixes

* allow specifying page size when resetting a CRUD table ([0e9bebb](https://github.com/liunnn1994/sd-design/commit/0e9bebbdc8fc0a38306124d2992eaf8d2c16a1dc))

# [2.0.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.7.2...web-react-v2.0.0) (2026-11-26)


### Bug Fixes

* **core:** end pointer drags when the primary mouse button is released ([9413b32](https://github.com/liunnn1994/sd-design/commit/9413b32815a4414e98a765ada0b02b5efceaa763))


### Features

* 🆕 优化在 group 中的样式 ([d3b5024](https://github.com/liunnn1994/sd-design/commit/d3b5024eb53dad65eff16adbc8bda49fe0734d5b))
* 🆕 优化按钮在没有文本的时候 icon 位置偏移的问题 ([22a4792](https://github.com/liunnn1994/sd-design/commit/22a479214f4b372d66b741de3c06bff01f840636))


### BREAKING CHANGES

* **core:** Core drag foundations now use Pointer Events. For table column resizing, replace handleThMouseDown with handleThPointerDown and handleThMouseUp with stopResize. Upgrade the Vue and React adapters alongside Core.

## [1.7.2](https://github.com/liunnn1994/sd-design/compare/web-react-v1.7.1...web-react-v1.7.2) (2026-11-25)

## [1.7.1](https://github.com/liunnn1994/sd-design/compare/web-react-v1.7.0...web-react-v1.7.1) (2026-11-25)

# [1.6.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.5.0...web-react-v1.6.0) (2026-11-24)


### Features

* 🆕 现代 web 标准化 ([9345a15](https://github.com/liunnn1994/sd-design/commit/9345a15ae0770a3138593912d067b0bbf46bcbc8))

# [1.5.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.4.1...web-react-v1.5.0) (2026-11-23)


### Features

* 🆕 桌面端使用 windows7 作为基线，移动端使用标准“基准” ([e5d9d1e](https://github.com/liunnn1994/sd-design/commit/e5d9d1e7813bfc85dca696910784a1b1e491cc51))

## [1.4.1](https://github.com/liunnn1994/sd-design/compare/web-react-v1.4.0...web-react-v1.4.1) (2026-11-20)


### Bug Fixes

* 🐛 修复 ci 报错 ([af0c75b](https://github.com/liunnn1994/sd-design/commit/af0c75bcfd26eac7bc6d4dcb22e573a5fdb1edc6))

# [1.4.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.3.0...web-react-v1.4.0) (2026-11-20)


### Features

* 🆕 优化测试用例 ([b13aeb2](https://github.com/liunnn1994/sd-design/commit/b13aeb2d522ff5c4209b5e10394b531c88602d74))
* 🆕 更新依赖 ([692dea6](https://github.com/liunnn1994/sd-design/commit/692dea652a6f1e1b26ef7f25b3a97e0211d758dd))
* 🆕 更新依赖/测试用例 ([6ad2ad1](https://github.com/liunnn1994/sd-design/commit/6ad2ad119bd994ef2ae0905bb0e134e048bb67ac))

# [1.3.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.2.0...web-react-v1.3.0) (2026-11-19)


### Features

* 🆕 优化流水线以及测试用例的运行 ([e67d53c](https://github.com/liunnn1994/sd-design/commit/e67d53c889be56c466e0a19e1ca75dab4f246f8b))

# [1.2.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.1.0...web-react-v1.2.0) (2026-11-19)


### Features

* 🆕 优化 panel-group ([5e5cdb9](https://github.com/liunnn1994/sd-design/commit/5e5cdb971b40ec35a414ab5417ca590b370c2438))

# [1.1.0](https://github.com/liunnn1994/sd-design/compare/web-react-v1.0.1...web-react-v1.1.0) (2026-11-18)


### Bug Fixes

* 🐛 修复 PerformantEllipsis 的 tooltip 残留 ([0556151](https://github.com/liunnn1994/sd-design/commit/0556151f2594a37f1019706b851ebaf76caba15b))


### Features

* 🆕 优化拖拽排序 ([525ecdf](https://github.com/liunnn1994/sd-design/commit/525ecdf22e0d082015976cce30163c6abbc94c8c))

## [1.0.1](https://github.com/liunnn1994/sd-design/compare/web-react-v1.0.0...web-react-v1.0.1) (2026-11-17)


### Bug Fixes

* restore React trusted publishing and verify release authentication ([8490a75](https://github.com/liunnn1994/sd-design/commit/8490a75f234b8a72b71f7b1b916a5e1189b3ce32))

# 1.0.0 (2026-11-17)


### Bug Fixes

* 🐛 修复 core 发布失败的问题 ([4ee2984](https://github.com/liunnn1994/sd-design/commit/4ee29848558575e03ae56ee438367526c6206df6))
* 🐛 修复 driver.css 被错误的副本问题 ([19aadd3](https://github.com/liunnn1994/sd-design/commit/19aadd35235b5e371f13898be55e7a9bddba0334))
* 🐛 修复 icon 没有居中的问题 ([e089bea](https://github.com/liunnn1994/sd-design/commit/e089beab4e92f45b2796b942710feb12dc7df819))
* 🐛 修复全局主题卸载后残留明暗模式 ([a277524](https://github.com/liunnn1994/sd-design/commit/a277524173decbeed8b9149201eba451c6244e72))
* 🐛 修复共享动画层的问题 ([ede6dac](https://github.com/liunnn1994/sd-design/commit/ede6dac2c8af575ad5aab6d275c4ce98419d44c1))
* 🐛 修复固钉共享滚动目标的监听解绑 ([bce05df](https://github.com/liunnn1994/sd-design/commit/bce05dfa6f0ead1a63525f3e88685d352b6e54ea))
* 🐛 修复宽度自适应的问题 ([b63c712](https://github.com/liunnn1994/sd-design/commit/b63c712144d587e932996115b9baf1e78a742b1d))
* 🐛 修复日历触摸取消后的手势残留 ([749e1e9](https://github.com/liunnn1994/sd-design/commit/749e1e9abbc8cf889df91f799995791f32201f1f))
* 🐛 修复日历非法配置及卸载后的事件创建 ([71d0883](https://github.com/liunnn1994/sd-design/commit/71d08833d696021c3bd81ef8656548bd21cb99b9))
* 🐛 修复颜色转换 bug ([3f67156](https://github.com/liunnn1994/sd-design/commit/3f67156499031cdae72d6180bdb20dff334680c9))
* 🐛 修正树选择器移除数字节点的参数类型 ([c38453f](https://github.com/liunnn1994/sd-design/commit/c38453f308654670a9b1d002456c88bba58dfbf6))
* 🐛 恢复模型选择器的运行时主题令牌 ([61fa323](https://github.com/liunnn1994/sd-design/commit/61fa32325ec8cc64bc3019c5716fc40a68abbd3d))
* 🐛 阻止表格旧懒加载请求回填替换后的行 ([058c693](https://github.com/liunnn1994/sd-design/commit/058c6938b844fe9bfc53f27d69a3b564a600ad38))
* 🐛 阻止键值列表禁用后提交拖动排序 ([e11186f](https://github.com/liunnn1994/sd-design/commit/e11186f15a132655b1bf1c456633cd45230377b0))
* 🐛 阻止面板销毁后的延迟动画与尺寸回弹 ([bbc4672](https://github.com/liunnn1994/sd-design/commit/bbc4672d225eb040badf5da224cc6771ef8e5ca4))
* **button:** 修复省略容器激活后图标偏离中心 ([2be7d06](https://github.com/liunnn1994/sd-design/commit/2be7d064ebdc9a8e8756385d1f19c15d80b73100))
* **sender:** 修复词槽换行间距、文字基线和底栏对齐 ([e27ca52](https://github.com/liunnn1994/sd-design/commit/e27ca522e65a87a5828a5dac0072eb1b18288213))
* **skeleton-reveal:** 修复水合前内容闪现并预渲染初始线框 ([d70e26e](https://github.com/liunnn1994/sd-design/commit/d70e26e17e100f5390598670147804757181dd53))
* **upload:** 修复减少动态效果设置对列表动画不生效 ([1037f85](https://github.com/liunnn1994/sd-design/commit/1037f85cc3dc586e35cfc6ebd50aff67a9284ff5))
* 修复复选框及多选组件图标尺寸 ([0171514](https://github.com/liunnn1994/sd-design/commit/017151421fb73c745733498fc3da9abd9ff65eae))


### Features

* **liquid-glass-logo:** 新增支持自动宽度与主题跟随的液态玻璃标志 ([87ddf62](https://github.com/liunnn1994/sd-design/commit/87ddf62c96e5021ebae25f7fe579f5444efccc3f))
* 🆕 为悬停浮层和级联选择添加安全热区保护 ([3f1c68f](https://github.com/liunnn1994/sd-design/commit/3f1c68f4ab563512eac368887b68b00faea320c0))
* 🆕 优化圆角曲率 ([79d0a43](https://github.com/liunnn1994/sd-design/commit/79d0a43ab1a4a04a4604f2ba83f4d5f0e8aa9396))
* 🆕 优化组件样式 ([539063c](https://github.com/liunnn1994/sd-design/commit/539063c2be02b2580c700e91be17cd549784b79c))
* 🆕 实现跨框架技术方案 ([502343a](https://github.com/liunnn1994/sd-design/commit/502343a1baac295bf84e1ea20e5636fa56504d7c))
* 🆕 新增 react 版本 ([533ef74](https://github.com/liunnn1994/sd-design/commit/533ef7439e2a7b36aacbef271394e875e2cfc76b))
* 🆕 新增 SkeletonReveal 组件 ([f821192](https://github.com/liunnn1994/sd-design/commit/f82119287bf2da68136e79ed42f04c9693dacf05))
* 🆕 更新首页 ([781185b](https://github.com/liunnn1994/sd-design/commit/781185bf37aa955685c0d8a49678a3ab041f59af))
* **sender:** 支持删除自定义词槽并同步清理运行时配置 ([c03638a](https://github.com/liunnn1994/sd-design/commit/c03638ad1a0ffaddc806b451f51c9a4ece31a504))
* **theme:** 支持主题继承的响应式回退模式 ([0a3981e](https://github.com/liunnn1994/sd-design/commit/0a3981eb60372c2bd5cf1d5f0e4f01e4b71939aa))
