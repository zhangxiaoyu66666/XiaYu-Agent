# 只读模型工具 · Scripted effect search

这个示例只有一份 [manifest.json](package/manifest.json)。它给 HOI4 工作台对话提供脚本效果查询。宿主解析 `common/scripted_effects/**/*.txt` 下的生效文件，按顶层键提取 ID。插件只申请该路径的 `project.read`，没有界面、脚本、Wasm 或写入权限。

This [manifest](package/manifest.json) adds one read-only search tool to HOI4 workbench conversations. The host parses effective files under `common/scripted_effects/**/*.txt` and extracts their top-level keys. The package needs only a scoped `project.read` grant.

## 构建和安装 · Build and install

在作者工具包根目录执行。首次使用先运行 `npm ci`。安装时选择生成的 `.xiapack`，核对读取范围后启用。

Run `npm ci` once at the root of the Author Kit. Run the following commands there, install the resulting `.xiapack` and review its read scope before enabling it.

```powershell
node .\build-xiapack.mjs .\examples\xiapack-agent-tools
if ($LASTEXITCODE -ne 0) { throw 'Manifest validation failed.' }
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-agent-tools\package -Output .\dist\effect-search.xiapack -Xiapack
```

## 核对结果 · Check the results

1. 在支持 `contributes.agentTools` 的宿主中打开 HOI4 测试工程。从脚本效果目录选取一个已有的定义 ID，在工作台对话中要求使用 `Find scripted effects` 查找该 ID。核对工具调用记录中的 ID 和来源。此例没有注册闲聊工具或菜单按钮。
2. 试用 `{"query":"目标 ID","limit":1}`。下一页沿用相同查询，将返回的 `nextCursor` 原样传给 `cursor`。即使本页没有命中，也要继续到 `nextCursor` 为 `null`。`failedFiles` 大于零表示结果不完整。
3. 改作自己的工具时，同步更改包 ID、贡献 ID、`objectType` 和 `providerId`。读取范围取决于权限和 `filePatterns` 的交集。适用游戏和会话由宿主再次校验。

In a host that supports `contributes.agentTools`, open an HOI4 test project. Pick an existing scripted effect ID and ask the workbench agent to use **Find scripted effects**. Check the tool call and the returned source. This example registers no menu command or casual chat tool.

Pass `{"query":"your effect ID","limit":1}` to try pagination. Reuse the same query and pass each `nextCursor` unchanged as `cursor` until it is null, including after an empty page. A positive `failedFiles` count indicates incomplete results. When renaming the package, update the contribution IDs and both references. The host intersects the file patterns with the granted paths.

[API 2.0 · Agent tools and Wasm](../../packages/xiapack-sdk/README.md#read-only-agent-tools)
