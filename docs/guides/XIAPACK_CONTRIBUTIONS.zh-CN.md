# XIAPACK 扩展贡献和宿主 RPC

[插件系统](XIAPACK_PLUGIN_SYSTEM.zh-CN.md) · [文档会话与发布](XIAPACK_DOCUMENTS.zh-CN.md)

## 6. Contribution 类型

| Contribution | 作用 |
| --- | --- |
| `objectTypes` | 声明新的领域对象类型 |
| `objectProviders` | 声明对象类型与项目文件来源的关系 |
| `editors` | 注册独立、替换、增强或后备 GUI 编辑器 |
| `commands` | 向宿主动作注册表贡献命令 |
| `tutorials` | 在软件教程的插件分组中添加双语章节 |
| `validators` | 提交结构化诊断，或为内置编辑器声明字段补全与校验规则 |
| `exporters` | 生成由用户选择位置保存的导出文件 |
| `hoi4Dialects` | 为声明的 HOI4 文件范围选择宿主 AST 或结构安全校验 |
| `scriptCompletions` | 向现有 HOI4 脚本补全添加可通过别名查找的 trigger 和 effect 模板 |

`commands`、`validators` 和 `exporters` 的 ID 必须使用插件 ID 作为命名空间，例如：

```text
com.example.hoi4-bop-editor.validate
```

编辑器支持四种文件打开模式：

| 模式 | 行为 |
| --- | --- |
| `standalone` | 作为独立工作区入口，不依赖当前文件 |
| `replace` | 匹配文件时作为主编辑器，优先于内置路由 |
| `augment` | 保留原编辑器，通过统一编辑器贡献注册表的 `workspace.aside` 插槽增加侧栏面板 |
| `fallback` | 没有更高优先级替换项时接管文件 |

多个插件同时匹配时按 `priority` 从高到低排序，允许范围为 -1000 到 1000。

### 软件教程

API 2.0 的可选字段 `contributes.tutorials` 接受最多 16 个章节。以插件 `org.example.notes` 为例，把下列字段放入清单的 `contributes` 对象。

```json
{
  "tutorials": [{
    "id": "org.example.notes.find",
    "labels": { "zh-CN": "查找笔记", "en-US": "Find a note" },
    "markdown": {
      "zh-CN": "打开 **笔记**，在搜索框里输入标题。\n\n按 Enter 查看结果。",
      "en-US": "Open **Notes** and enter a title in the search box.\n\nPress Enter to see matches."
    }
  }]
}
```

章节 ID 以插件 ID 和点开头，包内忽略大小写后必须唯一。两种语言都须填写标题和正文，标题最长 120 个字符，每种语言的 Markdown 正文最长 16,384 个字符。所有启用包合计最多 128 章，同时受清单总大小限制。

插件启用且依赖满足后，用户可在「？ → 看软件教程」中搜索插件名或章节名。宿主直接读取清单，无需工程、权限或运行插件代码。正文以只读方式显示，支持列表、表格、代码和 HTTPS 链接，禁止嵌入图片、执行 HTML 或访问本地文件。更新清单后重新打包并更新插件即可替换章节，停用或卸载时章节一并移除。

### 6.1 HOI4 方言贡献

当 P 社或大型 Mod 引入当前宿主 AST 尚不认识、但仍遵循 Clausewitz 引号与花括号结构的新写法时，插件可以声明受限方言：

```json
{
  "permissions": [
    { "capability": "project.draft.propose", "patterns": ["common/future/**/*.txt"] },
    { "capability": "hoi4.dialect.override" }
  ],
  "contributes": {
    "hoi4Dialects": [
      {
        "id": "com.example.future-syntax.dialect",
        "title": "Future HOI4 syntax",
        "filePatterns": ["common/future/**/*.txt"],
        "validationMode": "structural",
        "priority": 100
      }
    ]
  }
}
```

`host-ast` 继续使用宿主完整 AST 校验；`structural` 允许插件自行理解新字段或运算写法，但宿主仍检查 NUL、大小限制、引号和花括号完整性。两种模式都不能绕过项目相对路径、权限 glob、文件指纹、预览确认、备份、原子提交和回滚。`structural` 必须显式申请 `hoi4.dialect.override`，未声明或未匹配的文件始终回到 `host-ast`。

### 6.2 后台对象 Provider

不需要自带后台可执行代码的对象类型，可以使用标准 RFC 9535 JSONPath 从宿主 AST 中声明式提取：

