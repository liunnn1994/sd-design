# SD Design Vue MCP

`@sdata/web-vue-mcp` 让 AI 助手通过 [MCP](https://modelcontextprotocol.io/) 查询 Vue 组件的属性、事件、插槽和导入方式，也能查询 Message、Notification 等服务的配置与方法。

服务使用随包发布的 API 数据。若项目使用了不同版本的组件库，请对照项目安装版本的类型声明确认接口。

## 接入客户端

需要 Node.js 20 或更高版本和支持 stdio 的 MCP 客户端。选择下面一种配置方式，连接后可以试着问：

> 请用 SD Design 的 `get_component` 查询 Table，给出带分页的 Vue 示例和对应文档链接。

### Claude Code

```bash
# 添加到用户级配置（所有项目可用）
claude mcp add sd-design -s user -- npx -y @sdata/web-vue-mcp

# 或仅添加到当前项目
claude mcp add sd-design -- npx -y @sdata/web-vue-mcp
```

也可以使用 JSON 格式：

```bash
claude mcp add-json sd-design '{"command":"npx","args":["-y","@sdata/web-vue-mcp"]}' -s user
```

常用命令：

```bash
claude mcp list            # 列出所有 MCP 服务
claude mcp get sd-design   # 查看服务详情
claude mcp remove sd-design # 移除服务
```

添加后开启新的 Claude Code 会话，使用 `/mcp` 验证连接。

> 参考：[Claude Code MCP 文档](https://code.claude.com/docs/en/mcp)

### VS Code (GitHub Copilot)

在项目下创建 `.vscode/mcp.json`：

```json
{
  "servers": {
    "sd-design": {
      "command": "npx",
      "args": ["-y", "@sdata/web-vue-mcp"]
    }
  }
}
```

添加后在 Copilot Chat 的 **Agent 模式** 下即可使用。

> 参考：[VS Code MCP 文档](https://code.visualstudio.com/docs/agent-customization/mcp-servers)

### OpenAI Codex CLI

```bash
codex mcp add sd-design -- npx -y @sdata/web-vue-mcp
```

或编辑 `~/.codex/config.toml`：

```toml
[mcp_servers.sd-design]
command = "npx"
args = ["-y", "@sdata/web-vue-mcp"]
```

> 参考：[OpenAI Codex MCP 文档](https://developers.openai.com/codex/mcp/)

### Zed

在 Zed 的用户设置中加入以下配置。

```json
{
  "context_servers": {
    "sd-design": {
      "command": "npx",
      "args": ["-y", "@sdata/web-vue-mcp"]
    }
  }
}
```

> 参考：[Zed MCP 文档](https://zed.dev/docs/ai/mcp)

## 可用工具

| 工具                   | 说明                                                       |
| ---------------------- | ---------------------------------------------------------- |
| `list_components`      | 列出所有组件（分类、双语标题、API 数量），可按分类过滤     |
| `get_categories`       | 列出所有组件分类及各分类组件数量                           |
| `get_component`        | 查询组件描述、导入语句、文档链接及组件或服务 API           |
| `search_components`    | 跨名称、标题、描述及 API 文本搜索（含服务配置与方法）      |
| `get_component_props`  | 查询组件 Props 或服务配置项                                |
| `get_component_events` | 仅获取组件的 Events                                        |
| `get_component_slots`  | 仅获取组件的 Slots                                         |
| `find_by_prop`         | 查找暴露了某个 Prop 的组件（如「哪些组件有 size 属性？」） |

## 数据来源与限制

构建时从文档站提取分类、标题和说明，通过 `vue-docgen-api` 和 TypeScript 读取 Vue 单文件组件、公开类型及服务契约。生成的 `data/components.json` 会打包到 `dist/index.js`。

- Message 和 Notification 的 `kind` 为 `service`，使用 `config` 和 `methods` 返回配置项与方法。
- Clamp 对应 LineClamp、RichLineClamp、InlineClamp 和 WrapClamp。查询 `clamp` 或 `sd-clamp` 会返回 LineClamp。
- 未提供的描述或默认值可能为空。需要完整示例时，可打开查询结果中的 `docUrl`。

## 本地开发

在仓库根目录执行以下命令。构建会自动生成组件数据，单独刷新数据时可运行 `pnpm --filter @sdata/web-vue-mcp run gen`。

```bash
pnpm --filter @sdata/web-vue-mcp run typecheck
pnpm --filter @sdata/web-vue-mcp run build
pnpm --filter @sdata/web-vue-mcp run test
```

测试会构建服务并验证 `2026-07-28` 协议和旧版客户端的 stdio 握手。

[Vue 文档](https://sd-design.js.org/guides/start/) · [问题反馈](https://github.com/liunnn1994/sd-design/issues)

## 许可证

[AGPL-3.0-only](https://github.com/liunnn1994/sd-design/blob/main/LICENSE)
