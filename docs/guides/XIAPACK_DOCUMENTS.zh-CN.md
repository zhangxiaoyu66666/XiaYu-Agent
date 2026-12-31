# XIAPACK 文档会话、发布和参考实现

[插件系统](XIAPACK_PLUGIN_SYSTEM.zh-CN.md) · [扩展贡献和宿主 RPC](XIAPACK_CONTRIBUTIONS.zh-CN.md)

## 9. 宿主管理的文档会话

文件编辑器不自行维护保存协议。调用 `host.updateDocument` 后，草稿进入宿主的项目隔离文档会话，并自动接入：

- 顶栏保存、全部保存与脏状态；
- 关闭标签页前确认；
- 撤销和重做；
- Agent 当前编辑器上下文；
- 项目切换隔离；
- 文件指纹冲突检查；
- 保存成功后的项目增量刷新。

工程会话的撤销与重做共用[事务历史](../contracts/WORKSPACE_PERSISTENCE_SDK.zh-CN.md#编辑事务与字段缓冲)。跨文件或 AI 批次各算一步，保存后保留历史。宿主通过 `document.changed` 向插件发送精确源码区间和受影响对象 DTO，普通撤销不重载全文。

XiPack 编辑器与已注册的结构化内置编辑器通过同一个编辑器 contribution 注册表发现。启动入口、标签页卸载、保存/撤销能力、Agent 适配器和编辑器命令共享同一生命周期。属于当前 XiPack 编辑器的命令由宿主放入顶栏；插件不应再为这些主要操作创建第二套编辑器工具栏。

API 2.0 的文件编辑器还必须声明保存配置，并由对应权限覆盖同一配置和文件范围：

```json
{
  "permissions": [{
    "capability": "project.persistence.propose",
    "patterns": ["common/bop/**/*.txt"],
    "profiles": ["hoi4.effective-text.v1"]
  }],
  "contributes": {
    "editors": [{
      "id": "com.example.bop.editor",
      "filePatterns": ["common/bop/**/*.txt"],
      "persistence": { "profile": "hoi4.effective-text.v1" }
    }]
  }
}
```

`hoi4.effective-text.v1` 由宿主解析有效资源来源：当前 Mod 已有文件时更新该文件；文件只来自父 Mod、DLC 或游戏时，校验来源层、根目录、环境快照和指纹，再在当前 Mod 创建同相对路径的遮蔽副本。父 Mod、DLC 和游戏文件始终只读。本地化条目使用宿主内部的 `hoi4.localisation-entries.v1`，键的目标统一见[本地化写入归属](../contracts/localisation-write-ownership.md)，不将 `replace/99_*` 扩散到已有当前 Mod 键或普通脚本文件。

插件通常只更新草稿；保存按钮由宿主顶栏提供。如确需在插件交互完成后请求保存，只调用公开 SDK：

```js
const stopReceipts = client.persistence.onReceipt(handleReceipt)
await binding.flush()
await client.persistence.requestSave()
// 编辑器卸载时调用 stopReceipts()。
```

在编辑器挂载时订阅保存回执。第 8 节的绑定按文档版本发布输入，`flush()` 等待已提交的编辑。保存请求由宿主审查执行，视图从保存回执和绑定的 `savedRevision`、`dirty` 更新状态。[保存协议](../contracts/WORKSPACE_PERSISTENCE_SDK.zh-CN.md)

编辑器可以在清单中声明 Agent 配置。

```json
{
  "agent": {
    "profile": "script",
    "contentMode": "text",
    "operationTypes": ["editor.document.update"]
  }
}
```

它只决定 Agent 上下文类型和允许的编辑操作，不会给插件增加文件系统权限。

## 10. 草稿与提交

单文件写入链路：

```text
插件生成文本
  → Manifest persistence profile 与 project.persistence.propose 权限复检
  → 宿主统一保存协调器（校验、并发、脏状态和生命周期追踪）
  → 目标路径与 expectedFingerprint 检查
  → Clausewitz 文件重新解析
  → 生成 diff 与 previewToken
  → 宿主显示确认
  → 再次检查指纹和 previewToken
  → 工程外备份
  → 原子替换
  → 通知项目索引增量刷新
```

对 `.txt`、`.gui` 和 `.gfx` 候选内容，宿主会在预览和提交前使用统一 Clausewitz 解析器校验。插件不能用自带解析结果绕过宿主验证。

若文件命中已授权的 `hoi4Dialects` 且 `validationMode` 为 `structural`，上述完整 AST 校验会改为宿主结构安全校验。这是为宿主尚未识别的未来 Clausewitz 写法保留的兼容通道，不等于跳过校验，也不会改变草稿事务的其他门禁。

批量草稿最多包含 64 个不重复目标。宿主先生成整体预览；提交过程中任一写入失败时，会按已记录的原内容回滚本次已写文件。批量支持不意味着插件拥有任意目录权限，每个目标仍独立执行 capability 和 glob 校验。

## 11. Source Intelligence 租约

`hoi4.source.inspect`、`hoi4.source.diagnostics` 和 `hoi4.catalog.query` 使用宿主签发的项目租约：

- 租约绑定插件 ID、版本、项目身份和 environment snapshot；
- 空闲 15 分钟过期；
- 项目切换、快照变化、插件停用或删除时撤销；
- 租约 ID 只由宿主代理使用，不暴露给插件 UI；
- 全局并发上限为 6，每个插件并发上限为 2；
- 请求具有超时、响应大小限制、速率限制和取消；
- 审计只记录插件、RPC、项目/快照 ID、耗时、数量和稳定结果码，不记录查询文本与文件内容；
- 审计保留期为 30 天，可由用户导出或清除。

| RPC | 速率 | Burst | 超时 | 最大响应 |
| --- | ---: | ---: | ---: | ---: |
| `hoi4.source.inspect` | 60 次/分钟 | 10 | 3 秒 | 256 KiB |
| `hoi4.source.diagnostics` | 10 次/分钟 | 2 | 10 秒 | 512 KiB / 200 项 |
| `hoi4.catalog.query` | 30 次/分钟 | 5 | 5 秒 | 512 KiB / 100 项 |

## 12. 安装、启用、更新与删除

### 安装

1. 用户在设置中选择本地 `.xiapack`，或在 Windows 文件资源管理器中双击该文件。
2. 宿主校验包结构、版本范围、完整性和签名策略；
3. 通过 staging 原子安装并写入 SQLite 注册表；
4. 新插件保持“已安装、未启用”；
5. 设置页展示发布者、许可证、签名状态和逐项权限；
6. 用户确认后才能启用。

Windows 安装器为 `.xiapack`、主题包 `.xiadev-theme`、桌宠包 `.xiadevpet` 和语言包 `.xiadev-language-pack` 注册打开方式。若已有默认程序，可用“打开方式”选择夏语智能体。普通 `.zip` 和作者草稿仍从应用内导入。

双击会启动夏语或把文件交给已运行的主窗口。安装器先显示图标、名称、版本、发布者和安装进度。核对后点 **安装**。新主题、桌宠和语言包加入各自列表，保留当前选择。含场景或样式表的本地主题仍需确认。

- 未加密的侧载包无需登录。安装器隐藏售价和购买按钮，提示发布者未经验证、文件可能含病毒以及加载失败的风险。请只安装来源可信的包。
- 对加密包，夏语按文件摘要查询授权。未授权时安装按钮不可用。确认售价后点击 **购买** 会直接扣除对应数量的梅芙券。免费作品点击 **领取**。授权生效后即可点 **安装**。余额不足、报价变化或无法核实作品时不会按旧报价扣券。

### 打包与送审

在 **设置 → 扩展** 或互助会的发布页打开打包器，选择作品类别和源文件。选择 **仅打包** 可保存本地文件。离线加密草稿可在登录后用 **使用离线加密草稿** 打开。

登录后选择 **打包并送审**，填写作品描述，核对发布账号和审核服务，确认发布协议和审核授权。打包器会自动签名、加密并上传审核材料。上传中断时，保留窗口并点 **重试上传** 即可复用本次打包结果。

看到 **已送审** 后，在 **互助会 → 我的作品** 查看进度，核验完成后补齐上架资料。自行分发时只分享这次生成的 `.xiapack`，并填写对应的 HTTPS 下载链接。官方分发的作品由打包器一并上传成品。管理员作出最终决定。

### 作品图标

在夏语智能体打包器中点击 **选择图标**，选择不超过 4 MiB 的 PNG、JPEG 或 WebP。夏语保留图片比例，生成最长边不超过 80 像素的 PNG，随包保存。加密包在解锁前也能看到这张图。选择图标旁的关闭按钮可恢复默认。

安装器优先显示随包保存的图标。未选图时，普通插件可使用完整性清单中的 `icon.png` 或 `ui/icon.png`，桌宠可使用清单声明的预览图。没有可用图片时显示内置分类图标。文件资源管理器按扩展名显示类型图标。

### 更新

当前更新方式仍是用户选择本地新包。更新必须：

- 与已安装插件使用相同 ID；
- 新版本严格高于当前 SemVer；
- 通过完整安装校验；
- 原子替换同 ID 的旧版本。

如果权限声明完全不变，已启用状态可以保留；权限新增、减少或调整 glob 后，新版本会停用并要求重新确认。更新失败时旧包和注册表会回滚。

### 停用与删除

停用会撤销领域租约并移除运行时 contributions。删除会先把包移动到临时回收区，再在 SQLite 事务中删除记录；任一步骤失败都会尝试恢复原包。

## 13. 当前已实现边界

### 顶栏扩展菜单

顶栏「扩展」汇集当前工程可用的扩展、关联编辑器和工程工具。在扩展的「…」中可以选择当前编辑区域的工程默认实现，也可以只启用或停用当前文件所在来源层的面板。「管理扩展」直达安装和授权页面。插件无需在编辑区重复添加这些管理控件。

宿主先检查工程兼容性和已有授权。在兼容工程内，声明了 `modSupport` 且没有声明 `vanilla: true` 的扩展打开游戏本体文件时默认不挂载文件面板。用户可以手动打开。这个选择只在当前工程会话内对相应的文件、来源层和扩展版本有效。它不改变工程默认实现，也不授予新的读写权限。面板的打开和关闭不创建覆盖文件。使用 `hoi4.effective-text.v1` 时，编辑继承来源会进入当前工程草稿，保存仍需用户确认。

### 工程工具、GUI 预览与解析后端

API 2.0 的 `project.listFiles`、`project.readText` 和 `project.readBinary` 接受 `scope: "effective"`。宿主按工程的实际覆盖顺序及 `replace_path` 选择来源，返回 `sourceLayer` 和 `writable`。若批量草稿的同路径目标只存在于父层，宿主返回 `XIAPACK_DRAFT_INHERITED_PROMOTION_REQUIRED`。先通过宿主的来源校验流程建立当前工程副本，再以副本的指纹发起草稿审查。

在 `contributes.commands[].placements` 声明 `toolsMenu` 或 `projectTreeContext`，可将独立命令加入工具菜单或已授权文件的项目树菜单。从这两个位置启动的 API 2.0 命令可以读取获准的工程文件、转换图像、访问本工程的插件预设，并通过 `client.draft.proposeBatch({ files })` 提交混合草稿。宿主在用户审查期间暂停命令计时，切换工程会关闭审查并取消命令。插件驱动的 GUI 用 `client.hoi4.gui.onInteraction` 接收控件及行号，再用 `updatePreviewViewModel` 更新对应预览。

API 2.0 插件还可以在清单顶层 `backend` 指定 Wasm 模块，提供解析、悬停说明、补全、诊断或动态字段。完整的纹理转码命令、权限清单、Wasm 接口和偏移单位见 [SDK 的 API 2.0 说明](XIAPACK_BACKENDS.md)。

API 2.0 插件可以在 `contributes.implementations` 声明 `kind: "parser"`，将 `target` 设为 `hoi4.clausewitz`，通过 `implementation` 指定 Wasm 模块。`filePatterns` 和 `project.read` 权限都需要覆盖文件的工程相对路径。游戏预览会按条件、效果及其引用的脚本定义各自所在的文件选解析器，支持 `common/scripted_triggers`、`common/scripted_effects` 和 `common/scripted_localisation` 下的 `.txt` 文件。

插件也可用 `kind: "script"` 提供单个动态文本定义。`target` 使用 `hoi4.scripted_localisation.<小写名称>`，资产内容为一条 `defined_text`。宿主按预览国家和日期求值，历史数据不足时使用默认分支，缺少默认分支时显示原脚本键。Wasm ABI、AST 字节范围和单定义贡献的完整写法见 [XIAPACK SDK](XIAPACK_IMPLEMENTATIONS.md)。

#### 根据脚本补全游戏显示中的 YML 引用

为解析 `on_actions` 等脚本中约定的本地化键，插件可使用以下 API 2.0 清单片段（完整示例见[后端指南](XIAPACK_BACKENDS.md#resolve-game-display-keys-from-source)）。

```json
{
  "games": ["hoi4"],
  "permissions": [
    { "capability": "hoi4.localisation.read" },
    { "capability": "project.read", "patterns": ["common/on_actions/example_opening.txt"] }
  ],
  "backend": { "module": "backend/text.wasm", "exports": ["resolveLocalisation"] },
  "contributes": {
    "localisationReferences": [{
      "id": "dev.example.opening-text.headlines",
      "keys": ["EXAMPLE_HEADLINE", "EXAMPLE_HEADLINE_TOOLTIP"]
    }]
  }
}
```

贡献和导出必须同时声明。每个插件最多 64 项贡献，ID 使用本插件命名空间且忽略 ASCII 大小写去重。每项可声明 1–128 个区分大小写的唯一键，每键 1–256 字符，不得包含空白、控制字符及 `$`、`[`、`]`。所有活跃插件的贡献总上限为 256 项。

Wasm 导出 `xia_resolve_localisation` 接收标准 JSON ABI 的请求 `{ "schema": "xia.localisation.references.v1", "id": "dev.example.opening-text.headlines", "locale": "l_english", "keys": ["EXAMPLE_HEADLINE"] }`。传给插件的键是贡献键与本次精确查询键的交集，即使请求键已存在原文也会调用。插件仅可调用 `xia_host_read_effective_text`，如传入 `{"file":"common/on_actions/example_opening.txt"}` 并读取返回的 `ok.content`；文件必须匹配权限。插件按约定解析有效脚本，无需执行任意游戏脚本，也无法在该调用中递归查询本地化。

若脚本明确选中了议会版标题，插件返回 `{"references":[{"key":"EXAMPLE_HEADLINE","targetKey":"EXAMPLE_HEADLINE_COUNCIL"}]}`。宿主从同语言的真实 YML 读取目标。目标词条（包括空文本）优先于原词条；目标缺译、不同插件给出冲突目标或无法确认引用时保留原查询结果。此类引用只跳转一次。成功命中的结果包含 `referenceKey`，目标键包含在 `dependencyKeys` 中，适用于开局、各游戏预览和 SDK 的单次、批量精确读取。写入归属与普通本地化编辑器不进行此重定向。

### 已实现

- 本地安装、启用、停用、更新和删除；
- Manifest、宿主版本、文件完整性与 Ed25519 签名策略；
- SQLite 单一注册表和同 ID 单活跃版本；
- 沙箱 UI、独立 CSP 和实例代际校验；
- 对象、编辑器、命令、验证器和导出器 contributions；
- 纯清单 HOI4 trigger、effect 补全模板和多语言别名；
- 受权限和文件范围约束的 HOI4 方言校验 contributions；
- 权限范围内的文件读取、AST、本地化、补全和 Source Intelligence；
- 宿主管理的草稿、顶栏保存、撤销重做和 Agent 编辑适配；
- 单文件与批量预览、确认、备份、原子提交和回滚；
- BOP 可视化编辑器参考实现。

### 尚未作为公开能力提供

- 插件市场、远程仓库和自动更新源；
- 平台发布者身份认证、密钥撤销和信任目录；
- 通用 Wasm 后台任务和第三方后台运行时。`entrypoints.worker` 由宿主调度，原生 Wasm 接口支持声明的解析、语义查询和字段编辑计划；
- 原生二进制、DLL、Shell 和任意进程能力；
- 插件自己的网络访问；
- 崩溃配额与自动隔离区；
- 公开 npm 包发布和进程外 Sidecar 执行。

这些能力不会通过放宽沙箱临时实现。新增接口必须继续经过 Manifest、权限 Broker、资源限制和宿主提交边界。

## 14. 参考实现

当前参考插件是 HOI4 BOP（Balance of Power）可视化编辑器。它验证了以下端到端链路：

- `common/bop/**/*.txt` 文件发现与直接打开；
- 宿主 Clausewitz AST 与候选文本重解析；
- 多 BOP、side 和 range 可视化；
- effect、modifier 与本地化查询；
- 源码保留式字段和块修改；
- 宿主管理的 AI 文档草稿；
- 指纹冲突、diff、确认、备份和原子保存。

参考插件不导入夏语核心模块，也不自行实现 Clausewitz 解析器；它只依赖公开 RPC 形状。这是 XIAPACK 的兼容性基线。

### AI 模式的国家内容文件

文件编辑器可以在 `contributes.editors[]` 中显式声明 `countryContent`：

```json
{
  "id": "custom.editor",
  "fileOpenMode": "replace",
  "filePatterns": ["common/custom/**/*.txt"],
  "countryContent": {
    "type": "custom_content",
    "directory": "common/custom",
    "extension": "txt",
    "initialContent": "custom = {}\n"
  }
}
```

AI 模式的“+”菜单会为该编辑器显示“新建”“打开文件管理器”“编辑 TAG（国名）内容”。文件名为 `#xiayu_agent_CHI_custom_content.txt`；宿主通过现有文件索引定位，缺少标记文件时国家内容操作禁用。新建内容进入同一个文档草稿、预览和保存流程，已有文件不会被初始模板覆盖。打开文件后，`host.getContext().countryContent` 提供绑定文件的 `tag`、`type`、`extension` 和 `file`。

绑定内容使用共用本地化写入接口新建 YML 时，默认命名为 `localisation/simp_chinese/xiayu_agent_CHI_l_simp_chinese.yml`。TAG 来自绑定源文件，语言取实际写入语言；显式指定的文件和已有本地化归属优先，专业模式及独立 YML 编辑器保持原规则。

`type` 使用小写英文字母、数字和下划线；`directory` 必须是工程内相对目录。该能力要求声明 `filePatterns`，不支持 `augment` 编辑器，不授予额外文件权限。没有声明的插件保持原有行为，专业模式保持原有菜单和文件流程。内置特质使用 `#xiayu_agent_CHI_trait.txt`，OOB 使用 `#xiayu_agent_CHI_oob.txt` 并同步国家历史中的 OOB 引用。地图、电台、国家历史、意识形态、剧本、独立 YML、GFX 和科技树等内置编辑器不使用 TAG 文件绑定。

## 在开局中选择对象和编辑步骤

在 `contributes.implementations` 中声明入口。下例引用插件已注册的编辑器 `example.details`。点击民族精神时，插件收到本次选择的标识，按 ID 查询一条数据，决定弹出哪个窗口和其中的按钮行为。需要 `hoi4.catalog.query` 与覆盖目标对象文件、窗口文件的 `project.read`。示例窗口、文本控件和按钮由工程提供。请处理调用错误并在视图卸载时调用返回的取消订阅函数。

```json
{
  "id": "inspect-effect",
  "kind": "scene",
  "target": "example.opening.details",
  "implementation": "example.details",
  "routes": [{ "mechanism": "spirit" }],
  "opening": { "scope": "country", "presentation": "popup", "driver": true }
}
```

```js
async function openDetails(client) {
  const { tag, selection } = await client.editor.previewContext()
  if (!selection?.id) return client.hoi4.gui.setPreview(null)
  const { items } = await client.hoi4.catalog.query({
    kind: 'idea', initialIds: [selection.id], limit: 1
  })
  const idea = items.find(item => item.id === selection.id)
  if (!idea) return client.hoi4.gui.setPreview(null)
  const view = text => ({ controls: { title: { text } } })
  const { previewId } = await client.hoi4.gui.setPreview({
    file: 'interface/details.gui', window: 'details',
    mode: 'plugin-driven', viewModel: view(idea.title)
  })
  return client.hoi4.gui.onInteraction(async event => {
    if (event.control === 'show_tag') {
      await client.hoi4.gui.updatePreviewViewModel({ targetId: previewId, viewModel: view(tag) })
    }
  })
}
```

**在预览里直接改字**

在 `plugin-driven` 预览中，为自己的文字控件提供 `text` 和 `editableText: true`。用户可直接点文字输入。为提示提供 `tooltip` 和 `editableTooltip: true`，用户悬停五秒固定提示后可点正文输入。两个开关默认关闭，各自需要同一份控件数据中的字符串。

按 Enter 换行，按 Ctrl+Enter 或点击 ✓ 提交。离开编辑框仍会提交，按 Esc 可取消。中文输入法选词期间不提交。提交前，Ctrl+Z 撤销当前输入，Ctrl+Y 或 Ctrl+Shift+Z 重做。顶栏的撤销和重做也作用于当前输入。只有提交后插件才会收到修改事件。

提示正文支持原位富文本编辑。选中文字后右键可改色、插入图标或清除格式，Shift+Enter 换行。`field === 'tooltip'` 时，`value` 是保留 HOI4 格式标记与换行的字符串，例如 `'§Y港口§!\n容量'`。将它作为 `tooltip` 字符串传回预览即可，无需转换成 HTML。

宿主通过 `onInteraction` 将 `text_edit` 发送给声明预览的插件。事件携带 `field`、`value`、`previewId`、`layerIndex` 和 `control`，列表行还会带上 `listId` 与从零开始的 `rowIndex`。插件校验新值后，使用整份当前图层数据更新预览。以下示例假设 `previewId`、`viewModel` 和 `client` 已由插件持有，`caption` 是该窗口内唯一的文字控件。

```js
viewModel.controls.caption = {
  text: 'Harbor', editableText: true,
  tooltip: 'Port capacity', editableTooltip: true,
}
await client.hoi4.gui.updatePreviewViewModel({ targetId: previewId, viewModel })
const unsubscribe = client.hoi4.gui.onInteraction(async event => {
  if (event.event !== 'text_edit' || event.previewId !== previewId ||
      event.layerIndex !== 0 || event.control !== 'caption' || event.listId !== undefined) return
  if (!event.value.trim()) return
  viewModel.controls.caption[event.field] = event.value
  await client.hoi4.gui.updatePreviewViewModel({ targetId: previewId, viewModel })
})
```

发布预览只更新界面。需要持久化时，由插件通过已获授权的草稿接口提交修改，交由用户审查保存。此事件不提供工程源文件、宿主本地化权限或额外的写入权限。

- 同一条 `routes` 内各字段同时满足，多条路线任选其一。可按 `mechanism` 匹配绑定类型或字段路径，也可用 `file` 与 `window`、`script` 与 `id` 选择 GUI 或脚本，再用 `control` 限定控件。右键保留来源菜单。未接管的控件沿用当前编辑流程。
- 省略 `action` 和 `target` 时打开当前实现。使用 `editor` 指向本包独立或替换编辑器的 ID，使用 `scene` 或 `section` 指向同包实现的 ID。内置入口使用 `builtin`，目标见 Schema 的 `openingBuiltin`。按需提供 `field`、`objectId`。例如 `country-history` 可以指定 `politics`，`gui-source` 可以指定 `script`。
- `trigger` 默认为 `click`。`doubleClick` 和 `contextMenu` 保留左键浏览。命中多条实现时优先使用已选实现，否则让用户选择。插件可从 `(await client.editor.context()).opening?.selection` 读取 `control`、`window`、`instanceId`、`sourceText` 与 `dynamicRow`。行包括 `index`、可用的 `key`、`listName` 及安全整数 `value`。列表排序会改变行号，缺少数值时不可据此推断对象 ID。
- `editor-section` 默认 `mode: "augment"`。`replace` 在视图就绪后停用对应内置区域。失败、层禁用或临时切回会恢复内置区域。临时切换不改工程偏好。使用 `scene` 目标 `hoi4.preview.decision` 等可用 `opening.gui` 替换整页。用户可关闭自动弹窗并继续手动进入。
- `canvas` 按可读取的游戏 GUI 文件、窗口名和控件名匹配。可声明 `visible`、`controls` 和限定到脚本与窗口的初始状态。禁止插入 HTML 或样式。以下片段需放进已有实现，声明两份文件的 `project.read` 和目标编辑器。

```json
{
  "routes": [
    { "file": "interface/advisor.gui", "window": "council", "control": "row", "trigger": "contextMenu", "action": "editor", "target": "dev.example.rules" },
    { "file": "interface/advisor.gui", "window": "council", "control": "title", "trigger": "doubleClick", "action": "builtin", "target": "localisation" }
  ],
  "canvas": [{
    "file": "interface/advisor.gui", "window": "council",
    "controls": { "old_tab": false },
    "runtime": { "scriptedGui": { "file": "common/scripted_guis/council.txt", "id": "council" },
      "state": { "flags": { "ready": true }, "variables": { "page": 1 } } }
  }]
}
```

- 使用 `client.editor.previewContext<XiapackOpeningContext>()` 取得场景、日期、TAG、DLC、来源层和可选的 `selection`。菜单直接打开时可以没有选中对象。查询结果的 `sourceFile` 可交给 `client.project.readText({file: item.sourceFile, scope: 'effective'})`，按需调用 `project.projectBlocks`。相应权限、持久化配置、草稿版本和保存审查仍然生效。
- 在进入国家或剧本时展示已知窗口，可设置 `opening.autoOpen` 与 `opening.gui`。指定 `file`、`window` 或最多八层 `layers`，按需指定父窗口和 `runtime.scriptedGui`、`runtime.state`、`runtime.start`。脚本及所有图层均须可读。初始 flags、variables、arrays 及打开顺序由插件给出。选择 `presentation: "page"` 可作为页面打开。运行中的驱动用 `setPreview(null)` 结束当前步骤。
- `opening.scope` 选 `country` 或 `bookmark`。后者的上下文还包括阶段、剧本标识与序号、已选国家的 `countryKey`。要直接编辑当前文档，用 `kind: "editor-section"` 配合 `hoi4.bookmark.opening` 或清单槽位目录中的五个国家历史槽位。通过 `editor.context()` 获取文档并绑定输入边界。选择文件和资源层依照当前工作区，原版来源可由用户手动启用。

### 媒体投递、动画条带与地图编辑

`examples/xiapack-motion-atlas` 演示独立编辑器、省份检查器、地图笔刷和框选。

* 独立编辑器或声明了 `builtin` 的 `fileOpenMode: "augment"` 编辑器可设置 `mediaReceiver: true` 并申请 `host.localFile.import`。先订阅 `media.onHandoff`，启动和收到通知时均调用 `media.takeHandoff()`。仅选中的可见编辑器能按顺序一次性领取已确认图片。未用的句柄应及时释放。
* 可见视图申请 `ai.image.generate` 后，调用 `client.ai.generateImage({prompt, n: 2, aspect: "3:4", signal})`。分别处理 `notConfigured`、`cancelled` 和 `approved`。宿主在发送提示词前和交付所选结果前分别征求同意。每次 1 至 4 张，每个生成器同时执行 1 次，每分钟最多启动 4 次。
* 模板模式的 `selectedFiles` 按顺序接收至多 128 个文件，合计上限 32 MiB。单个 GIF、动态 WebP、APNG、MP4 或 WebM 可按时间采样。给 156 × 210 的输出添加 `animation: {frameCount: 90, fps: 15, overlayStep: [0,7]}`。可设 `startMs`、`endMs`、`pan`、`zoom`、`flipX`、`flipY`。输入帧与样式各自循环。条带边长至多 16384，解码像素受 64 MiB 预算约束。DDS 支持 `r5g6b5` 和 `a1r5g5b5`。用 `media.transcodeAudio` 将 MP3、FLAC、M4A、WAV、Ogg 或本地视频音轨转为 44100 Hz Vorbis 或 PCM WAV。
* 原生对象面板使用 `client.role === 'builtin'`。仅当前可见、已绑定有效对象的实例能原地收图或调用 `ai.generateImage`。切换目标或工程后须重新选择。
* `overlayStep` 为每帧精确移动的像素数，负值反向。要无缝循环，横纵位移分别乘以帧数后必须能被单帧宽高整除。90 帧、210 像素高的纵向步长 7 恰好滚动 3 圈，步长 1 会在循环时跳回起点。
* GFX 注册支持 `frameAnimatedSpriteType`、`maskedShieldType`、`corneredTileSpriteType`。重名默认报错，显式指定 `onExisting: "replace"` 可更新唯一匹配项。用一次 `draft.stageBatch` 暂存贴图、注册、脚本与本地化，通过工作区审查和保存。
* `mapModes[].editTool` 支持 `click`、`brush` 和 `rectangle`。订阅 `hoi4.map.onEdit`，按修订过滤过期的 `provinceIds`、`stateIds` 和 `modifierKeys`。在最后一包 `publishColors` 提交互不重叠的 `groups`，包含标识、名称、颜色和成员。省份检查器使用 `province` 对象类型，按读取授权获得州、战略区域与胜利点信息。新增的结构化对象还包括 `trait`、`ideology`、`dynamic-modifier`、`mio`、`unit-naming` 和 `gfx`。

## 用历史快照提供预览值

在 `contributes.runtimeEvaluators` 中用 `readHistory` 声明需要读取的支持率、执政党、点子、旗标或拥有地区摘要。
`writeVariables` 最多声明 32 个数值，`writeArrays` 最多声明 8 个数组。数组元素可用数值或文本标识，合计最多 1,024 项。
页面请求已声明的值时，宿主调用 `xia_evaluate_runtime`。插件须在 4 KiB 内按传入的小写名称返回全部声明结果。
发生争用的值、越界结果与超时结果保持未确定。停用或卸载插件后，预览不再使用该插件的结果。
详见 [Wasm 请求与响应示例](XIAPACK_BACKENDS.md#supply-preview-arrays-and-numeric-variables)。

## 指定预览国策树和分支旗标

在同一历史求值器中声明 `"loadedFocusTree": true` 和 `"writeFlags": ["join","exit"]`，可提供一棵树和最多 64 个国家旗标。只读取 `readHistory` 声明的历史字段。历史指定的 `load_focus_tree` 优先，其次采用插件指定的有效树，未指定时按公开选树权重判断。宿主不会通过运行开局事件来推断分支。

```json
{"loadedFocusTree":"alternate_tree","flags":{"join":true,"exit":false}}
```

树 ID 限 1 到 128 个 ASCII 字母、数字、点、连字符或下划线，也可传 `null` 放弃指定。旗标用声明中的小写名称逐项返回，值为布尔量或代表未知的 `null`。输出不合规时整份响应作废，多个插件争用的字段保持未知。结果只影响当前国家的预览。
