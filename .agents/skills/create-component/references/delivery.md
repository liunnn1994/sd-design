# 交付与验证

## 样式和主题

- 维护 `packages/web-core/styles/<name>/style/{token,index}.scss`。复用共享主题变量，按既有命名区分尺寸、状态和颜色。Vue 使用 `getPrefixCls`，React 使用 `usePrefix`，两端与 Core 选择器一致。例如 Button 使用 `btn`。
- Vue 的组件 `style/index.scss` 和 `style/token.scss` 转发 Core，`style/index.ts` 接入基础样式、实际依赖和自身样式。React 的 `packages/web-react/styles/<name>.scss` 转发同一份实现，并检查 `styles/index.scss`。分别验证按需加载和全量入口。
- 主题目录变更时使用 `mise exec -- pnpm --filter @sdata/web-vue run theme:generate` 同步生成结果。按 .browserslistrc 核查 SCSS 和编译 CSS、新特性回退及移动端要求。自定义属性内的不兼容值用 `@supports` 保护。记录 Chrome 109、Edge 109、Opera 95 和 Firefox 115 ESR 实际验证范围。

## 文档

维护 `packages/sd-vue-docs/src/content/shared/components/<name>/index.mdx`，使用 title、description、场景说明、`<Demo id="button/basic" />` 形式的引用和 API 表。用 `<Framework only="vue">` 或 `<Framework only="react">` 表达真实差异。两端示例顺序、功能范围和 API 覆盖一致，React 示例按实际 TSX 与导出编写。

在 `packages/sd-vue-docs/src/components/` 下按同一 ID 核对 `generated/<name>/<case>.vue` 与 `react/generated/<name>/<case>.tsx`。这两处文件是页面构建输入，修改前核对脚本与 Git 跟踪情况。页面由 `scripts/framework-docs.ts` 从共享源生成，不直接修改 `src/content/docs`。检查导航、侧栏和页面实际展示。

示例涵盖基本用法、核心变体、交互或状态变化、内容定制或组合。复杂组件按实际能力补受控用法、边界、状态矩阵和自定义渲染。优先用组件库已有控件演示。浮层、裁剪、主题与首交互需在真实文档容器验证。

## 按影响验证

下列命令在仓库根通过 `mise exec -- pnpm` 运行。为改变的行为同步补充组件测试、共享断言和受影响的 E2E。测试真实结果，包括必要的键盘、焦点、ARIA、禁用、卸载和受控回写。仅在外部边界使用必要的替身。

|范围|检查|
|---|---|
|Core 和样式|运行 `test:core`、`test:styles`，例如 `packages/web-core/tests/pressable-foundations.test.ts`。共享规则变更也要覆盖两端。|
|Vue|在 `components/<name>/__test__/` 覆盖交互、生命周期、按需样式与 demo。运行 `--filter @sdata/web-vue run cypress:run --spec "components/button/__test__/*.cy.ts"`，替换为受影响的 spec。另核对 `typecheck:vue:web-vue` 和适用的非浏览器测试。|
|React|运行 `--filter @sdata/web-react typecheck` 和 `--filter @sdata/web-react test`。按 CI 启动 `serve:e2e`，再执行 `test:e2e --spec "tests/browser/button.cy.ts"`。以上脚本都在 React 包运行。沿测试实际访问的 HTML 和 TSX fixture 检查依赖。|
|文档|文档包 `@sd-design/sd-vue-docs` 的 `docs:pages`、`docs:check`、`test:dev`、`build` 覆盖页面生成、对齐和构建。启动文档预览后运行受影响的无头 Chrome 文档 E2E，React 的 parity 和 scenario 通过 `@sdata/web-react` 的 `test:docs:e2e` 执行。|

发布相关改动另检查声明、打包、公开子路径和实际消费。测试选择、全量 CI 和架构文档同步遵循当前 AGENTS.md。未运行的环境和阻塞原因单独说明。
