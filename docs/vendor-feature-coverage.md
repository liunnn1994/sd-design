# 已有组件的功能对照

以共享文档的 103 个组件目录为起点，其中 84 个找到同名或用途相近的参考实现。表中列的是源码入口，不能据此判断功能已齐全。破折号表示本轮未定位到直接入口。子组件并入所属组件。Table V2 已并入 Table，动态标签创建由 InputTag 提供，JsonForm 复用 Form。

## 行为选择

- Badge 支持 showZero 和 invisible。对照 Element Plus 的 hidden / showZero、Naive UI 的 show / showZero、Ant Design 的 showZero 和 Material UI 的 invisible / showZero。Element Plus 默认显示零，按 Material UI 默认隐藏。显式传入 0 才能开启零值显示。隐藏时保留子元素。shadcn/ui 的 Badge 主要提供样式变体。
- Rate 支持 Material UI Rating 的 highlightSelectedOnly 和 getLabelText。保留已有的整星、半星、悬停预览与清除行为。读屏标签默认使用分值。Element Plus、Ant Design 和 Naive UI 也支持半星。shadcn/ui 的 Radix 目录没有独立评分入口。
- 冲突按 npm 下载量作为使用量近似值。2026-12-13 至 2026-12-19，@mui/material 15,905,322，antd 5,894,297，element-plus 958,992，naive-ui 251,817。shadcn 为代码分发 CLI，下载量不能直接与运行时库比较。数据来自 [npm 下载接口](https://api.npmjs.org/downloads/point/2026-12-13:2026-12-19/@mui/material)。

## 核对范围

103 个目录中，70 项通过组件或共享逻辑扩展，JsonForm 和 TagGroup 各复用一项扩展，13 项沿用已有能力，18 项没有找到直接对照。Table V2 只计入目录清单，使用统一的 Table 实现。

每项新增行为可以从以下位置复核。

- 共享逻辑和单元测试位于 `packages/web-core/src` 和 `packages/web-core/tests`。
- Vue 的交互用例位于 `packages/web-vue/components/<目录>/__test__`，React 的交互用例位于 `packages/web-react/tests/browser`。跨组件行为按入口验证，例如在 InputTag 中测试标签创建，在 Form 与 JsonForm 中分别测试静默校验。
- 两端文档以 `packages/sd-vue-docs/src/content/shared/components/<目录>/index.mdx` 为源。React 使用回调和渲染属性，Vue 使用事件和插槽。

## 新增能力

| 组件 | 功能 | 参考实现 |
| --- | --- | --- |
| Badge | 零值显示、显式隐藏、四角定位和圆形锚点偏移 | Material UI Badge 的 anchorOrigin、overlap |
| Rate | 仅高亮选中项、自定义无障碍标签、每星 1 至 100 等分、浏览器原生提示、显示分数和说明 | Material UI precision、Ant Design tooltips、Element Plus showScore 和 showText |
| Checkbox | 组内已选数量达到下限时禁止继续取消 | Element Plus checkbox-group 的 min |
| InputNumber | 手动输入后按步长对齐 | Element Plus stepStrictly |
| Slider | 大步键盘调整、双滑块禁止交换 | Material UI shiftStep 和 disableSwap |
| Pagination | 独立显示首页、末页按钮 | Material UI usePagination |
| Avatar | 替代文本、响应式候选图、宽度与加载策略 | Material UI、Element Plus、Naive UI |
| Image | 备用图、失败展示和预览源同步 | Ant Design fallback、Naive UI fallbackSrc |
| Radio、Checkbox | 原生表单提交使用组或单项的 name | Material UI RadioGroup、Element Plus Checkbox |
| Alert | 关闭前同步或异步取消 | Naive UI Alert |
| BackTop | 外部控制显隐 | Naive UI BackTop |
| Affix | 触发距离和固定偏移分开设置，支持层级 | Naive UI Affix、Element Plus Affix |
| Anchor | 替换当前哈希历史记录 | Ant Design Anchor |
| Link | 下划线显示策略 | Material UI Link |
| AutoComplete | 加载状态、列表头、空内容，加载期间禁选旧数据 | Material UI Autocomplete、Naive UI AutoComplete |
| Button | 图标放在文字末尾 | Ant Design Button |
| Tag | 圆角标签 | Element Plus Tag |
| Empty | 图片大小、底部操作区 | Element Plus Empty、Naive UI Empty |
| Divider | 文字距边缘的距离、常规字重 | Ant Design Divider |
| Space | 主轴对齐 | Naive UI Space |
| Spin | 全屏加载遮罩 | Ant Design Spin |
| Skeleton | 延迟和重复占位 | Element Plus Skeleton |
| Steps | 自定义起始编号，点击和激活状态使用相同编号 | Ant Design Steps |
| Tooltip、Popover、Popconfirm | 显式控制箭头显示 | Ant Design Tooltip、Popover、Popconfirm |
| Popconfirm | 隐藏取消按钮 | Ant Design Popconfirm |
| Transfer | 按选项和面板方向自定义搜索，双侧独立分页，搜索回到首页 | Ant Design Transfer、Element Plus Transfer |
| VerificationCode | 首次聚焦、键盘类型和自动填充提示 | Ant Design Input.OTP |
| Carousel | 关闭循环，首末页限制切换，末页停止自动播放 | Element Plus Carousel、Ant Design Carousel |
| Progress | 未知进度的线条与圆弧、独立缓冲比例和渐变 | Material UI LinearProgress / CircularProgress 的 indeterminate 和 valueBuffer |
| Input、Textarea | 无需设置最大长度也能显示当前字数，沿用自定义字数算法 | Naive UI Input、Ant Design Input 的 showCount |
| Message、Notification | 悬停暂停，移出后继续剩余倒计时。Message 保留默认重置策略，Notification 默认暂停 | Ant Design Message、Notification |
| Upload | 目录选择自动启用多选，提供移动端 capture 提示 | Ant Design Upload |
| InputTag | 按分隔符批量建标签、去重和限制新建总数 | Element Plus InputTag |
| TreeSelect | 多选数量限制，关联勾选遵循回显策略 | Ant Design TreeSelect maxCount |
| Select、TreeSelect、Cascader | 允许单选后保留下拉面板 | Material UI Autocomplete disableCloseOnSelect |
| Mention | 加载、空结果和加载时禁选旧候选项 | Ant Design Mentions、Naive UI Mention |
| Switch | 选中且启用时通过原生表单提交，支持关联外部表单 | Material UI Switch、Element Plus Switch |
| Breadcrumb | 控制省略号前后分别保留多少项 | Material UI Breadcrumbs itemsBeforeCollapse |
| Collapse | 限制为点击图标切换，保留键盘操作 | Ant Design Collapse collapsible |
| Watermark | 全屏固定水印 | Naive UI Watermark fullscreen |
| PageHeader | 标题前头像与正文后页脚 | Naive UI PageHeader |
| Result | 标题、图标和状态插图的四档尺寸 | Naive UI Result size |
| Modal、Drawer | 加载时用骨架屏替换正文，Modal 同时隐藏底部操作 | Ant Design Modal、Drawer |
| Card | 显示关闭按钮并发出关闭请求，卡片保留给调用方控制 | Naive UI Card |
| TimePicker | 单独隐藏此刻快捷按钮 | Ant Design TimePicker showNow |
| DatePicker | 日期与范围选择器显示周序号，继续按天选取 | Ant Design DatePicker showWeek |
| Tree | 展开单个节点时收起同级分支，保留下级展开记录 | Element Plus Tree accordion |
| Tabs | 切换前同步或异步校验，拒绝切换或取消过期选择 | Element Plus beforeLeave |
| Statistic | 自定义数字格式化，保留前后缀 | Ant Design formatter |
| Form | validateOnly 全量或指定字段校验，不改提示且不滚动 | Ant Design validateOnly |
| Trigger、Dropdown | virtualReference 按自定义区域定位，保留真实触发元素的交互 | Material UI Popover virtual-element |
| JsonForm | 透传表单静默校验及字段选择 | Ant Design Form validateOnly |
| Table、BasicCrudTable、TableV2 | downloadCsv 按当前页可见数据列顺序导出，包含虚拟滚动区域，旧 Table V2 沿用统一 Table | Naive UI DataTable downloadCsv |
| Descriptions | 标题区域独立附加操作，支持无标题时使用 | Element Plus / Ant Design extra |
| Timeline | 节点可独立放大，保留自定义图标 | Element Plus TimelineItem size |
| ConfigProvider | 统一禁用接入表单状态的控件，允许嵌套解除禁用 | Ant Design componentDisabled |
| BorderBeam | 调整光束边框宽度，保留原来的动画和主题 | Ant Design lineWidth |
| Copy | 点击时再读取同步或异步的待复制内容 | Ant Design Typography copyable.text |
| ColorPicker | 面板预览块调用原生颜色选择器，保留透明度和当前渐变色点 | Naive UI native 示例 |
| Typography | 段落省略支持受控展开与默认展开 | Ant Design ellipsis.expanded / defaultExpanded |
| QrCode | 独立设置中心图标背景色 | Naive UI iconBackgroundColor |
| Scrollbar | 滚动进入指定边缘距离时通知方向，离开再进入可重新触发 | Element Plus end-reached / distance |
| TagGroup、InputTag | InputTag 用 createTag 转换动态输入，按返回值去重，TagGroup 接收结果并响应式折叠 | Naive UI DynamicTags onCreate / max |
| RelativeTime | 支持数字时间戳、Unix 秒和固定比较时间，固定时停止自动更新 | Naive UI Time unix / to |

## 功能检查表

“已扩展”对应上表可验证的行为，检查重点列还包含原有能力和需要继续核实的场景。没有直接对照的专用组件保留现有行为。范围包括公开导出，排除纯样式目录、测试遗留目录和内部工具。

下表列出每个组件的检查重点。示例数量仅用于定位参考材料，不能当成功能覆盖率。SD 统计 Vue 示例文件，Element Plus、Ant Design、Naive UI 分别统计 examples、demo、demos/enUS 下的示例文件，shadcn/ui 统计 Radix 的同名 example 文件，Material UI 统计对应 demos 子目录。未匹配示例用破折号标记。多处复用同一参考实现时重复计入各行。

| 组件 | 检查重点 | 进度 | SD | Element Plus | Ant Design | Naive UI | shadcn/ui | Material UI |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| affix | 吸附容器与偏移、吸附状态事件 | 已扩展 | 5 | 3 | 4 | 2 | — | — |
| alert | 关闭按钮、关闭后回调、横幅循环 | 已扩展 | 8 | 7 | 16 | 6 | 1 | 9 |
| anchor | 水平导航、历史记录替换、滚动定位 | 已扩展 | 5 | 6 | 13 | 4 | — | — |
| auto-complete | 远程检索、分组、加载和无结果内容 | 已扩展 | 6 | 5 | 18 | 9 | 1 | 29 |
| avatar | 图片替代文本、响应式资源、懒加载、失败回退 | 已扩展 | 6 | 5 | 10 | 10 | 1 | 13 |
| back-top | 滚动目标、可见阈值、回到顶部动画 | 已扩展 | 2 | 3 | 1 | 4 | — | — |
| badge | 零值、隐藏、圆形轮廓和四角定位 | 已扩展 | 7 | 5 | 19 | 10 | 1 | 11 |
| basic-crud-table | 自定义列、服务端分页与行选择 | 已扩展 | 7 | 25 | 55 | 40 | 1 | 12 |
| bloom-menu | 菜单触发器、键盘选择和焦点返回 | 未定位直接对照 | 4 | — | — | — | — | — |
| border-beam | 边框光束数量、渐变和悬停触发 | 已扩展 | 7 | — | 10 | — | — | — |
| breadcrumb | 折叠、省略项菜单、逐项分隔符 | 已扩展 | 7 | 2 | 10 | 4 | 1 | 8 |
| button | 加载延迟、图标位置、原生链接和禁用态 | 已扩展 | 11 | 10 | 23 | 18 | 2 | 25 |
| calendar | minDate / maxDate 限制日期，views、weekNumbers、cell、event 和 schedules 覆盖周视图与日程 | 沿用已有能力 | 13 | 5 | 11 | 1 | 1 | — |
| card | 加载占位、封面、操作区和页签 | 已扩展 | 10 | 4 | 16 | 13 | 1 | 9 |
| carousel | 自动播放暂停、垂直切换、自适应高度 | 已扩展 | 6 | 7 | 7 | 18 | 1 | — |
| cascader | 多选折叠、异步加载、搜索与自定义标签 | 已扩展 | 18 | 18 | 24 | 12 | — | — |
| checkbox | 选择数量上下限、半选与全选 | 已扩展 | 9 | 8 | 13 | 10 | 1 | 10 |
| clamp | LineClamp、RichLineClamp 支持展开、行数与富文本截断，受控省略见 Typography | 沿用已有能力 | 4 | — | — | — | — | — |
| collapse | 手风琴、触发区域、内容销毁 | 已扩展 | 9 | 6 | 14 | 11 | 2 | 7 |
| color-picker | 渐变、预设、透明度与颜色格式 | 已扩展 | 9 | 4 | 17 | 10 | — | — |
| comment | 作者、时间、嵌套回复 | 未定位直接对照 | 4 | — | — | — | — | — |
| config-provider | 全局禁用、尺寸、语言和弹层容器 | 已扩展 | 12 | 8 | 10 | 8 | — | — |
| copy | 复制反馈、自定义文本和失败处理 | 已扩展 | 4 | — | — | — | — | — |
| cropper | 裁剪区域、旋转、缩放和键盘 | 未定位直接对照 | 4 | — | — | — | — | — |
| date-picker | 范围联动、快捷项、禁用时段和格式化 | 已扩展 | 21 | 13 | 33 | 27 | — | — |
| descriptions | 响应式列、跨行、跨列与标签布局 | 已扩展 | 6 | 5 | 14 | 6 | — | — |
| divider | 文字位置、线型、垂直方向 | 已扩展 | 3 | 4 | 10 | 3 | 1 | 7 |
| drawer | 拖动调整尺寸、嵌套、焦点返回 | 已扩展 | 8 | 7 | 19 | 7 | 2 | 11 |
| dropdown | 点击关闭策略、多层菜单、虚拟锚点 | 已扩展 | 10 | 9 | 22 | 12 | 1 | — |
| ellipsis | lineClamp、expandTrigger、tooltip 和按需测量对应 Naive UI 的五类示例 | 沿用已有能力 | 5 | — | — | 5 | — | — |
| empty | 图像尺寸、描述和底部操作 | 已扩展 | 2 | 4 | 7 | 4 | 1 | — |
| file-previewer | 预览类型、下载与错误展示 | 未定位直接对照 | 7 | — | — | — | — | — |
| form | 联动校验、滚动到错误、动态字段 | 已扩展 | 14 | 9 | 45 | 15 | 1 | — |
| grid | xs 到 xxl、order、gutter、rowGap / colGap、wrap 和 collapsedRows | 沿用已有能力 | 11 | — | 13 | 7 | — | 16 |
| icon | 图标库的 color / badgeColor、title 与 Icon 包装器的 rotate / spin、component | 沿用已有能力 | 3 | — | 5 | 4 | — | 9 |
| image | 懒加载、备用图、预览组与工具栏 | 已扩展 | 11 | 9 | 18 | 13 | — | — |
| input | 字符计数、格式化、密码、清空 | 已扩展 | 12 | 13 | 31 | 20 | 1 | 23 |
| input-mask | 粘贴、删除、光标与占位符 | 未定位直接对照 | 5 | — | — | — | — | — |
| input-number | 严格步长、滚轮、精度与范围 | 已扩展 | 9 | 10 | 24 | 17 | — | — |
| input-tag | 拖动排序、分隔符、折叠和数量限制 | 已扩展 | 4 | 12 | — | 7 | — | — |
| json-form | 动态表单、校验与联动 | 复用 Form 扩展 | 3 | — | — | — | — | — |
| kv-list | 键值展示、编辑、排序 | 未定位直接对照 | 4 | — | — | — | — | — |
| layout | Sider 受控收起、breakpoint、rail、temporary、expandOnHover 及固定布局示例 | 沿用已有能力 | 8 | 8 | 13 | 11 | — | 2 |
| link | 下划线、禁用、外链 | 已扩展 | 7 | 4 | — | — | — | 3 |
| liquid-glass-logo | 图形形变和降级显示 | 未定位直接对照 | 6 | — | — | — | — | — |
| list | virtualListProps、paginationProps、reachBottom、scrollLoading 和 footer 可实现分页与继续加载 | 沿用已有能力 | 9 | — | 17 | 3 | — | 14 |
| markdown-render | 代码块、公式、图表与链接 | 未定位直接对照 | 8 | — | — | — | — | — |
| mention | 多触发字符、异步检索、分隔符 | 已扩展 | 2 | 8 | 17 | 9 | — | — |
| menu | mode、collapsed、accordion、openKeys、triggerProps、ellipsis 和自定义内容 | 沿用已有能力 | 9 | 5 | 19 | 13 | 2 | 16 |
| message | 更新、关闭、堆叠和计时暂停 | 已扩展 | 6 | 7 | 12 | 11 | 1 | 10 |
| modal | 拖动、异步关闭、焦点和遮罩 | 已扩展 | 11 | 12 | 24 | 18 | 2 | 18 |
| model-selector | 检索、键盘导航和选中状态 | 未定位直接对照 | 4 | — | — | — | — | — |
| notification | 进度、暂停、堆叠与更新 | 已扩展 | 8 | 8 | 15 | 8 | — | — |
| number-flow | Intl locales / format、digits、动画偏好和 animationsfinish | 沿用已有能力 | 4 | — | — | 5 | — | — |
| page-header | 返回、面包屑、自定义操作 | 已扩展 | 4 | 7 | — | 1 | — | — |
| pagination | 首末页、简洁模式、键盘与页容量 | 已扩展 | 9 | 6 | 17 | 11 | 1 | 11 |
| panel-group | 折叠、百分比和像素尺寸、双击恢复、嵌套拖动和键盘调整 | 沿用已有能力 | 10 | 6 | 15 | 6 | 1 | — |
| popconfirm | 异步确认、禁用、触发条件 | 已扩展 | 5 | 4 | 12 | 6 | — | — |
| popover | 箭头、定位、嵌套、受控显示 | 已扩展 | 3 | 6 | 13 | 12 | 2 | 5 |
| progress | 不确定进度、仪表盘、分段与自定义文字 | 已扩展 | 8 | 8 | 18 | 11 | 1 | 18 |
| qr-code | 下载、容错、图标、自定义状态 | 已扩展 | 5 | — | 12 | 7 | — | — |
| radio | 组选项、原生表单名、按钮样式 | 已扩展 | 9 | 6 | 18 | 5 | 1 | 10 |
| rate | 评分精度、标签、提示与仅当前项高亮 | 已扩展 | 8 | 7 | 9 | 8 | — | 7 |
| regex-vis | 正则输入、标志和错误显示 | 未定位直接对照 | 4 | — | — | — | — | — |
| relative-time | 时间戳、固定比较时间、自动更新和语言 | 已扩展 | 4 | — | — | 6 | — | — |
| result | 自定义图标、状态和操作 | 已扩展 | 9 | 2 | 11 | 10 | — | — |
| rich-text-editor | 输入、粘贴、历史与只读 | 未定位直接对照 | 8 | — | — | — | — | — |
| scrollbar | 滚动到指定位置、轨道与键盘 | 已扩展 | 4 | 6 | — | 7 | 1 | — |
| secret | 显隐、复制与掩码 | 未定位直接对照 | 4 | — | — | — | — | — |
| select | 远程过滤、创建、最大选择数、虚拟列表 | 已扩展 | 20 | 19 | 36 | 25 | 2 | 16 |
| selectable-card | 选中态、禁用、键盘 | 未定位直接对照 | 4 | — | — | — | — | — |
| sender | 提交、取消、附件、语音 | 未定位直接对照 | 11 | — | — | — | — | — |
| skeleton | 延迟、最短展示时间和多行模板 | 已扩展 | 3 | 9 | 10 | 3 | 1 | 7 |
| skeleton-reveal | 动画触发和结束事件 | 未定位直接对照 | 4 | — | — | — | — | — |
| slider | 键盘大步、端点互换、标记和范围拖动 | 已扩展 | 8 | 9 | 16 | 13 | 1 | 19 |
| space | 自动换行、分隔、紧凑排列 | 已扩展 | 6 | 10 | 16 | 7 | — | 7 |
| spin | 全屏、延迟、指示器与进度 | 已扩展 | 7 | 3 | 11 | 5 | 1 | — |
| statistic | 格式化、倒计时、动画与精度 | 已扩展 | 4 | 3 | 8 | 5 | — | — |
| steps | 进度点、点击导航、折叠 | 已扩展 | 14 | 7 | 23 | 7 | — | 10 |
| sweep | 动画范围、时长、结束 | 未定位直接对照 | 3 | — | — | — | — | — |
| switch | 自定义取值、异步切换和加载 | 已扩展 | 11 | 10 | 8 | 9 | 1 | 8 |
| table | 固定列、排序、筛选、行选择和展开 | 已扩展 | 22 | 25 | 55 | 46 | 1 | 12 |
| table-v2 | 虚拟滚动、固定列、动态行高与选择 | 已扩展 | 0 | 48 | 55 | 46 | 1 | 12 |
| tabs | 增删、拖动排序、溢出与销毁 | 已扩展 | 11 | 9 | 21 | 16 | 1 | 42 |
| tag | 可关闭、圆角、可选择和拖动 | 已扩展 | 11 | 7 | 14 | 10 | — | 13 |
| tag-group | 动态创建、最大数量与自定义渲染 | 组合 InputTag | 5 | — | — | 7 | — | — |
| textarea | 自动高度、计数、清空和长度限制 | 已扩展 | 4 | 13 | 31 | 20 | 2 | 26 |
| theme-provider | theme / themeMode、父级继承、局部 token 覆盖和弹层主题 | 沿用已有能力 | 1 | 8 | 10 | 8 | — | — |
| thinking-orb | 动效、颜色和尺寸 | 未定位直接对照 | 4 | — | — | — | — | — |
| time-picker | 间隔、禁用时段、范围和确认 | 已扩展 | 14 | 3 | 18 | 12 | — | — |
| timeline | 反向、交替、待处理与自定义时间 | 已扩展 | 10 | 6 | 17 | 5 | — | — |
| toolbar | 筛选项按可用宽度折叠，Enter 查询，actions 插槽定制操作区。MUI Toolbar 为布局容器 | 沿用已有能力 | 4 | — | — | — | — | — |
| tooltip | 触发延迟、箭头、交互和虚拟目标 | 已扩展 | 6 | 10 | 17 | 6 | 2 | 16 |
| tour | 遮罩、stagePadding、stageRadius、键盘导航、progressText 和自定义操作按钮 | 沿用已有能力 | 4 | 6 | 10 | — | — | — |
| transfer | 单向、过滤、分页与虚拟滚动 | 已扩展 | 8 | 6 | 14 | 6 | — | — |
| tree | 懒加载、拖动、过滤、级联和手风琴 | 已扩展 | 18 | 12 | 20 | 17 | — | — |
| tree-select | 异步树、搜索、关联选择与数量上限 | 已扩展 | 17 | 8 | 16 | 12 | — | — |
| trigger | 虚拟锚点、滚动更新和碰撞定位 | 已扩展 | 7 | — | — | — | — | 7 |
| typography | 复制、编辑、省略和展开 | 已扩展 | 6 | 5 | 16 | 4 | — | 2 |
| upload | 目录、粘贴、拖放、手动上传与进度 | 已扩展 | 12 | 10 | 25 | 13 | — | — |
| verification-code | 掩码、格式化、粘贴和字符限制 | 已扩展 | 6 | 8 | — | 8 | 1 | — |
| voice-glow | 语音阈值、状态和动效 | 未定位直接对照 | 4 | — | — | — | — | — |
| watermark | 多行、图片、旋转和全屏 | 已扩展 | 4 | 4 | 6 | 5 | — | — |

## 验证边界

- CSV 下载使用当前页行模型和可见数据列，服务端未返回的其他页不会下载。自定义单元格按访问器数据导出。
- 文件目录、移动端拍摄与原生颜色选择器由浏览器实现。自动化测试检查输入属性、值回写和本地上传请求。移动设备上的系统选择窗口仍需真机验证。
- 示例场景测试验证页面加载和示例挂载，部分示例另有交互断言。不能由此推断每个参考库的全部示例、主题、运行环境和组合行为已经等效。

## 源码索引

按表头顺序，目录相对于 vendor。

- element-plus/packages/components
- ant-design/components
- naive-ui/src
- ui/apps/v4/registry/bases/radix/ui
- material-ui/packages/mui-material/src

| SD Design | Element Plus | Ant Design | Naive UI | shadcn/ui | Material UI |
| --- | --- | --- | --- | --- | --- |
| affix | affix | affix | affix | — | — |
| alert | alert | alert | alert | alert | Alert |
| anchor | anchor | anchor | anchor | — | — |
| auto-complete | autocomplete | auto-complete | auto-complete | combobox | Autocomplete |
| avatar | avatar, avatar-group | avatar | avatar, avatar-group | avatar | Avatar, AvatarGroup |
| back-top | backtop | back-top | back-top | — | — |
| badge | badge | badge | badge | badge | Badge |
| basic-crud-table | table | table | data-table | table | Table |
| bloom-menu | — | — | — | — | — |
| border-beam | — | border-beam | — | — | — |
| breadcrumb | breadcrumb | breadcrumb | breadcrumb | breadcrumb | Breadcrumbs |
| button | button, button-group | button | button, button-group | button-group, button | Button, ButtonGroup |
| calendar | calendar | calendar | calendar | calendar | — |
| card | card | card | card | card | Card |
| carousel | carousel | carousel | carousel | carousel | — |
| cascader | cascader | cascader | cascader | — | — |
| checkbox | checkbox, checkbox-group | checkbox | checkbox | checkbox | Checkbox |
| clamp | — | typography/Base (ellipsis) | — | — | — |
| collapse | collapse | collapse | collapse | accordion, collapsible | Accordion, Collapse |
| color-picker | color-picker | color-picker | color-picker | — | — |
| comment | — | — | — | — | — |
| config-provider | config-provider | config-provider | config-provider | — | — |
| copy | — | typography/Base (copyable) | — | — | — |
| cropper | — | — | — | — | — |
| date-picker | date-picker | date-picker | date-picker | — | — |
| descriptions | descriptions | descriptions | descriptions | — | — |
| divider | divider | divider | divider | separator | Divider |
| drawer | drawer | drawer | drawer | drawer, sheet | Drawer |
| dropdown | dropdown, dropdown-menu | dropdown | dropdown | dropdown-menu | — |
| ellipsis | — | typography/Base | ellipsis | — | — |
| empty | empty | empty | empty | empty | — |
| file-previewer | — | — | — | — | — |
| form | form | form | form | field | FormControl |
| grid | col, row | col, grid, row | grid | — | Grid |
| icon | icon | icon | icon | — | Icon, SvgIcon |
| image | image, image-viewer | image | image | — | — |
| input | input | input | input | input | Input |
| input-mask | — | — | — | — | — |
| input-number | input-number | input-number | input-number | — | — |
| input-tag | input-tag | — | dynamic-tags | — | — |
| json-form | — | — | — | — | — |
| kv-list | — | — | — | — | — |
| layout | container | layout | layout | — | Container |
| link | link | typography/Link.tsx | — | — | Link |
| liquid-glass-logo | — | — | — | — | — |
| list | — | list | list | — | List |
| markdown-render | — | — | — | — | — |
| mention | mention | mentions | mention | — | — |
| menu | menu | menu | menu | menubar, navigation-menu | Menu |
| message | message | message | message | sonner | Snackbar |
| modal | dialog | modal | dialog, modal | alert-dialog, dialog | Dialog, Modal |
| model-selector | — | — | — | — | — |
| notification | notification | notification | notification | — | — |
| number-flow | — | — | number-animation | — | — |
| page-header | page-header | — | page-header | — | — |
| pagination | pagination | pagination | pagination | pagination | Pagination |
| panel-group | splitter | splitter | split | resizable | — |
| popconfirm | popconfirm | popconfirm | popconfirm | — | — |
| popover | popover | popover | popover | hover-card, popover | Popover |
| progress | progress | progress | progress | progress | CircularProgress, LinearProgress |
| qr-code | — | qr-code, qrcode | qr-code | — | — |
| radio | radio, radio-group | radio | radio | radio-group | Radio, RadioGroup |
| rate | rate | rate | rate | — | Rating |
| regex-vis | — | — | — | — | — |
| relative-time | — | — | time | — | — |
| result | result | result | result | — | — |
| rich-text-editor | — | — | — | — | — |
| scrollbar | scrollbar | — | scrollbar | scroll-area | — |
| secret | — | — | — | — | — |
| select | select | select | select | native-select, select | NativeSelect, Select |
| selectable-card | — | — | — | — | — |
| sender | — | — | — | — | — |
| skeleton | skeleton | skeleton | skeleton | skeleton | Skeleton |
| skeleton-reveal | — | — | — | — | — |
| slider | slider | slider | slider | slider | Slider |
| space | space | space | space | — | Stack |
| spin | loading | spin | spin | spinner | — |
| statistic | countdown, statistic | statistic | countdown, statistic | — | — |
| steps | steps | steps | steps | — | Stepper |
| sweep | — | — | — | — | — |
| switch | switch | switch | switch | switch | Switch |
| table | table | table | data-table, table | table | Table |
| table-v2 | table, table-v2 | table | data-table, table | table | Table |
| tabs | tabs | tabs | tabs | tabs | Tab, Tabs |
| tag | tag | tag | tag | — | Chip |
| tag-group | — | — | dynamic-tags | — | — |
| textarea | input | input | input | input, textarea | Input, TextareaAutosize |
| theme-provider | config-provider | config-provider | config-provider | — | styles/ThemeProvider.tsx |
| thinking-orb | — | — | — | — | — |
| time-picker | time-picker | time-picker | time-picker | — | — |
| timeline | timeline | timeline | timeline | — | — |
| toolbar | — | — | — | — | Toolbar |
| tooltip | tooltip | tooltip | tooltip | hover-card, tooltip | Tooltip |
| tour | tour | tour | — | — | — |
| transfer | transfer | transfer | transfer | — | — |
| tree | tree | tree | tree | — | — |
| tree-select | tree-select | tree-select | tree-select | — | — |
| trigger | popper | — | — | — | Popper |
| typography | text | typography | typography | — | Typography |
| upload | upload | upload | upload | — | — |
| verification-code | input-otp | input/OTP | input-otp | input-otp | — |
| voice-glow | — | — | — | — | — |
| watermark | watermark | watermark | watermark | — | — |