```json
{
  "id": "com.example.future-syntax.provider",
  "objectType": "com.example.future-syntax.object",
  "source": "hoi4-ast-jsonpath",
  "filePatterns": ["common/future/**/*.txt"],
  "extractor": {
    "nodes": "$[?@.value.Object[?@.key == 'future_value']]",
    "id": "$.key",
    "title": "$.key"
  }
}
```

宿主在 Rust 后台执行解析和查询，分页扫描每次最多 100 个文件，同时提供取消、每插件并发上限、按文件指纹缓存、失败负缓存和单文件错误隔离。Provider ID 必须使用插件 ID 作为命名空间；`objectType` 必须由同一 manifest 的 `objectTypes` 声明。需要自定义 UI 解析器时可使用 `source: "ui"`，通过 `objectProvider.report` 只上报已增量解析的对象，不能把完整工程解析搬到前端主线程。

### 6.3 HOI4 脚本补全贡献

在 `games: ["hoi4"]` 的插件清单中通过 `contributes.scriptCompletions` 声明补全项。

| 字段 | 用法 |
| --- | --- |
| `id` | 插件内唯一且稳定的 ID。使用 1–160 个 ASCII 字母、数字、下划线、点或连字符，首字符为字母、数字或下划线。推荐用插件 ID 作前缀。 |
| `kind` | `trigger` 表示条件，`effect` 表示效果。宿主按当前脚本上下文筛选。 |
| `insertText` | 用户选中补全项时插入的完整 Clausewitz 文本。JSON 内的换行写作 `\n`。 |
| `aliases` | 以 HOI4 本地化语言代码为键的别名列表，例如 `l_english`、`l_simp_chinese`。至少声明一种语言，每种语言至少一个别名。 |

启用插件后，模板进入宿主现有补全列表，搜索按所选语言匹配别名。在语句开头选中模板会插入 `insertText`。声明补全无需插件代码、激活事件或权限。`hoi4.script.completion` 权限用于沙箱通过 RPC 向宿主查询补全。[可打包的纯清单示例](../../examples/xiapack-script-completions/)包含多行日期条件和增加科研槽的效果。

#### YML ID 冲突检查

API 2.x 的 HOI4 插件可在 `contributes` 中加入以下声明。示例插件 ID 为 `dev.example.rules`。申请覆盖目标文件的 `project.read`、`hoi4.localisation.read` 和 `workspace.audit.report` 权限。纯规则插件可用 `entrypoints: {}`。

```json
{
  "localisationConflicts": [{
    "id": "dev.example.rules.policy-title",
    "labels": { "zh-CN": "政策标题不一致", "en-US": "Policy title mismatch" },
    "filePatterns": ["localisation/**"],
    "keyPattern": "policy_{id}",
    "conflictsWith": "{id}_title",
    "when": "differentText",
    "severity": "warning"
  }]
}
```

在 **检查 → YML ID 冲突检查** 运行。宿主按语言分别取当前 Mod 的有效词条，包含已接收的未保存草稿。两个文件都要符合规则路径及已授权路径。正常覆盖、只读来源及回退语言不参与配对。规则只读，插件收不到项目文本，无需 RPC 或 Wasm。

每包最多 32 条规则，ID 唯一且以插件 ID 为前缀。两个模板必须不同，区分大小写，各含一个非空 `{id}`，两侧可写英文字母、数字、点、下划线、短横线和冒号。上例从 `policy_trade` 取出 `trade`，生成 `trade_title`。捕获值和生成键各不超过 256 个 UTF-8 字节。`when` 可选 `coexist`（同时存在）、`sameText`（原文相同）或 `differentText`（原文不同），比较前不展开引用。`severity` 可选 `warning` 或 `error`。

### 6.4 内置编辑器的字段规则

在 API 2.0 的 `contributes.validators` 项内声明 `scriptFields`。插件需要声明 `games: ["hoi4"]` 和 `hoi4.clausewitz.ast.query` 权限，纯规则包可以使用 `entrypoints: {}`。宿主按 `modSupport` 和验证器的 `filePatterns` 选择规则。

- `path` 从文件根开始列出各级 Clausewitz 键。中间的 `*` 匹配一个任意键，末项是供编辑器补全的字段名。
- `valueSchema` 是 JSON Schema。Clausewitz 标量以字符串验证，列表以数组验证，块以含有 `fields` 的对象验证。字符串 `enum` 中可直接插入的标量也会用于补全。
- 可选的 `valuePrefix` 将规则限定到以该前缀开始的标量。用于给同一个 HOI4 命令的部分参数加规则，例如只检查 `set_state_flag` 的 `GDP_category_` 标记。

