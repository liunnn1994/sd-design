<p align="center">
  <img src="./packages/sd-vue-docs/public/logo-icon.png" width="88" alt="">
</p>

# SD Design

SD Design 是面向 Vue 3 和 React 的企业级 UI 组件库。两套组件共享主题、样式和交互规则，分别使用 Vue 的模板与插槽、React 的 JSX 与回调。

[Vue 文档](https://sd-design.js.org/guides/start/) · [React 文档](https://sd-design.js.org/react/guides/start/) · [主题编辑器](https://sd-design.js.org/guides/theme-editor/) · [参与贡献](CONTRIBUTING.md)

## 快速上手

在已有项目中选择对应框架，安装组件包并在 `App.vue` 或 `App.tsx` 中试用。下面的示例引入了全量样式，实际项目中只需在应用入口引入一次。

### Vue 3

需要 `vue@^3.5.47`。

```bash
pnpm add @sdata/web-vue
```

```vue
<script setup lang="ts">
  import { Button } from '@sdata/web-vue';
  import '@sdata/web-vue/dist/sd.css';
</script>

<template>
  <Button type="primary">保存</Button>
</template>
```

### React

需要 `react@^19.3.0` 和 `react-dom@^19.3.0`。组件样式使用 SCSS，构建工具需支持 Sass。

```bash
pnpm add @sdata/web-react
pnpm add -D sass
```

```tsx
import { Button } from '@sdata/web-react';
import '@sdata/web-react/styles/index.scss';

export default function App() {
  return <Button type="primary">保存</Button>;
}
```

## 组件与主题

| 场景 | Vue | React |
| --- | --- | --- |
| 用表格展示、筛选和排序数据 | [Table](https://sd-design.js.org/components/table/) | [Table](https://sd-design.js.org/react/components/table/) |
| 构建带校验的表单 | [Form](https://sd-design.js.org/components/form/) | [Form](https://sd-design.js.org/react/components/form/) |
| 流式渲染 Markdown | [MarkdownRender](https://sd-design.js.org/components/markdown-render/) | [MarkdownRender](https://sd-design.js.org/react/components/markdown-render/) |
| 预览明暗模式、调整主题色并导出配置 | [主题编辑器](https://sd-design.js.org/guides/theme-editor/) | [主题编辑器](https://sd-design.js.org/react/guides/theme-editor/) |

在文档页可以直接编辑示例并查看效果。主题编辑器导出的 JSON 可传给 `ConfigProvider` 的 `theme` 属性。

## 浏览器兼容性

<!-- browserslist:start -->

以下版本号基于当前 [Browserslist 配置](https://github.com/liunnn1994/sd-design/blob/main/.browserslistrc)自动生成：

- and_chr>=124
- and_ff>=125
- chrome>=109
- edge>=109
- firefox>=115
- ios_saf>=17.4
- opera>=95
- safari>=17.4

<!-- browserslist:end -->

## 本地开发

在仓库根目录使用 mise 安装[项目指定的工具版本](.mise.toml)，启动 Vue 和 React 共用的文档站。

```bash
mise install
mise exec -- pnpm install
mise exec -- pnpm run dev
```

- [开发指南](QUICK-START.md)介绍组件调试、构建和测试流程。
- [架构说明](ARCHITECTURE.md)介绍共享包 `@sdata/web-core` 与两个框架包的职责。
- [MCP 配置](packages/sd-mcp/README.md)介绍如何让 AI 助手查询 Vue 组件 API。

提交改动前，请阅读[贡献指南](CONTRIBUTING.md)和[行为准则](CODE_OF_CONDUCT.md)。

## 更新记录

[Vue](packages/web-vue/CHANGELOG.md) · [React](packages/web-react/CHANGELOG.md) · [Core](packages/web-core/CHANGELOG.md)

## 许可证

[AGPL-3.0-only](LICENSE)
