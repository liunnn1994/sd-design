# SD Design Core

`@sdata/web-core` 提供 Vue 和 React 共用的交互逻辑、浏览器 API 封装、主题和 SCSS 样式。它不依赖具体框架，也不渲染组件。

如果要在页面中使用组件，直接安装 [Vue 组件库](https://sd-design.js.org/guides/start/) 或 [React 组件库](https://sd-design.js.org/react/guides/start/)。这两个包都会自动安装 Core。

## 复用组件逻辑

开发自定义视图时，可以单独安装 Core，复用与 SD Design 组件相同的行为。包提供 ESM 入口和 TypeScript 类型声明。

```bash
pnpm add @sdata/web-core
```

例如，分页控件可以用 `getPaginationTarget` 计算翻页后的页码。当前页为第 5 页、总共只有 5 页时，继续向后翻页仍会停在第 5 页。

```ts
import { getPaginationTarget } from '@sdata/web-core/pagination/utils';

const nextPage = getPaginationTarget(5, 1, 5); // 5
```

视图层负责响应点击、保存当前页码并更新界面。涉及 DOM 的驱动需要在浏览器环境中调用。

## 开发与测试

在仓库根目录执行以下命令。测试会先构建 Core。

```bash
pnpm --filter @sdata/web-core run typecheck
pnpm --filter @sdata/web-core run test
```

[架构说明](https://github.com/liunnn1994/sd-design/blob/main/ARCHITECTURE.md) · [更新记录](https://github.com/liunnn1994/sd-design/blob/main/packages/web-core/CHANGELOG.md) · [第三方声明](https://github.com/liunnn1994/sd-design/blob/main/packages/web-core/THIRD_PARTY_NOTICES.md)

## 许可证

[AGPL-3.0-only](https://github.com/liunnn1994/sd-design/blob/main/LICENSE)