完整文件的内置源码编辑器使用这份规则做补全和即时诊断。提供了准确容器路径的内嵌脚本编辑器也能使用对应规则。宿主在保存预览和提交时校验完整候选源码。停用插件会撤回规则，源码里的字段、重复项和注释仍由原有文档流程保留。查看 [TNO GDP 分类示例](../../examples/xiapack-tno-state-gdp-rules/)。

API 2.0 的 `scriptFields` 还能声明 `valueType`、`referenceKind`、`supportedScopes` 和双语 `descriptions`。源码悬浮卡会同时显示 `supportedScopes` 和字段解释。数值和整数按 JSON 数字校验，可直接使用 `minimum` 和 `maximum`。布尔值使用 HOI4 的 `yes` 和 `no`。引用规则复用有效资源目录，通过 `hoi4.catalog.query` 和源文件、目标文件的 `project.read` 授权查询。引用类型可使用 `sprite`、`country_tag`、`state`、`equipment_module` 或已编入目录的自定义对象类型。

- `scriptBlocks` 的 `path` 指向容器，空数组代表文件根。`requires` 的条目用 `when` 和 `field` 指定条件字段和必填字段，可用 `equals` 限定条件字段的值。`uniqueKeys` 接受字段名数组或 `true`，后者要求当前块的直接子键唯一。
- 同一字段的 `editor` 可在内置编辑器中生成控件。声明 `id`、`objectKind`、`objectPathLength` 和 `labels`。例如路径 `["state", "history", "custom_rate"]` 可用 `objectKind: "state"` 和 `objectPathLength: 1`，控件会在选中州的 `history` 中绑定 `custom_rate`。需授予 `project.writeBuiltinEditorFields`，并可用 `widget` 选择已有控件。宿主按选中对象在源码里的实际位置核对绑定，通过草稿事务提交精确修改。
- 在 `source: "hoi4-ast-jsonpath"` 的对象提供方加入 `indexDirectories`，并使用带命名空间的 `objectType`。填写项目相对目录，例如 `["common/example_laws"]`。在 `extractor.nodes` 中选择实际字段节点以提供定位。有效资源层、`replace_path`、提供方的 `filePatterns` 和读取授权共同决定编入目录的定义。搜索、跳转和其他插件的目录查询都可以使用这些定义。
- WASM 的 `explain`、`complete`、`diagnose` 和 `inlayHints` 按文件读取权限叠加。只提供语义时可省去 `parse` 导出。语法解析器继续按工程和文件的解析器选择规则执行。

### 6.5 API 2.0 源码内联工具

源码内联工具与其他扩展共用同一份 API 2.0 清单。

在 `contributes.inlineTools` 中每包最多声明 256 个工具，启用的插件合计最多 10,000 个。完整 UTF-8 清单不得超过 256 KiB。每项包含 `id`、`labels`、`trigger`、`target` 和 `filePatterns`。ID 以包 ID 加点为前缀，在包内忽略大小写后必须唯一。提供 `zh-CN` 和 `en-US` 两种标签。插件在当前工程启用后，文件路径需同时符合工具的 `filePatterns` 和 `project.read` 权限。可用 `scopes` 将工具限制在 `effect`、`trigger`、`syntax`、`modifier` 或 `localisation`。

| `trigger.kind` | 作者声明 |
| --- | --- |
| `mention` | 提供 `mention` 或按语言提供 `mentions`，可另加最多 8 个 `aliases`。每个触发词以 `@` 开头，后接 1 至 32 个字符，不能包含空白、控制字符、等号、方括号或花括号。 |
| `valuePicker` | 声明至少一个 `assignmentKeys` 或 `valueKinds`，分别最多 64 和 16 项。匹配赋值的值位时提供选择入口。 |
| `codeAction` | 通过同一插件的悬停说明或诊断动作按工具 ID 打开。 |

例如，包 `com.example.script-tools` 可以在 `contributes.inlineTools` 中加入下列条目，并授予 `events/**/*.txt` 的 `project.read` 权限。

```json
{
  "id": "com.example.script-tools.pick-target",
  "labels": { "zh-CN": "选择目标省份", "en-US": "Choose target province" },
  "trigger": { "kind": "valuePicker", "assignmentKeys": ["custom_province_target"] },
  "target": "host:map.province",
  "scopes": ["effect"],
  "filePatterns": ["events/**/*.txt"]
}
```

