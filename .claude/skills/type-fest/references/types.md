# 类型选择与验证

## 对象约束

|需求|选型与边界|
|---|---|
|删除已知字段|普通 `Omit` 允许传不存在的键。`Except<T, K>` 检查键名。还要拒绝从变量带回已删除字段时，用 `{requireExactProps: true}`。|
|调整修饰符|用 `SetOptional`、`SetRequired`、`SetNonNullable` 或 `SetRequiredNonNullable` 区分存在性和空值。局部移除只读用 `Writable`。|
|更换字段类型|右侧声明覆盖左侧用 `Merge<A, B>`。只允许改已有键用 `OverrideProperties<A, B>`。直接交叉不兼容字段可能得到 `never`。|
|模拟运行时对象展开|用 `ObjectMerge<A, B>`，尤其注意右侧可选属性缺失时左侧的值仍在。深层合并单独核对 `MergeDeep` 的数组策略和真实实现。|
|组合开关|在指定键集合里，至少一个用 `RequireAtLeastOne`，恰好一个用 `RequireExactlyOne`，最多一个用 `RequireOneOrNone`，一起出现或一起省略用 `RequireAllOrNone`。集合外的约束仍生效。|
|分支和联合|两个对象的独有键互斥用 `MergeExclusive`。需要可穷举状态时优先用明确的判别字段。枚举所有分支的键用 `KeysOfUnion`，逐分支处理用 `DistributedPick` 或 `DistributedOmit`。|
|精确形状|在泛型入口中让 `Exact<Shape, Input>` 比较实际推断的输入。已被拓宽到 Shape 的值无法恢复额外键。|
|改善提示|用 `Simplify` 展开对象交叉。不要用它掩盖分支丢失或冲突。按值类型筛选字段可用 `ConditionalKeys`、`ConditionalPick`。|

```ts
import type {Except, OverrideProperties, RequireExactlyOne} from 'type-fest';

type LinkProps = RequireExactlyOne<{
  label: string;
  href?: string;
  action?: () => void;
}, 'href' | 'action'>;

const link = {label: 'Docs', href: '/docs'} satisfies LinkProps;
// @ts-expect-error 链接和操作不能同时指定
const ambiguous = {...link, action() {}} satisfies LinkProps;

type Row = {id: number; title: string};
type PublicRow = Except<Row, 'id', {requireExactProps: true}>;
const row = {id: 1, title: 'A'};
// @ts-expect-error 来自变量的 id 也不能传入
const exposed: PublicRow = row;
type Serialized = OverrideProperties<Row, {id: string}>;
// @ts-expect-error 拼错的键不能作为覆盖项
type Typo = OverrideProperties<Row, {idd: string}>;
```

## 深层结构与边界

在 type-fest 6.0.x 中，`PartialDeep` 默认递归处理数组和元组，普通数组默认不额外允许 `undefined` 元素。整体替换列表且要求元素完整时关闭 `recurseIntoArrays`。仅修改特定路径时选 `SetOptionalDeep` 或 `SetRequiredDeep`。深层只读视图用 `ReadonlyDeep`。

```ts
import type {Get, IsEqual, PartialDeep, Paths} from 'type-fest';

type Settings = {rows: Array<{id: number; title: string}>};
const patch: PartialDeep<Settings> = {rows: [{title: 'A'}]};
type ReplaceRows = PartialDeep<Settings, {recurseIntoArrays: false}>;
// @ts-expect-error 整体替换时每行必须包含 id
const incomplete: ReplaceRows = patch;
const path = 'rows.0.title' satisfies Paths<Settings>;
type Assert<T extends true> = T;
type Cell = Assert<IsEqual<Get<Settings, typeof path>, string | undefined>>;
```

- `Paths` 枚举候选路径，默认最大递归深度为 5。大对象按需求限制深度和叶子节点。`Get` 默认启用严格模式，未知数组下标可能越界。两者都不负责运行时读取。
- 函数的异步结果用 `AsyncReturnType<typeof fn>`，已有 Promise 类型用 `Awaited<T>`。配置文件可用 `PackageJson`，普通未知键值对象可用 `UnknownRecord`。
- `JsonValue` 表示 JSON 值，`Jsonify<T>` 推导序列化形状。处理日期、自定义 `toJSON`、循环引用时仍须确认实际行为。
- 同一底层类型的不同业务标识用 `Tagged`。只在完成校验的构造边界授予标签。开放字面量补全用 `LiteralUnion`，它不限制输入只能是建议值。
