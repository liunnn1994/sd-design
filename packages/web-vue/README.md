# SD Design Vue

面向 Vue 3 的 UI 组件库，支持在单文件组件中按名称导入，也可以全局注册或按模板自动导入。

[快速上手](https://sd-design.js.org/guides/start/) · [组件示例](https://sd-design.js.org/components/button/) · [主题编辑器](https://sd-design.js.org/guides/theme-editor/) · [更新记录](https://github.com/liunnn1994/sd-design/blob/main/packages/web-vue/CHANGELOG.md)

## 安装

在使用 `vue@^3.5.47` 的项目中安装组件包。

```bash
pnpm add @sdata/web-vue
```

## 第一个按钮

在 `App.vue` 中引入按钮和全量样式。多个页面共用样式时，将样式导入移到应用入口，保留一份即可。

```vue
<script setup lang="ts">
  import { Button } from '@sdata/web-vue';
  import '@sdata/web-vue/dist/sd.css';
</script>

<template>
  <Button type="primary">保存</Button>
</template>
```

## 注册与按需导入

上例只导入当前页面使用的组件。若希望在所有模板中直接使用 `<sd-button>`，可以在 `main.ts` 中全局注册。

```ts
import { createApp } from 'vue';

import SDVue from '@sdata/web-vue';
import '@sdata/web-vue/dist/sd.css';

import App from './App.vue';

createApp(App).use(SDVue).mount('#app');
```

也可以使用[自动导入解析器](https://github.com/liunnn1994/sd-design/tree/main/packages/auto-import-resolver)按模板加载组件。解析器不支持 SSR，脚本中调用的 `Message` 等服务仍需手动导入。

## 自定义主题

在[主题编辑器](https://sd-design.js.org/guides/theme-editor/)中调整品牌色、明暗模式和组件外观，将导出的配置传给 `ConfigProvider`，即可为它包裹的组件应用主题。下面只修改品牌色，样式沿用上例。

```vue
<script setup lang="ts">
  import { Button, ConfigProvider } from '@sdata/web-vue';

  const theme = { seed: { primary: '#2563eb' } };
</script>

<template>
  <ConfigProvider :theme="theme">
    <Button type="primary">保存</Button>
  </ConfigProvider>
</template>
```

## 许可证

[AGPL-3.0-only](https://github.com/liunnn1994/sd-design/blob/main/LICENSE)