输入触发词后，通过回车、Tab 或点击确认。注释、脚本字符串、变量定义、词中间的 `@` 和方括号表达式不会打开工具。脚本顶层和脚本变量文件不提供语句级命令。赋值右侧仅显示匹配 `assignmentKeys` 或 `valueKinds` 的工具。本地化作用域保留国旗代码和 `@ROOT`、`@FROM`、`@PREV`、`@THIS`。

使用 `host:map.state`、`host:map.province` 或 `host:gfx.sprite` 调用宿主选择器。地图选择器支持 `picker.multiple`。州可用 `mode: "box"`，省份可用 `mode: "path"`。多选时，宿主按选择顺序逐行展开 `insertTemplate` 里的 `{{id}}`，保留当前行缩进。

使用 `target: "form"` 声明 1 至 16 项 Fluent 字段。选择 `template` 插值或 `formatter: "backend"`，后者需要声明 `renderInlineTool` 并导出无导入依赖的 Wasm 函数 `xia_render_inline_tool`。参见[字段和模板示例](../../packages/xiapack-sdk/docs/inline-tools.md)。

使用 `target: "widget"` 和 `entrypoints.ui` 提供自定义界面。`widget.presentation` 默认是 `popover`，宽度 240 至 720 像素，高度 160 至 640 像素。`modal` 与 `drawer` 的宽度为 240 至 1200 像素，高度为 160 至 860 像素。

#### 在微件中提议替换文本

在微件沙箱中调用 `client.widget.context()`，按返回的 `toolId` 挂载对应界面。返回值还包括 `extensionId`、`version`、`language`、`projectLanguage` 和 `editorContext`。后者按场景提供 `file`、`objectKind`、`objectId`、`field`、`expectedKind`、`assignmentKey`、`blockKeys`、`initialText`、`initialArgs`、`countryTag`、`scopePath`、`indentation`、`selectedText` 和 `editScope`。只有微件帧提供 `client.widget`。

确认时调用 `client.widget.submit({ insertText, cursorOffset?, replaceRange?: { from, to } })`。默认替换打开微件时绑定的范围，光标移至插入内容末尾。偏移一律使用 UTF-16。插入文本最多 32 KiB，完整提议最多 64 KiB，按 UTF-8 字节计。宿主核对文档、版本、范围和插件资格后，按普通编辑执行一次可撤销的变更，落盘仍由编辑器的保存动作完成。按 Esc 或调用 `client.widget.cancel(reason?)` 可取消。

#### 在界面中使用共享地图

当前可见的 2.0 编辑器或微件可以调用地图 RPC，需具有宿主绑定文件的 `project.read` 权限。

| 方法 | 可选参数 | 确认后返回 |
| --- | --- | --- |
| `client.hoi4.map.pickState` | `value`、`initialTag`、`multiple`、`mode: "box"`、`signal` | `{ stateId, stateIds, name? }` |
| `client.hoi4.map.pickProvince` | `value`、`stateId`、`multiple`、`mode: "path"`、`signal` | `{ provinceId, provinceIds, stateId? }` |

取消、按 Esc 或切走当前工程会关闭地图。调用帧仍然存在时，取消返回 `null`。可用 `AbortSignal` 随面板关闭取消请求。通过清单直接挂载选择器时，宿主会将选中的 ID 回填到该赋值位。

#### 从 Wasm 悬停说明和诊断提供动作

`xia_explain` 的说明结果可带 `actions`，`xia_diagnose` 可在单条诊断上带同一格式的 `actions`。每次返回最多四个动作，诊断中的多条结果合计计算。坐标为当前文档从零起算的 UTF-16 偏移。不能截断 UTF-16 代理项，单个动作中的编辑区间不能重叠。

- `{ kind: "openInlineTool", toolId, label, range: { from, to }, initialArgs? }` 打开同一插件中与文件、作用域匹配的工具。`initialArgs` 必须是序列化后不超过 16 KiB 的对象，可以传入已解析的值，供用户再次调整。
- `{ kind: "applyEdits", id, label, edits: [{ from, to, insert }] }` 提议 1 至 128 项文本编辑，插入文本合计最多 256 KiB，按 UTF-8 字节计。宿主绑定实际提供方、文档版本及指纹，执行时重新检验，避免旧动作改写已变化的文件。

