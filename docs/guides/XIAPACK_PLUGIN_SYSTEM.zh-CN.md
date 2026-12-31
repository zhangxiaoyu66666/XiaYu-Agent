# XIAPACK 插件系统

[English](XIAPACK_PLUGIN_SYSTEM.md) · [下载作者工具包](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip) · [制作第一个插件](CUSTOMIZATION_SDK.zh-CN.md#最小示例的效果与完整文件)

只写清单可从[脚本补全](../../examples/xiapack-script-completions/README.md)或[只读模型工具](../../examples/xiapack-agent-tools/README.md)开始。需要交互界面时，可参考 [CSV 工作台](../../examples/xiapack-api-2-workbench/README.md)和[源码内联工具](../../examples/xiapack-inline-tools/README.md)。

- [扩展贡献、内联工具和宿主 RPC](XIAPACK_CONTRIBUTIONS.zh-CN.md)
- [文档会话、草稿、发布和参考实现](XIAPACK_DOCUMENTS.zh-CN.md)

## 工作区资源限制

API 2.0 每个工程最多启用 128 个插件。运行总量为 32 MiB 清单、12 个内置面板、128 个静态字段（含校验规则绑定）、8 个动态字段提供方、128 项后台任务、2,048 条脚本补全和 64 个校验器。权威数值见 `packages/xiapack-sdk/schemas/xiapack/runtime-limits.json`。字段控件每页 24 个。
清单中每类贡献都有总量限制。普通命令 256 条，内联工具 10,000 条，编辑器合计 128，图像和文本模板各 128，地图模式和审计器各 32，服务提供方 64。脚本补全按展开后的条数计费。实现声明和对象提供方也单独计费。

设置的扩展性能页提供自动、低、中、高四种选择，覆盖主题、桌宠和插件。自动档在内存超过 16 GiB 且单卡专用显存至少 4 GiB 时选择高档，在内存超过 8 GiB 且显存至少 2 GiB 时选择中档，其余为低档。内存压力可暂时降低生效档位。低、中、高档的窗口 RPC 并发分别为 12、16、24，原生并发为 6、8、12，排队为 96、128、192，常规传输预算为 128、192、256 MiB。每个插件仍单独限流。

沙盒禁止 Worker 和嵌套子帧。哈希路由可继续使用。WebView2 检测子帧创建，并在停用前复核进程独占归属。共享 GPU 承压持续 8 秒时，宿主降低动画频率，按窗口短时采集 Chromium 的 GPU 服务任务，用渲染进程 ID、任务耗时和通道内存与系统计数器交叉核对。多个插件可同时计入负载。这条追踪路径要求每个站点在 15 秒内两次取得一致证据，并重新核实归属后才会停用。采样不完整时保留已测出的工作量。单纯缺测不能证明某个站点超限，也不会延长证据有效期。共享 GPU 进程始终保留。该机制无法精确限制物理显存或识别所有着色器负载。

即使另一客户端正在追踪，支持计时查询的 WebGL 1 和 2 仍可提供独立的绘制耗时。宿主只接收已准入帧的异步测量，连续三段负载达到阈值且原生采样仍指向同一繁忙 GPU 进程时，交由原有资源监控复核站点和独占进程。计时失效、上下文丢失和应用自己的活跃查询不会作为超限证据。没有可靠归因时继续降频。不会结束别人的追踪会话。

Windows 启动时按 F8 可临时暂停外部扩展。发生异常后，从主窗口或设置打开崩溃定位与日志。记录包含包标识、命令或编辑器标识、WASM 导出名、窗口、帧与时间。错误帧与当时活跃的其他帧分别标识。重复动图检查也覆盖遮罩、边框图像、生成内容、列表标记及伪元素。同一图片从旧节点移走后可在新节点使用。


每个工程按游戏、Mod 和用户开关筛选插件。第 129 个插件返回 `XIAPACK_PROJECT_LIMIT`，超出功能总量返回 `XIAPACK_ACTIVE_BUDGET_EXCEEDED`。已有声明超过限额时，宿主依安装时间、ID 和版本检查整包。超额包在设置里标为暂停，不能直接调用，也不会扣掉剩余容量。停用或卸载其他包后重新计算。

尽量共用项目订阅。每个插件最多 16 个，每个运行环境最多 128 个。超过 512 条路径或通知积压时会收到 `overflow: true`，请在授权范围内重新查询。后台任务按插件轮转。共享 RPC 繁忙时请有限重试并响应取消。隐藏面板仍受原生资源监控。宿主在作者脚本运行前建立私有心跳通道。持续 15 秒超过一个逻辑核的 80% 会触发保护，自定义 CPU 上限不能取消这条保护。

选择组件、制作和安装的完整流程见[自定义组件与 SDK 总说明](CUSTOMIZATION_SDK.zh-CN.md)。

插件特殊写入目标的声明方式见[宿主资源写入规则](../contracts/RESOURCE_WRITE_POLICIES.md)。

XIAPACK 是夏语智能体的第三方功能扩展格式。插件以 `.xiapack` 包安装，可以贡献文件识别、对象类型、GUI 编辑器、命令、诊断器和导出器，但不能直接进入主 WebView，也不能绕过宿主访问磁盘或提交 Mod 修改。

编辑器全局边界审查和未来语法适配流程见 [EDITOR_EXTENSIBILITY_AUDIT.md](../reports/editors/EDITOR_EXTENSIBILITY_AUDIT.md)。

| 项目 | 当前值 |
| --- | --- |
| 包扩展名 | `.xiapack` |
| Manifest schema | `xia.extension.package.v1` |
| Host API | `2.0` |
| UI runtime | 沙箱 iframe + `postMessage` RPC |
| 安装来源 | 用户选择的本地包 |
| 平台状态 | 应用处于内测，API 2.0 契约已封板 |

[XIAPACK SDK](../../packages/xiapack-sdk/) 采用 [MIT 许可证](../../packages/xiapack-sdk/LICENSE)。[插件清单规范](../../packages/xiapack-sdk/schemas/xiapack/manifest.schema.json)、[SDK 源码](../../packages/xiapack-sdk/src/index.js)和[参考插件](../../examples/xiapack-bop-editor/)定义了现有接入方式。

### 使用 API 2.0 开发

工具包已附带 `@xiadev/extension-sdk` 2.0.2。当前宿主使用 `apiVersion: "2.0"`。`version` 是插件自身的版本，`host.minVersion` 填实测兼容的最低应用版本。需要限制上限时再写 `host.maxVersionExclusive`。在本地[校验和打包](../../packages/xiapack-sdk/README.md#api-20-authoring)后，从设置中安装。API 2.0 不支持进程外 Sidecar。

可见面板可使用宿主选择窗，命令和任务通过宿主取得运行令牌。用 `draft.proposeBatch` 发起保存审查，或用 `draft.stageBatch` 暂存。

### 只读模型工具

用 `contributes.agentTools` 为闲聊（`casual`）、工作台（`workbench`）或两者注册工具。每次调用都会核对启用状态、游戏、会话、权限和输入格式。声明式 HOI4 查询使用同包的 `objectProvider` 和限定路径的 `project.read`。需要自定义计算时可声明 Wasm 的 `agentTool` 导出。详见[清单、调用和返回限制](../../packages/xiapack-sdk/README.md#read-only-agent-tools)。

**HOI4 能力**。声明 `games: ["hoi4"]` 及实际使用的权限。`hoi4.knowledge.read` 提供知识条目和脚本片段解释，`hoi4.catalog.query` 支持分页检索符号，并对工程数据应用 `project.read`。实体和地图选择器共用宿主控件，包括框选州与相邻省份路径。地图覆盖层需要 `hoi4.map.overlay` 和相应范围的 `project.read`。内置编辑器的对象面板可通过 `client.host.capabilities()` 查询当前可用能力，获准后使用 `hoi4.map.setOverlay` 和 `hoi4.map.clearOverlay`。切换对象、隐藏或卸载面板时，宿主清除该面板的图层。面板接收选中对象的摘要，不能直接任意读文件或保存文档。编辑器可把获准的 `.gui` 布局分层预览，通过预览 ID 和层序号增量刷新。Wasm 行内提示使用 UTF-16 偏移，悬停可返回经核验的定义位置。工具栏微件支持替换完整脚本块，也可把经审查的本地化伴随草稿与主要编辑合入一笔事务。

### 会话、配额和批量操作

清单的 `apiVersion` 统一填写 `"2.0"`。插件版本、宿主版本和文件格式版本独立管理。用 `commands.register(id, handler)` 注册命令。面板可订阅 `host.onCapabilitiesChanged` 和 `extensions.onDependencyChanged`，仍在运行时重新读取 `host.capabilities()`。撤权可以立即销毁实例，重新挂载时应读取最新上下文。语义后端和动态字段异常会进入工程检查，所属插件可订阅 `host.onRuntimeDiagnostic`，错误码为 null 表示恢复。

- **跨插件查询**。调用方声明依赖和 `extensions.query`。宿主可复用空闲 60 秒内的 Provider，交付结果前复核授权。持久状态请存入插件自己的 storage。Provider 可以读取自己的存储、已获授权的文本、目录、知识、历史和引用。工程读取同时受各级调用方授权限制，聚合查询宜使用相同的读取范围。禁用写操作和交互弹窗。查询支持 `signal` 和 100 至 30000 毫秒的 `timeoutMs`，默认 3000 毫秒。
- **文件与媒体**。导入和导出接受 `signal`，已完成的导出保留成功回执。图片统一调用 `media.editImage`，用 `mode` 明确选择 `select`、`crop` 或带 `templateId` 的 `template`。音频和交互任务分开限流。单插件最多持有 256 个、合计 128 MiB 的媒体句柄，同时受进程总量约束。配额不足会拒绝新分配。句柄闲置十分钟失效，长时间编辑可用 `media.renewBlob(handle)` 续期，暂存或导出完成后用 `media.releaseBlob(handle)` 释放。
- **工程检查**。命令和任务使用宿主签发的 `runToken`，编辑器和内置面板使用当前帧身份。传 `file` 只替换该文件的问题，空数组可清除。传同一文档的 `documentId` 和 `revision` 可在源码内标注。行列从 1 起，结束位置不包含在范围内。跨文件修复传 `fixFiles: [{file,expectedFingerprint,edits}]`，编辑偏移按 UTF-16 计。每个指纹取自生成修改计划时读到的内容。任一目标失效则整组修复不可用。修复一次暂存，统一撤销、审查和保存。
- **继承覆写**。`project.createOverride({file,kind})` 和 `project.createOverrides({files:[{file,kind}]})` 将继承来源复制到当前 Mod 草稿。默认 `text` 使用文本读写草稿权限，`binary` 要求 `project.binary.read` 与 `project.binary.draft.propose`。每批最多 64 个不同目标，一次确认，已有可写文件保持原状。
- **调试**。同一工作区依次弹出选择窗，其他工作区可独立选择。每个插件同时解析一份存档，进程最多并行解析两份。排队和解析共用选完文件后的时限。日志名从 `XIAPACK_DEBUG_LOGS` 获取，包含 error、game、setup、system、exceptions、debug。明文存档上限 512 MiB。`inspectSave` 支持取消、进度通知和 1000 至 300000 毫秒的 `timeoutMs`，默认 90000 毫秒。后续分页复用句柄。
- **地图**。在地图就绪后提交覆盖层。地图数据修订后重新提交，离开模式时暂停计算。叠加层要求 `hoi4.map.overlay` 和对应文件的 `project.read`。使用当前地图可见的 ID。较大的 `zIndex` 优先，相同时按插件和图层 ID 排序，返回冲突数。工作区上限为 32 层、16384 个着色和 2048 个标记，单插件另有限额。最近四个模式可保留面板。订阅 `onModeVisibilityChanged` 暂停后台工作，收到 `onModeChanged` 后刷新数据。整图调用 `publishColors({revision,updateId,sequence:0,complete:true,packedProvinces:packMapColors(rows),legend})`，州使用 `packedStates`。每项包含 ID、RGBA 和可选提示，发送后原数组缓冲区已转移。
- **批量查询**。`hoi4.history.projectBatch({date,targets:[{tag:"AAA"},{stateId:1}]})` 按输入顺序返回，缺失项为 null。需要原始操作时传 `includeOperations:true`。每批最多 4096 个目标，每页最多 1024 个，将 `nextOffset` 传给下一页的 `offset`，直到返回 null。引用查询新增 focus、idea、sprite、character 和启用的对象类型 ID，这些类型的 read 表示静态引用，write 表示定义。插件通过 `scriptFields.referenceKind` 声明引用语义。带 `pathBase:"document"` 的路径相对于文档。动态表达式不推断目标。知识查询合并适用插件的效果和触发器补全，附带来源，传分类 `scriptCompletion` 可单独查询。
- **存储**。跨工程偏好不应保存工程正文、私密凭据或媒体句柄。默认按工程隔离，最后一个参数传 `{scope:"global"}` 可在本插件的各工程间共享偏好。两种作用域都要求有效工程会话。`getMany(keys, options)` 返回键值对象，缺失键为 null。`setMany(entries, options)` 作为一个事务提交。每个作用域最多 512 个键、单值 256 KiB、合计 4 MiB。


#### 在一次审查中修改脚本和翻译

工具栏微件从 `client.widget.context()` 读取实际编辑范围。声明了 `editScope: "block"` 的微件在上下文含有已捕获代码块时，可以提交 `replaceScope: "block"`。由 Wasm 的 `openInlineTool` 动作打开时，`editorContext.initialArgs` 是可选 JSON 对象，使用前应检查所需字段的类型。

随脚本新增翻译时，向 `client.widget.submit` 同时传入 `insertText` 和 `companionDraft` 数组。为主脚本授予 `project.read` 和 `project.draft.propose`，声明 `hoi4.localisation.read` 以解析词条，并用 `hoi4.localisation.propose` 限定可写入的 YML 路径。本地化成员的 `expectedLocale` 取自 `projectLanguage.targetLocale`。源码编辑器会让用户审查并确认保存。结构化表单将字段和翻译合为一份草稿，在编辑器中统一保存。两处修改可一次撤销。[完整微件示例](../../packages/xiapack-sdk/README.md#submit-a-script-edit-with-a-translation)

#### 工程体检与来源身份

在 `contributes.auditors` 声明检查器 ID 和 `filePatterns`，为目标路径授权 `project.read`，并声明 `workspace.audit.report`。下面的检查器在一次运行中检查一个工程文件的第一处行尾空白。由工具菜单模态命令或后台任务调用，传入该次运行的 `runToken` 和范围内的文件。若提供修复，还要给目标路径授予 `project.draft.propose`。

```ts
import type { XiapackRpcClient } from '@xiadev/extension-sdk'

async function checkFile(client: XiapackRpcClient, runToken: string, file: string) {
  const source = await client.project.readText(file, { scope: 'project' })
  const match = /[ \t]+(?=\r\n|\r|\n|$)/u.exec(source.content)
  return client.auditor.reportProblems({
    auditorId: 'dev.example.source-check.trailing-space',
    runToken,
    problems: match ? [{
      code: 'trailing-space', severity: 'info', file: source.file,
      line: source.content.slice(0, match.index).split(/\r\n|\r|\n/u).length,
      message: 'Trailing whitespace',
      ...(source.writable && {
        expectedFingerprint: source.fingerprint,
        fixEdits: [{ from: match.index, to: match.index + match[0].length, insert: '' }],
      }),
    }] : [],
  })
}
```

行号从 1 开始，编辑范围采用从 0 开始、右端不含的 UTF-16 偏移。修复的路径、偏移和指纹须取自同一次读取。宿主会核对指纹，过期的修复需重读后重新计算。读取生效资源时使用 `{ scope: 'effective' }`，保留返回的 `sourceLayer` 和 `writable`。如需修改继承文件，先由宿主审查并创建当前工程覆盖，再读取覆盖文件。打开的工程文档可附带 `document` 版本和 `navigationHandle`。有句柄时，在发起读取的同一帧用 `client.editor.navigate({ handle, line, column })` 跳转，列号按 UTF-16 从 1 开始。

## 1. 插件不是什么

夏语有多种扩展机制，它们的权限和用途不同：

| 类型 | 用途 | 是否执行 UI 代码 | 是否接触项目文件 |
| --- | --- | --- | --- |
| XIAPACK | 编辑器、命令、诊断、导出与受控 Agent 能力 | 是，运行在沙箱中 | 只能通过声明权限的 Host RPC |
| Skill | 为 AI 提供知识、提示和可复用工作流 | 否 | 由 Agent 工具权限决定 |
| 语言包 | 增加界面翻译 | 否 | 否 |
| 主题包 | 配色、素材、受限样式表和主题场景 | 可选场景脚本，运行在独立沙箱 | 否 |
| 桌宠包 | 增加角色动画和角色资料 | 否 | 否 |

API 2.0 的内联工具、微件、地图 RPC 和源码动作属于 XIAPACK。Skill 沿用 Agent 工具权限，桌宠包和主题包沿用各自的呈现契约。

XIAPACK 不是 Node 插件、Tauri 插件或动态链接库。V1 明确拒绝 `.exe`、`.dll`、`.msi`、`.bat`、`.cmd`、`.ps1`、`.com` 和 `.scr` 等原生载荷。

## 声明 Mod 适配范围

[千禧黎明与红色之梦的适配示例](CUSTOMIZATION_SDK.zh-CN.md#声明支持哪个-mod)包含插件清单、普通 Skill、模板 Skill 和父子工程验收表。

把下列字段合入现有 `manifest.json` 的顶层。此例支持千禧黎明 2.0.3 及依赖这一版本的子 Mod。

```json
{
  "games": ["hoi4"],
  "modSupport": {
    "mods": [{ "workshopId": "2777392649", "version": "2.0.3" }]
  }
}
```

`games` 继续声明游戏，`modSupport` 声明适配的 Mod 及是否支持原版。每项 Mod 至少填写 `modId`、`name`、`workshopId` 中的一项；创意工坊 ID 必须为字符串，`version` 表示 Mod 版本。安装和更新共用同一份 [Schema](../../packages/xiapack-sdk/schemas/mod-support.schema.json) 校验，设置页显示声明。

插件可匹配当前 Mod，也可匹配工程实际解析并选用的父 Mod，包括已加载的间接依赖。每项声明的身份和版本必须在同一层匹配。例如，依赖 A 2.0 的 B 1.0 可以使用声明支持 A 2.0 的插件。只声明 B 的插件在 A 中不可用。缺失的依赖、未选用的同名 Mod 和其他子 Mod 不参与匹配。原版仍须打开游戏根目录。继承适用范围不会改变用户选择、文件权限或草稿目标，父层仍为只读。

首次启用须确认包权限。已授权插件在适用的工程中生效。手动停用只影响当前工程，切换或重新打开工程后仍会保留。游戏或 Mod 重新匹配时，用户已禁用的插件仍然停用。宿主把选择按工程目录身份和插件 ID 存入插件注册库，卸载时清除，更新时保留。修改适用范围或扩大权限需要重新确认。

未声明的插件保持通用；已声明的插件会按当前工程过滤编辑器、命令、验证器、导出器、后台任务、对象提供器、方言和写入策略。UI/worker 加载、读取、草稿、源码租约、导出和最终提交也会在后端按同一规则重新校验。切换工程后，上一工程的专用结果失效。管理页保留所有已安装插件。系统根据当前游戏、原版或 Mod 及其版本判定适用性。未打开工程或不适用时禁止启用。系统禁用不会改写工程中的用户选择。身份优先级及版本精确匹配规则见[共用 Skill 规则](agent-skill-system.zh-CN.md#声明-mod-适配范围)。声明不授予权限，也不代表已完成兼容性验收。

## 2. 信任边界

```mermaid
flowchart LR
    A[".xiapack 文件"] --> B["Rust Archive Validator"]
    B --> C["Manifest / 版本 / 完整性 / 签名检查"]
    C --> D["Staging + 原子安装"]
    D --> E["SQLite Extension Registry"]
    E --> F["权限确认与启用"]
    F --> G["Sandboxed iframe"]
    G --> H["postMessage RPC Broker"]
    H --> I["只读项目快照与 HOI4 领域服务"]
    H --> J["Host-owned Draft"]
    J --> K["预览 / 用户确认 / 冲突检查"]
    K --> L["当前 Mod 原子写入"]
```

可信边界位于宿主：

- Rust 管理安装、注册表、权限复检、项目路径、文件读取和最终提交；
- 主界面只加载 Rust 返回的已验证包快照；
- 插件 iframe 被视为不可信输入源；
- 插件提交的路径、能力、文件指纹和内容会在宿主端重新验证；
- 插件只能提出草稿，不能申请或获得直接文件写入权限。

## 3. 包结构

可视化编辑器的最小包结构如下。

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
└─ ui/
   ├─ index.html
   ├─ extension.js
   └─ extension.css
```

仅提供脚本补全时，压缩包根目录包含 `manifest.json` 和 `integrity.json`，清单中的 `entrypoints` 为 `{}`。

可选签名包：

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
├─ signature.ed25519
└─ ui/...
```

`.xiapack` 是 ZIP 容器。安装器对普通包和解密后的插件包执行以下检查。

- 压缩包不超过 128 MiB（加密包按最终文件大小计）
- 解压后总大小不超过 128 MiB
- 最多 256 个条目；
- 单个条目不超过 16 MiB；
- `manifest.json` 不超过 256 KiB；
- `integrity.json` 不超过 512 KiB；
- 禁止绝对路径、反斜杠、盘符、空路径段、`.` 和 `..`；
- 禁止符号链接、重复路径和 Windows 大小写碰撞；
- 禁止原生可执行载荷；
- `integrity.json` 必须完整覆盖除自身和签名外的所有文件；
- 解压时逐文件复算 SHA-256，校验完成前不会进入正式包目录。

普通包先解压到 staging，校验通过后再原子移动到以下目录。

```text
%LOCALAPPDATA%\XiaAgent\extensions\packages\<extension-id>\<version>
```

安装状态由同目录下的 SQLite 注册表统一管理，Mod 目录中不会出现插件包、注册表或运行日志。

互助会和 XIAPACK 设置页共用「打包插件」。创作者可在同一入口选择普通或加密，两种均输出一个 `.xiapack`。加密打包使用投稿账号取得平台封装公钥。外层 ZIP 保存 `xia-protection.json` 和加密后的插件 ZIP，包密钥在封装时绑定创作者账号。投稿时选取同一个 `.xiapack`，页面在本机计算 SHA-256，并提交加密信息。插件文件走作品的下载链接。

已购账号在每台设备上首次解锁某个加密包时需要联网。客户端把该账号的独立密钥保存在 Windows 凭据管理器中，把服务端签发的使用权保存在本机插件注册表。每份使用权绑定账号、设备、插件 ID 和完整包的 SHA-256。安装目录只保存密文包，客户端在内存中解密并校验内容。插件申请的文件等操作权限仍需单独确认。

同一账号在本机可以离线重启，也可以停用后离线重新启用。已启用的插件自动恢复，授权没有离线倒计时。换设备、更换包内容或丢失本机凭据后，需要联网重新解锁。退出或切换账号后，原账号的使用权停止生效。客户端在启动、账号变更及运行期间同步撤销记录，网络故障会保留本机授权。离线期间无法即时收到撤销。插件自身的联网功能仍需网络。

升级到此授权协议时，旧客户端只在内存中保存过的解锁状态需要联网重新取得一次。作者无需重打包。部署时需配套更新账号服务和桌面端，保留现有互助会主密钥与设备授权签名密钥。

## 4. Manifest

完整 Manifest 以 JSON Schema 为准。下面是一个可工作的最小编辑器声明：

```json
{
  "schema": "xia.extension.package.v1",
  "id": "com.example.hoi4-bop-editor",
  "name": "Example HOI4 BOP Editor",
  "description": "A sandboxed Balance of Power editor.",
  "version": "1.0.0",
  "publisher": "Example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": {
    "minVersion": "0.2.0"
  },
  "games": ["hoi4"],
  "entrypoints": {
    "ui": "ui/index.html"
  },
  "permissions": [
    {
      "capability": "project.read",
      "patterns": ["common/bop/**/*.txt"]
    },
    {
      "capability": "project.persistence.propose",
      "patterns": ["common/bop/**/*.txt"],
      "profiles": ["hoi4.effective-text.v1"]
    },
    {
      "capability": "hoi4.clausewitz.ast.query"
    }
  ],
  "contributes": {
    "objectTypes": [
      {
        "id": "hoi4.bop",
        "filePatterns": ["common/bop/**/*.txt"]
      }
    ],
    "editors": [
      {
        "id": "com.example.hoi4-bop-editor.editor",
        "title": "Balance of Power",
        "objectType": "hoi4.bop",
        "filePatterns": ["common/bop/**/*.txt"],
        "fileOpenMode": "replace",
        "priority": 100,
        "persistence": {
          "profile": "hoi4.effective-text.v1"
        },
        "ui": "ui/index.html"
      }
    ],
    "commands": [
      {
        "id": "com.example.hoi4-bop-editor.open",
        "title": "Open BOP Editor",
        "editor": "com.example.hoi4-bop-editor.editor"
      }
    ]
  }
}
```

### 4.1 必填字段

| 字段 | 规则 |
| --- | --- |
| `schema` | 当前只能为 `xia.extension.package.v1` |
| `id` | 至少三段的反向域名式 ID，只允许小写字母、数字和连字符 |
| `name` | 1–120 个字符 |
| `version` | 合法 SemVer |
| `publisher` | 1–120 个字符 |
| `license` | 必须声明，最长 80 个字符 |
| `apiVersion` | 清单格式接受 2.x。当前宿主支持 `2.0`，会拒绝更高的次版本。 |
| `host` | `minVersion` 指定最低版本。仅在需要限制上界时填写 `maxVersionExclusive`，不包含该上界。宿主按 SemVer 比较。 |
| `games` | 至少声明一个游戏 ID |
| `entrypoints` | 纯清单插件使用 `{}`。UI 入口必须位于 `ui/` 下并以 `.html` 结尾。 |

`activationEvents` 现在是后台延迟激活契约。声明 `onProjectReady` 后，宿主只会在项目进入 ready 后调度对应 `backgroundTasks`；没有事件声明的扩展不会因后台 contribution 自动启动。

后台任务必须同时声明 `entrypoints.worker` 与 `contributes.backgroundTasks`。扩展只能申请 L2/L3，L0/L1 永远由宿主保留给打开文件、查询、解释和联想：

```json
{
  "apiVersion": "2.0",
  "entrypoints": { "ui": "ui/index.html", "worker": "worker/index.js" },
  "activationEvents": ["onProjectReady"],
  "contributes": {
    "backgroundTasks": [{
      "id": "project-index",
      "trigger": "project-ready",
      "tier": "L2",
      "resourceClass": "io",
      "estimatedCost": "medium",
      "timeoutMs": 60000
    }]
  }
}
```

Worker 通过 SDK 接受宿主任务，并在文件批次或计算批次之间调用 checkpoint：

```js
const client = createXiapackRpcClient()
client.scheduler.onTask(async (task, { checkpoint }) => {
  await checkpoint()
  // 只执行 task.taskId 对应的增量工作。
  return { indexed: 0 }
})
```

宿主统一处理限流、交互压力、超时、失败负缓存、项目 generation、扩展停用和 owner 清理。Worker 不得自行在加载时启动无界扫描。

### 4.2 完整性与签名

`integrity.json` 的格式为：

```json
{
  "schema": "xia.extension.integrity.v1",
  "files": {
    "manifest.json": "<sha256>",
    "ui/index.html": "<sha256>",
    "ui/extension.js": "<sha256>",
    "ui/extension.css": "<sha256>"
  }
}
```

正式版默认要求 Ed25519 签名。调试构建默认允许安装未签名的本地测试包。应用启动时可通过 `XIA_AGENT_XIAPACK_REQUIRE_SIGNATURE=1` 强制校验，或用 `XIA_AGENT_XIAPACK_REQUIRE_SIGNATURE=0` 显式允许未签名的测试包。

1. Manifest 的 `publisherKey` 保存 Base64 编码的 Ed25519 公钥；
2. `signature.ed25519` 保存对原始 `integrity.json` 字节签名后的 Base64 文本；
3. 应用在安装、启用和执行前校验签名与完整性索引，缺失或校验失败时拒绝加载；
4. 桌面端打包和互助会创作者打包用 Windows 凭据管理器保存的本机发布密钥签名。源清单已有 `publisherKey` 时，该公钥须与本机签名密钥匹配。有效的外部签名包可直接安装。已有未签名包须重新打包，才能在强制签名模式下使用。

当前公钥由 Manifest 自身携带，包签名验证内容与该公钥是否一致。互助会使用夏语账号核对加密包的投稿和购买授权。

## 5. 权限模型

权限默认拒绝。未声明的 RPC 会返回权限错误；带文件范围的权限还必须通过 glob 匹配。

| Capability | 范围 | 能力 |
| --- | --- | --- |
| `project.read` | 必须声明 `patterns` | 分页列出并通过宿主文本编解码服务读取匹配的项目文本 |
| `project.watch` | 必须声明 `patterns` | 订阅匹配范围内受限的纯路径项目变更批次 |
| `project.draft.propose` | 必须声明 `patterns` | 为匹配文件提出单文件或批量文本草稿 |
| `project.persistence.propose` | 必须声明 `patterns` 和 `profiles` | 让文件编辑器按宿主持久化配置提交当前文档；当前公开编辑器配置为 `hoi4.effective-text.v1` |
| `project.binary.read` | 必须声明 `patterns` | 对匹配的二进制资源做最大 1 MiB 的分块读取 |
| `project.binary.draft.propose` | 必须声明 `patterns` | 为最大 16 MiB 的匹配二进制资源提出草稿 |
| `hoi4.localisation.propose` | 必须声明 `patterns` 并申请 `hoi4.localisation.read` | 对工程规则选定的 YML 提议词条修改，权限按最终目标检查 |
| `hoi4.clausewitz.ast.query` | 无文件 glob | 使用宿主解析器解析 Clausewitz 候选文本 |
| `hoi4.localisation.read` | 无文件 glob | 按当前项目资源层解析本地化 key |
| `hoi4.script.completion` | 无文件 glob | 使用宿主 HOI4 脚本补全 |
| `hoi4.source.inspect` | 无文件 glob | 检查光标位置的脚本语义和引用 |
| `hoi4.source.diagnostics` | 无文件 glob | 请求宿主的文件诊断 |
| `hoi4.catalog.query` | 无文件 glob | 分页查询 modifier、trait 等宿主目录 |

路径权限还有两条硬限制：

- glob 不能指向 `.git/` 或 `.xia-*` 私有目录；
- 读取与草稿目标必须位于当前项目根目录内，符号链接和逃逸路径会被拒绝。

`project.draft.propose` 和 `project.persistence.propose` 都不等于 `project.write`。插件没有直接写权限，也不存在启动进程、Shell、任意网络或密钥访问权限。
