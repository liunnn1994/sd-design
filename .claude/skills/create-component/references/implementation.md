# 实现与公共入口

## 分配行为

参照 Button 的文本识别和点击守卫，两个框架都消费 `@sdata/web-core/button/text` 与 `@sdata/web-core/interaction/pressable`。可独立复用的选择、键盘、校验、状态转换和共享类型放在 `packages/web-core/src/<name>/`。纯展示组件不需要空的 Foundation。优先复用现有工具、es-toolkit 和 type-fest。

- Foundation 接收普通数据、实时 getter 和回调。保持受控值只有一个来源，等待父级回写，不重复提交事件。测试属性更新、缓存和对象身份。
- 原生浏览器驱动可放 Core。通过显式元素或调度接口接入，避免模块加载时访问 DOM。替换节点、卸载或销毁时释放监听器、观察器、计时器和挂载资源。
- 框架适配器连接响应式状态、Context 或注入、渲染后调度、生命周期和框架专属依赖。模板、VNode、React 节点、slot、Portal 和 Transition 留在各自视图层。跨包使用公开子路径，Core 和 React 内部相对 ESM 导入沿用 `.js` 后缀。

## Vue

以 `packages/web-vue/components/button/` 为入口参照。目录用 kebab-case，组件名用 PascalCase。新组件采用 Vue SFC、`<script setup lang="ts">`、明确的 `defineOptions({ name: 'MyComponent' })` 和类型化 props、emits。公共属性与事件沿用 `@zh`、`@en` 注释。能用模板或插槽时使用模板，需要返回 VNode 的回调用 TSX。避免手写 `h()` 或 `createVNode()`。

|改动|核对位置|
|---|---|
|组件、实例和公开类型|组件目录的 `index.ts` 与 `interface.ts` 或相邻的类型文件，保留 `InstanceType`、默认导出和已有命名导出|
|插件安装与命名|组件入口的 `install` 沿用 `setGlobalConfig`、`getComponentPrefix`，根入口检查 `packages/web-vue/components/index.ts` 和 `sd-vue.ts`|
|全局类型|在 `packages/web-vue/components/components.ts` 核对 `GlobalComponents` 中的 `SdXxx` 和需要的实例扩展|

组件组检查父子独立导入、静态成员、插件注册及配置继承。Button 的 `Button.Group` 与 `ButtonGroup` 是两条可独立使用的入口。服务式 API 还要验证上下文继承、返回句柄、重复关闭和清理。

## React

在 `packages/web-react/src/<name>/` 使用 TSX 和公开 props，按真实接口提供 children、回调、render props、Context 与 ref。参照 `src/button/types.ts` 和 `src/button/index.tsx` 区分原生元素属性和组件属性，避免同名属性冲突或透传内部字段。

从 `packages/web-react/src/index.ts` 导出组件、子组件、props 和适用的实例类型。检查 `packages/web-react/package.json` 的 `exports` 子路径及构建后的 JS 和声明映射。已有组件的 ref 与回调签名要用真实 TSX 调用验证。

新增公共入口时复核按需解析、发布文件、共享类型依赖和下游深导入。仅在实际需要映射的地方修改 resolver、构建或元数据，避免把外部参考代码变成运行时依赖。
