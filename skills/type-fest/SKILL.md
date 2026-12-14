---
name: type-fest
description: 为 TypeScript 公共 API、组件 props、配置或数据结构选择 type-fest 类型。适用于字段覆盖、互斥分支、深层更新、联合类型、路径推导和类型级回归测试。
---

# Type Fest

从 `type-fest` 包根使用 `import type`。先确定要接受和拒绝的输入，再选工具。简单投影沿用内置类型，组合已有约束时优先使用库的公共导出。类型约束不能验证运行时输入。

- 覆盖字段、互斥 props、联合分支或精确对象，按 [对象约束](references/types.md#对象约束) 选择。
- 部分更新、路径、异步结果、序列化和品牌类型，见 [深层结构与边界](references/types.md#深层结构与边界)。
- 遇到版本差异，核对消费包解析到的 `type-fest/package.json` 和 `index.d.ts`。在 [上游源码](https://github.com/sindresorhus/type-fest/tree/main/source) 查声明，在 [test-d](https://github.com/sindresorhus/type-fest/tree/main/test-d) 查边界。只从包根导入，对未导出的内部类型不要建立依赖。

公共签名变动要在真实调用处验证推导。保留一个允许用例和一个应被拒绝的反例，用消费包的类型检查命令验证。分清属性缺失、显式 `undefined` 和 `null`，按项目的 `strictNullChecks` 和 `exactOptionalPropertyTypes` 解释结果。发布声明若保留了外部类型导入，核对消费者也能解析该依赖。
