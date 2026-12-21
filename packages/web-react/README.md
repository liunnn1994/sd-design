# SD Design React

面向 React 的 UI 组件库，使用 JSX、回调和 Context，提供 TypeScript 类型声明。

[快速上手](https://sd-design.js.org/react/guides/start/) · [组件示例](https://sd-design.js.org/react/components/button/) · [主题编辑器](https://sd-design.js.org/react/guides/theme-editor/) · [更新记录](https://github.com/liunnn1994/sd-design/blob/main/packages/web-react/CHANGELOG.md)

## 安装

需要 `react@^19.3.0` 和 `react-dom@^19.3.0`。组件样式以 SCSS 发布，以下示例使用 Vite 解析 SCSS 中的包路径。

```bash
pnpm add @sdata/web-react
pnpm add -D sass
```

## 第一个按钮

在 `App.tsx` 中引入按钮和全量样式。多个页面共用样式时，将样式导入移到应用入口，保留一份即可。

```tsx
import { Button } from '@sdata/web-react';
import '@sdata/web-react/styles/index.scss';

export default function App() {
  return <Button type="primary">保存</Button>;
}
```

## 按需加载样式

组件可直接从包入口按名称导入。若页面只用到按钮，可以用以下两行替换全量样式导入。保留基础样式，再加载按钮样式。

```ts
import '@sdata/web-react/styles/icon.scss';
import '@sdata/web-react/styles/button.scss';
```

## 自定义主题

在[主题编辑器](https://sd-design.js.org/react/guides/theme-editor/)中调整品牌色、明暗模式和组件外观，将导出的配置传给 `ConfigProvider`，即可为它包裹的组件应用主题。下面只修改品牌色，样式沿用上例。

```tsx
import { Button, ConfigProvider } from '@sdata/web-react';

const theme = { seed: { primary: '#2563eb' } };

export default function App() {
  return (
    <ConfigProvider theme={theme}>
      <Button type="primary">保存</Button>
    </ConfigProvider>
  );
}
```

## 许可证

[AGPL-3.0-only](https://github.com/liunnn1994/sd-design/blob/main/LICENSE)
