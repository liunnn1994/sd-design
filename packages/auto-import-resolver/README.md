# SD Design Vue 自动导入

`@sdata/web-vue-auto-import-resolver` 配合 `unplugin-vue-components`，根据 Vue 模板中的标签自动导入已安装的 `@sdata/web-vue` 组件。仅适用于客户端模板，不支持 SSR。

## 安装

在已有的 Vue 3 + Vite 项目中运行以下命令。

```bash
pnpm add @sdata/web-vue
pnpm add -D @sdata/web-vue-auto-import-resolver unplugin-vue-components
```

## 配置 Vite

在 `vite.config.ts` 中注册解析器。

```ts
import { SdDesignResolver } from '@sdata/web-vue-auto-import-resolver';
import vue from '@vitejs/plugin-vue';
import Components from 'unplugin-vue-components/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [vue(), Components({ resolvers: [SdDesignResolver()] })],
});
```

解析器只负责组件导入。在 `main.ts` 中引入一次全量样式。

```ts
import '@sdata/web-vue/dist/sd.css';
```

现在可以在模板中直接使用按钮。脚本中调用的 `Message` 等服务仍需手动导入。

```vue
<template>
  <sd-button type="primary">保存</sd-button>
</template>
```

默认前缀为 `Sd`。将解析器改为 `SdDesignResolver({ prefix: 'Acme' })` 后，模板对应写作 `<acme-button>`。

## 使用 SCSS 源文件

如果直接编译组件库的 SCSS，安装 `sass`，从解析器包导入 `createSdDesignVitePlugin` 并把 `createSdDesignVitePlugin()` 加到 Vite 的 `plugins` 数组中。它负责解析 `@style/` 和 `@components/` 别名。使用预编译 CSS 时可以跳过这一步。

如果已有 Sass 配置，可改用 `createSdDesignScssImporter()`。将下面的 `css` 配置合并到现有 Vite 配置中，保留原有插件。

```ts
import { createSdDesignScssImporter } from '@sdata/web-vue-auto-import-resolver';
import { defineConfig } from 'vite';

export default defineConfig({
  css: {
    preprocessorOptions: {
      scss: {
        importers: [createSdDesignScssImporter()],
      },
    },
  },
});
```

两个 SCSS 工具都接受 `packageName` 参数，默认从 `@sdata/web-vue` 定位样式文件。

[Vue 使用指南](https://sd-design.js.org/guides/start/) · [组件示例](https://sd-design.js.org/components/button/)

## 许可证

[AGPL-3.0-only](https://github.com/liunnn1994/sd-design/blob/main/LICENSE)
