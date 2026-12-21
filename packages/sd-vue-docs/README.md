# SD Design 文档站

[Vue 文档](https://sd-design.js.org/guides/start/) 和 [React 文档](https://sd-design.js.org/react/guides/start/) 由同一个 Astro Starlight 站点生成。两套文档共享正文和示例顺序，各自运行真实的框架示例。

## 本地启动

以下命令在仓库根目录执行。先按[开发指南](../../QUICK-START.md)准备工具链。

```bash
pnpm install
pnpm run dev
```

首次准备 LiveCodes 资源需要访问 GitHub。修改组件库源码后，重启开发服务以更新在线编辑器使用的组件模块。

## 修改组件文档

以 [Button 的基本用法](src/content/shared/components/button/index.mdx) 为例，正文中的 `<Demo id="button/basic" />` 对应两份示例。

| 修改内容                 | 源文件                                                              |
| ------------------------ | ------------------------------------------------------------------- |
| 共享正文、API 和示例顺序 | [button/index.mdx](src/content/shared/components/button/index.mdx)  |
| Vue 模板和插槽           | [button/basic.vue](src/components/generated/button/basic.vue)       |
| React JSX、回调和 ref    | [button/basic.tsx](src/components/react/generated/button/basic.tsx) |

新增场景时，为两个框架使用相同的示例 ID。公共说明只写一次，框架差异用 `<Framework only="vue">` 或 `<Framework only="react">` 包裹。

指南位于 [src/content/shared/guides](src/content/shared/guides)。`src/content/docs/` 下带生成标记的页面会在生成时被覆盖，请修改对应的共享源文件。

## 生成与验证

修改正文或示例后，重新生成页面，检查场景和 API 映射，再运行文档测试和生产构建。

```bash
pnpm --filter @sd-design/sd-vue-docs run docs:pages
pnpm --filter @sd-design/sd-vue-docs run docs:check
pnpm run test:docs-dev
pnpm run build:docs
```

## 预览与部署

```bash
pnpm --filter @sd-design/sd-vue-docs run preview
```

构建产物位于 `packages/sd-vue-docs/dist/`。`public/vendor/` 中的在线示例资源由构建流程准备，无需提交。自行部署时，为 `/vendor/*` 设置 `Access-Control-Allow-Origin: *`，让隔离的编辑器沙箱能够读取组件模块。