补全按光标处的作用域匹配。完整源码文档中的 Wasm 动作按 `syntax` 检查，嵌入的效果或条件编辑器按自身的 `effect` 或 `trigger` 检查。同一工具若要同时出现在效果补全和完整源码悬停中，可声明 `"scopes": ["effect", "syntax"]`，也可省略 `scopes` 允许所有脚本作用域。本地化工具须显式声明 `localisation`。

完整的清单和微件代码见 [XIAPACK SDK 的 API 2.0 说明](XIAPACK_BACKENDS.md#api-20-inline-tools)。

## 7. UI 沙箱

插件 UI 使用：

```html
<iframe sandbox="allow-scripts" referrerpolicy="no-referrer">
```

宿主不会增加 `allow-same-origin`。插件因此不能读取主窗口 DOM、全局状态、Cookie、Tauri API 或其他插件 frame。

当前 CSP 为：

```text
default-src 'none';
script-src 'unsafe-inline' data:;
style-src 'unsafe-inline';
img-src data:;
font-src data:;
connect-src 'none';
media-src 'none';
object-src 'none';
frame-src 'none';
form-action 'none';
base-uri 'none';
```

插件与宿主通过 `xiadev-extension-v1` 的 `postMessage` RPC 通信。宿主校验不透明来源、发件窗口、插件版本、`instanceId` 和 `generation`。界面与后台任务共用权限入口，后台任务只能调用获准的读取接口和调度接口。实际文件操作还会复检包、授权与路径作用域。诊断日志记录权限拒绝和写入结果，资源用指纹关联。

## 8. Host RPC

SDK 当前提供通用 `call(method, params)`，以及编辑器文档会话的便捷封装。

```js
const client = createXiapackRpcClient()
const { documentDraft } = await client.editor.context()
if (!documentDraft || !("documentId" in documentDraft)) throw Error("Editable document required")
let source = documentDraft.content
const binding = client.editor.bindDocument({
  document: documentDraft,
  onFlush: () => true, // 本例源码每次输入即通过 binding.update 发布。
  onReset: () => showSource(source),
  onState: ({ dirty, unpublished }) => showDirty(dirty || unpublished),
  onChanged(change, { publishSource }) {
    publishSource(() => {
      source = binding.applySourceChanges(source, change)
      applyAffectedObjects(change.affected ?? [], { identitiesOnly: change.identitiesOnly })
      showSource(source)
    })
  },
  onError: showError,
})
const before = source
source = nextContent
await binding.updateSource(before, source)
// On teardown: binding.dispose(); client.dispose().
```

`bindDocument` 只保存视图身份与待确认状态，不保存内容历史或保存基线。`update({edits, coordinateSystem: "utf16"})` 或 `updateSource(before, after)` 等待原生发布完成，保存不改变十步历史；宿主恢复不会重新提交输入。自己的输入回执同时接收原生身份与局部 DTO，异步投影必须检查 `isCurrent()`。撤销、重做、放弃和保存由宿主顶栏执行。

`onFlush` 与 `onReset` 是 2.0 必需回调。有效临时输入由 `onFlush` 提交到同一 binding；无效字段返回 `false`，`onReset` 从当前已接受的原生 DTO 局部复位。没有额外表单缓冲的源码视图可如上例返回 `true`，SDK 仍会等待在途请求。宿主通过定向 `document.inputBoundary` 与 `host.completeDocumentInputBoundary` 收束输入，只传请求号、文档号和结果，最多等待 500 毫秒，计入保存/撤回总延迟。超时、卸载或失败会拒绝该次命令，迟到响应不会恢复命令；输入回调不裁决是否执行撤回。

自身回执也通过同一回调更新权威 DTO，`applySourceChanges` 跳过已经显示的自身源码范围；当 `identitiesOnly` 为真时，仅按 `previousObjectKey → objectKey` 迁移身份，保留后续尚在途的字段输入。

### 8.1 当前 RPC 清单

| Method | 说明 |
| --- | --- |
| `host.getContext` | 返回游戏、语言、当前编辑器与已绑定文档的原生正文和版本。视图可使用 `editor.onChanged(listener, { objectKeys, localisationKeys })` 筛选变化。 |
| `host.updateDocument` | 更新宿主管理的当前文档草稿 |
| `host.requestSave` | 请求宿主通过当前编辑器的统一保存协调器保存；插件不能直接调用落盘目标 |
| `host.openDocument` | 在当前插件声明的编辑器范围内打开宿主文档会话 |
| `hoi4.decisions.listCategory` / `hoi4.decisions.cancelCategory` | 在绑定编辑器的资源范围内查询或取消查询决议分类 |
| `hoi4.decisions.create` | 打开决议对话框，将通过授权的修改暂存到同一草稿事务 |
| `host.previewCountries` | 在当前编辑器中读取国家显示名称和国旗缩略图 |
| `host.setSelection` | 将已由 Provider 注册的当前对象设为编辑器/Agent 活动目标 |
| `project.listFiles` | 每页最多 500 条授权路径，返回 `items` 和 `nextCursor`。API 2.0 支持 `scope: "effective"`。每项都有 `sourceLayer` 和 `writable`。 |
| `project.cancelList` | 取消正在进行的文件枚举 |
| `project.readText` | 默认读取当前工程的授权文本。`scope: "effective"` 读取生效来源。结果包含 `content`、`fingerprint`、`sourceLayer` 和 `writable`。已打开文档的工作正文另附原生 `document` 版本。 |
| `workspace.change.subscribe` | 订阅宿主统一变更流；请求的 glob 会与 manifest 的 `project.watch` 范围取交集 |
| `workspace.change.unsubscribe` | 移除工作区变更订阅 |
| `objectProvider.scan` | 在 Rust 后台分页执行声明式 Provider，每页最多 100 个文件 |
| `objectProvider.report` | 上报 UI Provider 已增量解析的对象；对象范围仍受 manifest glob 限制 |
| `project.readBinary` | 分块读取最大 64 MiB 的授权资源，分块上限 1 MiB。用 `nextOffset` 继续，`fingerprint` 对应整个资源。`scope: "effective"` 可读取继承来源。 |
| `hoi4.clausewitz.parse` | 使用宿主解析器解析候选文本 |
| `client.hoi4.localisation.readDisplay({locale, keys})` | 每次最多 256 个键。按指定语言查询，缺译时回退。结果包含原始 `value`、显示值 `resolvedValue` 和引用键 `dependencyKeys`。 |
| `client.hoi4.localisation.planWrite({locale, keys})` | 每个目标返回当前工程内的写入路径。同语言原文位于 `source`，没有对应原文时为 `null`。 |
| `hoi4.script.complete` | 请求 HOI4 脚本补全 |
| `widget.getContext`、`widget.submit`、`widget.cancel` | API 2.0 微件帧读取打开上下文、提议编辑器文本替换或取消。 |
| `hoi4.map.pickState`、`hoi4.map.pickProvince` | 读取结果的 `stateId`、`stateIds` 或 `provinceId`、`provinceIds`，取消返回 `null`。API 2.0 还支持州的 `mode: 'box'` 和省份的 `mode: 'path'`。 |
| `hoi4.source.inspect` | 请求光标语义检查 |
| `hoi4.source.diagnostics` | 请求文件级诊断 |
| `hoi4.catalog.query` | API 2.0 可按 `kind` 查询实体、州、精灵、脚本符号、变量等目录，每页最多 100 项。用 `nextCursor` 翻页。 |
| `draft.proposeText` | 预览并请求提交单文件草稿 |
| `draft.proposeBatch` | 一次审查最多 64 个实际目标文件。文本、二进制和一组 `{ kind: "localisation", entries: [{ key, value, relatedKey?, createOnly? }], expectedLocale? }` 可一起保存、撤销。词条最多 256 个，由宿主按工程语言和写入规则选择 YML。新键可随关联键归属，设置 `createOnly` 可防止覆盖已有键。 |
| 权限声明 | 本地存储需 `storage.kv`，图片编解码需 `media.image`，音频探测和转码需 `media.audio`。读取工程文件仍需对应文件权限。跨项目存储上限为每插件 16 MiB、全部插件 128 MiB。 |
| `media.decodeImage`、`media.encodeImage` | 解码获准访问的有效资源或会话 Blob，可编码 PNG、TGA、DDS 和 API 2.0 的 BMP。索引色 BMP 往返时传回原调色板和 `indicesBlobHandle`。生成的 `blobHandle` 可提交为二进制草稿。 |
| `storage.get/getMany/set/setMany/delete/list` | 按插件和工程保存 JSON 预设。每组最多 512 键、4 MiB，单值上限 256 KiB。 |
| `client.hoi4.gui.setPreview`、`onInteraction`、`updatePreviewViewModel` | 注册 `plugin-driven` GUI 预览，接收控件及列表行事件，通过预览 ID 提交下一份视图数据。 |
| `draft.proposeBinary` | 预览并请求提交最大 16 MiB 的二进制草稿 |
| `validator.report` | 向宿主提交最多 500 条匹配声明范围的诊断 |
| `exporter.produce` | 生成导出数据，并由用户选择工程外保存位置 |

项目文本、候选脚本和单个宿主文档会话当前限制为 2 MiB、2 MiB 和 8 MiB。超出限制时插件应使用分页、摘要或领域目录 RPC，而不是尝试传输整个大型工程。

读取时传入 `watch: true` 会替换当前 frame 关注的键。`client.hoi4.localisation.onChanged` 只通知受影响的关注键，别名引用的目标发生修改也会通知。用相同语言及 scope 重新读取这些键即可。通知不含文件正文或路径。

游戏预览与开局使用 `exact: true` 读取指定语言。插件可通过 `contributes.localisationReferences` 声明显示键，并根据自己支持的 Mod 脚本返回目标 YML 键。宿主优先使用同语言已有的目标词条（包括空文本），目标缺失时保留原键的查询结果。成功引用时结果中的 `key` 为请求键，`referenceKey` 为实际命中的 YML 键，且目标键包含在 `dependencyKeys` 中。普通编辑器的语言回退和 `planWrite` 始终以请求键的原文及写入归属为准。

用 `hoi4.source.inspect` 查询已授权的源码位置，用 `hoi4.script.explainFragment` 解释脚本片段。显示 API 2.0 决议或国家预览操作前，先用 `client.host.capabilities()` 检查当前编辑器的可用能力。

`workspace.change` 事件只包含 `subscriptionId`、单调递增的 `revision`、`origin`、`changedPaths`、`deletedPaths` 和 `overflow`，不包含文件内容。`overflow` 表示事件流存在缺口，插件应重新查询宿主权威状态；它不代表所有已打开文件都发生了修改。

### 8.2 大列表与后台读取

继续使用 API 2.0 的 Author Kit，从 `@xiadev/extension-sdk` 导入以下工具。为每个视图创建一个 `AbortController`，关闭视图或切换工程时调用 `abort()`。把信号传给视图工具，单次搜索或选择可以有自己的取消信号。销毁 RPC 客户端或卸载插件帧时，SDK 也会释放该客户端尚未完成的读取。

**虚拟列表和树。** 给滚动容器设置受限高度及纵向滚动。控件只挂载可见行及少量缓冲行，测量实际行高，并保留正在编辑的焦点行。为行使用稳定 ID，通过 `update(items)` 提交新数据。提供 `updateRow` 可在原节点上局部更新字段。行退场或行内容替换时，行的取消信号触发。

```js
import { mountXiapackVirtualList, mountXiapackVirtualTree } from "@xiadev/extension-sdk"

const lifetime = new AbortController()
function label(text) {
  const element = document.createElement("span")
  element.textContent = text
  return element
}
const list = mountXiapackVirtualList(resultsViewport, {
  key: row => row.id,
  renderRow: row => label(row.title),
  signal: lifetime.signal,
})
list.update(results)
const tree = mountXiapackVirtualTree(filesViewport, {
  key: node => node.path,
  items: roots,
  label: filesLabel,
  renderRow(node, { row, level }) {
    row.style.paddingInlineStart = `${(level - 1) * 16}px`
    return label(node.name)
  },
  onExpandedChange: (path, open) => { if (open) loadChildrenFor(path) },
  signal: lifetime.signal,
})
// 未加载子节点的分支可声明 hasChildren，取得子节点后用 tree.update(nextRoots) 更新。
// 指针控件调用 tree.setExpanded(path, open)，聚焦行可直接用方向键导航。
```

**分页表格。** 每次操作只请求一页，沿用宿主返回的 `nextCursor`。分页工具会取消过时查询、复用同一次分页请求，并保留最近 32 页的返回游标。通过 `onPage` 更新表格内容，工具栏与筛选框继续保留原节点。

```js
import { createXiapackPagedTable } from "@xiadev/extension-sdk"

const table = createXiapackPagedTable({
  signal: lifetime.signal,
  loadPage: ({ query, cursor, signal }) => client.project.listFiles({
    scope: query, limit: 50, cursor: cursor ?? undefined, signal,
  }),
  onPage: ({ items }) => patchTableBody(items),
})
await table.reset("effective")
// 分页控件调用 table.next() 和 table.previous()。
// 根据 table.hasNext 和 table.hasPrevious 更新控件的禁用状态。
```

**按需缩略图。** 编辑器提供 `supportsGfxSpritePreviews` 时，可通过 `hoi4.gfx.previewSprites` 读取原生缩略图。观察器每批最多请求 16 个不同的键，行离开视口缓冲区时释放图片数据。同一批的所有需求都离开后会取消该次请求。为缩略图预留固定尺寸。自定义读取器可以通过获准的 SDK 接口取得已有缩略图，并返回同样的图片数据 URL 映射。

```js
import { createXiapackThumbnailObserver } from "@xiadev/extension-sdk"

const thumbnails = createXiapackThumbnailObserver({
  root: resultsViewport,
  signal: lifetime.signal,
  async load(names, { signal }) {
    const result = await client.hoi4.gfx.previewSprites({ names: [...names], signal })
    return new Map(result?.sprites.map(({ name, dataUrl }) => [name, dataUrl]))
  },
  onError: showError,
})
// 在 renderRow 中创建图片后绑定行的生命周期。
const releaseImage = thumbnails.observe(image, spriteName)
rowSignal.addEventListener("abort", releaseImage, { once: true })
```

**合并读取与后台任务。** 使用 `createXiapackTaskQueue` 处理读取和投影工作。相同请求使用同一键，把作用域、路径、语言、已接受的修订号或来源指纹等会影响结果的输入纳入键中。每个调用方可单独取消等待，最后一个调用方离开后才取消实际读取。队列限制并发数与待处理数，短期记住失败，读取完成后释放成功结果。订阅使用 SDK 的订阅接口。工程级扫描由[后台对象 Provider](#62-后台对象-provider)处理，或用 `scheduler.onTask` 接收宿主调度的任务并适时执行 checkpoint。读取器需要传递取消信号，后台任务则需要主动到达检查点。

```js
import { createXiapackTaskQueue } from "@xiadev/extension-sdk"

const reads = createXiapackTaskQueue({ concurrency: 3, maxPending: 24, signal: lifetime.signal })
function readRow(file, sourceVersion, rowSignal) {
  const scope = "effective"
  const key = JSON.stringify([scope, file, sourceVersion])
  return reads.run(key, ({ signal }) => client.project.readText(file, { scope, signal }), { signal: rowSignal })
}
```

**增量源码和 AST。** 沿用本节上方的 `publishSource` 与 `binding.applySourceChanges` 应用宿主确认的源码变更。用 `documentAffectedObjectBindings(objects, change.affected ?? [], objectKind)` 按原生对象键匹配变更，包含重命名和删除。宿主提供 `effect.updatedDto.ast` 和 `effect.updatedDto.source` 时，用这两个字段局部更新对应对象。[权力平衡编辑器](../../examples/xiapack-bop-editor/src/bopSourceProjection.js)已有完整接法。各对象类型返回的 DTO 字段不同。缺少所需投影时，可用已经确认的源码，或通过 `project.readText` 补读一次当前选中文件。异步结果发布前检查 `isCurrent()`。草稿和写入继续走文档绑定和宿主审查入口。

宿主按资源类型控制预算。收到 `XIAPACK_RPC_BUSY` 或 `XIAPACK_RPC_COOLDOWN` 时暂停发起新读取，等视图真正需要结果再请求。`XIAPACK_RPC_PAUSED` 表示插件工作已暂停。`XIAPACK_RPC_TOO_LARGE` 表示需要缩小分页、请求体或预览范围。主动取消读取会得到 `AbortError`，部分本来就允许空值的读取会返回 `null`。底层可取消读取可将 `{ signal }` 作为 `client.call(method, params, options)` 的第三个参数。宿主可在相应的取消检查点停止工作。这些保护覆盖宿主 RPC 和主动配合取消的任务。沙箱中任意 JavaScript 仍与承载它的 WebView 共用 CPU 执行资源。

Windows 宿主只向已核实独占的 WebView2 渲染进程交付插件代码。宿主可以直接结束卡住的进程，关闭回调可能没有机会执行。请及时通过文档绑定提交输入，以宿主接收的修订为准。重新启动会创建新的沙箱，请从当前文档恢复视图，避免重放写入。详见[结束和重新启动插件](CUSTOMIZATION_SDK.zh-CN.md#结束和重新启动插件)。
