# 夏语智能体自定义组件与 SDK 总说明

## 安装上限与恢复

主题、桌宠、Skill 和插件各自最多安装 256 项，每类文件总量上限为 1 GiB。同目录替换只计算提交后的占用。主题导入会创建新资源目录，发布前要留出新旧两份空间。超额时宿主拒绝新增，保留其他包。设置每页展示 16 项，按需补取当前选择和已启用的依赖信息。

在 Windows 启动时按住 **F8**，或在启动提示出现时按 F8，即可进入安全模式。命令行也可用 `--safe-mode`。手动进入只影响本次运行，正常退出后恢复原选择。若上次异常退出或发生已记录的 WebView2 故障，隔离会持续到你明确处理。启动时按 F8 不会清除已有故障记录。

主窗口顶部和设置侧栏都提供以下操作。

- **查看崩溃定位与日志** 会显示进程故障、错误码、窗口、活跃帧及近期操作。点 **打开日志目录** 查看本机记录。用 QQ 扫描报告里的二维码，或点 **复制群号** 后搜索加群，联系夏语团队协助排查。群信息会自动更新，断网时使用上次保存的版本。
- **全部停用外部扩展并重启** 会停用已安装的插件和外部 Skill，切回内置主题和语言，关闭桌宠。原安装文件仍保留。外部语言包需要从原文件重新挂载。
- **恢复正常启动** 会按当前选择重新加载扩展。建议先处理已知有问题的包。两种重启都经过主窗口的保存确认。取消或保存失败时不会提交切换。

默认诊断目录为 `%LOCALAPPDATA%\XiaAgent\diagnostics`。指定存储根时使用其下的 `local\XiaAgent\diagnostics`。`shell-lifecycle.jsonl` 和 `crash-reports` 中的报告按进程及启动时间关联。打开目录不会上传日志。

适用于 XIAPACK API 2.0。可从 GitHub [下载作者工具包](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip)。

本说明面向希望制作插件、桌宠、Skill、主题或语言包的使用者与作者，介绍选型、制作、安装、更新和排错。各类组件有不同的入口文件和权限，不能只改压缩包后缀就相互转换。

为特定 Mod 制作组件时，可直接查看[父子 Mod 适配声明与示例](#声明支持哪个-mod)。这一节用千禧黎明和红色之梦演示插件、普通 Skill 和模板 Skill 的写法。

## 一 先选择合适的自定义方式

| 想完成的事情 | 使用方式 | 能做到什么 | 主要限制 |
| --- | --- | --- | --- |
| 新增编辑器、文件识别、命令、诊断或导出 | XIAPACK 插件 | 在沙箱中提供界面，通过授权接口使用工程能力 | 不直接访问宿主页面、磁盘、Tauri 或任意网络 |
| 让 AI 遵守专业知识和操作步骤 | 普通 Skill | 提供工作流程、参考文档与数据 | 安装器拒绝脚本和可执行文件 |
| 约束指定字段生成的文风和结构 | Template Skill | 按编辑器、字段、语言和表达档案应用文本合同 | 不增加编辑器功能，不改变保存权限 |
| 更换桌宠角色、动画和默认人格 | 桌宠包 | 提供图集、动画、眨眼和声明式动作规则 | 不执行脚本或系统命令，不新增项目工具 |
| 更换配色、背景、图标和主题演出 | 主题包 | 使用视觉令牌、受限样式表和沙箱场景 | 场景脚本不能读取项目或调用编辑器命令 |
| 增加界面语言 | 语言包 | 翻译现有资源键，声明文字方向和默认 HOI4 语言映射 | 不新增业务逻辑，不覆盖内置语言身份 |

同一作品可以分别提供多种包。例如，一个角色可以同时有桌宠包、主题包和普通 Skill。它们分别安装，各自管理身份与更新；主题场景不能借角色包或 Skill 获得插件权限。

只修改个人配色和背景时，也可先用外观设置中的自定义主题保存、导出功能。需要可分发的动画、场景或编辑功能时，再制作相应资源包。

## 二 包格式与版本如何区分

| 类型 | 分发形式 | 入口与当前格式 | 稳定身份 |
| --- | --- | --- | --- |
| XIAPACK | ZIP 容器，后缀 `.xiapack` | `manifest.json`，`schema` 为 `xia.extension.package.v1` | `id`；另有插件自身 SemVer `version` |
| 普通 Skill | 文件夹或 `.zip` | 根目录 `SKILL.md`，包含 YAML frontmatter | frontmatter 的 `name` |
| Template Skill | Skill 文件夹或 `.zip` | `SKILL.md` 加 `template.json`；模板 schema 为 `xia.agent.template_skill.v2` | Skill 的 `name`，另有模板名称 |
| 桌宠 | ZIP 容器，后缀 `.xiadevpet` | `pet.json`，`schema` 为 `xia-agent.pet-pack.v3` | `pet.json` 的 `id` |
| 主题 | ZIP 容器，后缀 `.xiadev-theme` | `manifest.json`，schema 为 `xia-agent.theme-pack.v1` | `theme.id` 和 SemVer `theme.version` |
| 语言 | ZIP 容器，后缀 `.xiadev-language-pack` | `manifest.json` 加 `translations.json`；schema 为 `xia-agent.language-pack.v1` | `language.id` |

清单格式允许 2.x，当前宿主支持 `apiVersion: "2.0"`。权限、草稿、批量查询和生命周期事件见[插件指南](XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。

| 准备制作 | 作者要确定的内容 | 格式与示例 |
| --- | --- | --- |
| 普通 Skill | 目录与 `SKILL.md` 的 `name` 一致。`version` 可选，`host` 可只声明一端。 | [安装、适配与启停](agent-skill-system.zh-CN.md) |
| Template Skill | 同级增加 `template.json`。v2 必填 `schema`、`name`、`applicability`、`contract`。 | [模板示例](agent-skill-system.zh-CN.md#template-skill) · [v2 Schema](../../packages/agent-contracts/schemas/template-skill.schema.json) |
| 桌宠 | `pet.json` v3 必填作者、版本及宿主上下界。每个动作引用图集，至少定义 `idle`。 | [图集、热区与音效](xiadevpet-package-format.zh-CN.md) · [v3 Schema](../../apps/xia-agent-ui/src/pet/pet-behavior.schema.json) |
| 主题 | v1 必填 `theme.version` 与五个基础颜色令牌。可选 `theme.host` 需同时填写上下界。 | [令牌、字体和场景](xiadev-theme-pack.zh-CN.md) · [最小打包目录](../../examples/xiadev-theme/minimal/) |

`@xiadev/extension-sdk` 当前版本为 `2.0.2`，包含 TypeScript 声明。MIT 许可证适用于 SDK，夏语智能体应用仍为闭源。请使用本地 Author Kit 构建，本轮不包含公开 npm 发布。进程外 Sidecar 延至 2.1 或以后。

## 三 所有组件的制作顺序

1. 先确定上表中的组件类型，只使用所需能力。不要为了换配色而申请项目文件权限。
2. 先做最小内容并完成一次安装，再逐项增加素材、规则和功能。包 ID 或 Skill 名称确定后保持稳定。
3. 按类型准备根目录文件。插件、桌宠、主题和语言包直接把规定入口放在 ZIP 根目录；Skill ZIP 还允许唯一一层与 `name` 同名的目录。
4. 将发布所需的资源一起打包，检查文件名大小写、路径和真实文件格式。构建缓存、凭据与个人工程不应放进组件包。
5. 从设置中的对应入口安装，按该类型完成启用或选择。安装成功不总是立即生效，尤其是新插件默认停用。
6. 实际使用一次核心操作，再测试同身份更新、切换或停用、删除。确认失败时用户能知道原因，已有内容不会被误改。
7. 发布时说明用途、适用应用版本、安装方法、权限、素材来源和已测试范围。格式可导入不等于功能已经验收。

### 本文示例的准备环境

以下示例相互独立，都给出所需文件的完整内容。使用 Windows PowerShell 5.1 或 PowerShell 7，文本文件统一保存为 UTF-8 无 BOM。不要把 Markdown 的围栏符号复制进文件。

在编辑器中选择 UTF-8 编码保存。Windows PowerShell 5.1 的默认 `Out-File` 会写 UTF-16，而 `Set-Content -Encoding UTF8` 会加 BOM，不适合直接生成本例 JSON；需要由脚本写文本时，使用 `[IO.File]::WriteAllText($path, $content, [Text.UTF8Encoding]::new($false))`。

下文用 `xia-sdk-starter` 作为工作目录，示例中的文件路径相对于该目录。

界面插件需要 Node.js 24 和 npm。先解压完整的 XIAPACK 作者工具包，其中已附带 SDK 客户端、Schema 和打包脚本。

桌宠图集生成需要已安装的 FFmpeg。本文使用 Windows 自带绘图库生成 PNG，再由 FFmpeg 编码 WebP。

### 通用打包脚本 Pack-Component.ps1

使用工具包自带的[打包脚本](../../scripts/build/pack-component.ps1)。在解压后包含 `build-xiapack.mjs` 的目录打开 PowerShell，执行下面的命令。示例工程将放在工具包旁边，已有同名目录时请先换名。

```powershell
$xiapackKit = (Get-Location).Path
$packer = Join-Path $xiapackKit 'scripts\build\pack-component.ps1'
if (-not (Test-Path -LiteralPath $packer -PathType Leaf)) { throw 'Open the Author Kit root first.' }
$starter = New-Item -ItemType Directory -Path ..\xia-sdk-starter -ErrorAction Stop
Set-Location -LiteralPath $starter.FullName
```

同一 PowerShell 会话内继续执行后文命令。仅打包静态资源时可直接使用 `$packer`。需要校验插件清单或构建界面时，先运行以下命令一次。

```powershell
npm --prefix $xiapackKit ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
```

用 `-Xiapack` 打包插件时，脚本会在 `package/` 内生成 `integrity.json`。保留工具包的目录结构，文本模板校验会读取相邻 SDK 的 Schema。输出文件要放在包目录外。脚本拒绝覆盖已有文件，重试时请换一个文件名。

## 四 XIAPACK 插件

### Clausewitz 块 Schema

- 在 `contributes.validators` 中声明 `blockProjection: true` 和 `scriptFields`。同一份字段定义可用于诊断、补全、悬浮信息、表单和局部编辑。通过 `supportedScopes` 和可选的 `scopeContext` 约束保存时的实际作用域。动态作用域无法确定时保留原脚本。
- 用 `project.projectBlocks({ file, content, validatorId, edits })` 对当前草稿文本计算 UTF-16 编辑计划。路径按键和从零开始的同名出现序号定位，省略序号时要求键唯一。支持标量替换、块内容编辑、删除及插入块。插入块可用 `relativeTo` 指定同级锚点。预览后将回执的 `edits` 交给当前文档绑定或草稿事务。
- `scriptBlocks[].requires` 的 `field` 表示必填，`forbids` 表示禁止出现。两者和 `when` 均可用键数组指向块内的嵌套字段。用 `equals` 匹配条件值，用 `not: true` 反转条件。宿主用完整的候选文本重跑规则，拒绝引入新的诊断。
- 大文件可用 `readText(file, { sourceOnly: true })` 获取正文和版本，再让 `projectBlocks` 的 `selection` 按顶层键和直接子字段的值投影指定对象。选出的根节点保留它在原文件中的出现序号。
- 在 `objectProviders` 中使用 `indexDirectories` 注册生效对象。对象 ID 仅在文件内唯一时可用 `idScope: "file"`。当同一种自定义对象有 `scriptFields[].editor` 声明时，从全局搜索结果可打开宿主整页表单。需要写入表单字段时声明 `project.writeBuiltinEditorFields`。

### API 2.0 性能与排查

保持 `apiVersion: "2.0"`。宿主对已安装插件也执行调度。要使用下面的客户端工具，请用新版作者工具包重新打包。用法见 [插件指南](XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。

- 大列表和树用 `mountXiapackVirtualList`、`mountXiapackVirtualTree`。表格用 `createXiapackPagedTable` 逐页取数，图片用 `createXiapackThumbnailObserver` 按可见范围加载。
- 用 `createXiapackTaskQueue` 限制并发，按工程、来源修订和查询参数区分任务。切换视图时取消过期读取。收到对象变动回执时只更新受影响的对象。只有回执提供 AST 时才可直接复用该树。
- 当前每个工作区按插件 ID 和版本计数。普通请求每插件最多运行 4 个、等待 24 个，工作区共 12 个、等待 96 个。原生来源任务另有每插件 2 个、合计 6 个的限制。专用接口还可有更低的上限。隐藏的保留页延后读取，等待满 25 秒会返回忙。相同的内置解析可合并。最后一个等待者取消后才通知生产者停止，同步步骤退出前仍占名额。
- 普通请求每插件每秒补充 120 次和约 32 MiB 的额度，突发额度为 240 次和 64 MiB。大图编码单独限制。连续 8 次过载且相邻间隔不超过 1 秒会冷却 5 秒。这些数值是当前实现的调度参数。收到 `XIAPACK_RPC_BUSY` 或 `XIAPACK_RPC_COOLDOWN` 时停止追加，稍后仅重试仍需要的读取。拆小 `XIAPACK_RPC_TOO_LARGE` 请求。禁止自动重放写入。
- 在「设置 → 扩展 → 插件性能监控」查看各工作区的请求量、排队、平均耗时、合并和拒绝。暂停会取消可取消的读取并暂停该工作区内该版本的后台任务，恢复后重新调度。收到 `XIAPACK_RPC_PAUSED` 时等待恢复。提交编辑、保存与清理保留独立额度，宿主已接收的草稿仍可保存。

### CPU、内存与自动停止

Windows 桌面端默认自动保护每个插件，无需填写参数。打开「设置 → 扩展 → 插件性能监控」可查看状态、CPU 和私有内存。关闭设置后，宿主仍会按工作区和插件版本独立监测。

- CPU 按整机计算。16 个逻辑处理器中持续占满一个，读数约为 6.25%。首次采样需要建立基线，尚无可靠数据时显示横线。
- 私有内存使用 Windows 的私有提交量，单位为 MiB。它可能与任务管理器显示的驻留内存不同。宿主共享服务和 GPU 占用不计入该值。
- 宿主约每秒采样一次。常规 CPU 上限取整机的 25% 和一个逻辑处理器的 95% 中较大者。内存上限取物理内存的 1/16，最低 512 MiB，最高 4096 MiB。插件自身任一指标连续超限 15 秒，宿主就会停止它。
- 当整机某项使用率达到 90% 时，该项增加一条持续 5 秒的判断。CPU 取整机的 10% 和一个逻辑处理器的 75% 中较大者，内存取常规上限的一半。只有插件本身也持续超限才会触发。回落或缺测会重置相应计时。采样间仍可能出现峰值或分配失败。
- 需要例外时才打开「详情 → 自定义上限」。留空或填 0 的指标继续自动保护。自定义持续时间默认为 3 秒，设为 0 时首次测到超限就停止。设置按插件 ID 在本机跨版本生效，可随时恢复自动保护。

请将大计算移出界面线程，分批处理数据，并在视图销毁时释放任务和观察器。插件无需申请新权限，也无法修改宿主设置的上限。

### 结束和重新启动插件

「插件性能监控」中的「结束运行」会关闭指定工作区内该插件版本的全部沙箱视图，取消可取消的请求和后台任务。其他工作区、安装状态和授权保持不变。宿主保留已接收的草稿。仅存在于插件界面中的输入可能丢失。

Windows 桌面宿主为每个工作区内的插件版本分配独立站点。WebView2 可以为同一插件分配一个或多个渲染进程。宿主先核对进程中的全部页面，再交付插件代码。无法确认独占时会阻止启动，请检查 WebView2 运行时。插件无需增加权限或修改 API 2.0 清单。

宿主在一分钟内第三次触发过载冷却时自动结束该插件。桌面端在交付代码前开始监测，每 5 秒探测一次，连续 3 次没有应答也会结束插件。隐藏工作区、暂存的非活动视图和宿主长时间挂起会重置计数。工作区可见时，后台任务、命令和跨插件服务仍受监测。手动结束无需等待探测。

结束时宿主撤销调用资格，重新核对进程归属，再通过原生句柄结束独占进程。同步死循环无法阻止这一步。归属不明或发现共享时，宿主断开插件并提示无法确认退出。浏览器预览只支持断开视图。作者应及时提交编辑，避免依赖关闭回调保存数据。

结束后需手动选择「重新启动」。宿主重新加载仍挂载的视图，分配新的实例标识，只重新调度该插件的工程后台任务。已执行的命令不会自动重放。

卡死、频繁过载或资源超限时，当前工作区会弹出「插件运行错误」，显示插件名称和具体原因。关闭弹窗会保持暂时禁用。可在弹窗中重新启动，也可先到监控页查看停止时的读数、调整上限再启动。暂时禁用不改变安装状态和授权。

### 适合制作什么

插件用于新增业务能力，例如 BOP 可视化编辑器、特定文件编辑器、项目诊断和导出。文件枚举、文本编码、HOI4 解析、本地化、补全、草稿与保存应优先调用宿主能力，避免插件再维护另一套解析器或写盘流程。

### 最小示例的效果与完整文件

这个插件只接管 `common/scripted_effects/minimal_sdk_demo.txt`，显示文件内容，并在宿主顶栏提供“Append demo comment”命令。执行命令追加一行注释到草稿，用户再通过宿主保存；撤销、重做和恢复会同步回预览。示例不会扫描工程，也不修改其他文件。

建立以下目录。`extension.js` 由构建生成，`integrity.json` 由打包生成，不需要手填摘要；除这两项外，下列文件的完整内容都在本文给出。

```text
comment-editor/
├─ src/
│  ├─ main.js
│  └─ i18n.js
└─ package/
   ├─ manifest.json
   ├─ integrity.json
   └─ ui/
      ├─ index.html
      ├─ extension.css
      └─ extension.js
```

#### comment-editor/package/manifest.json

```json
{
  "schema": "xia.extension.package.v1",
  "id": "dev.example.minimal-comment",
  "name": "Minimal Comment Editor",
  "version": "1.0.0",
  "publisher": "example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": { "minVersion": "0.2.0", "maxVersionExclusive": "0.3.0" },
  "games": ["hoi4"],
  "entrypoints": { "ui": "ui/index.html" },
  "permissions": [
    { "capability": "project.read", "patterns": ["common/scripted_effects/minimal_sdk_demo.txt"] },
    {
      "capability": "project.persistence.propose",
      "patterns": ["common/scripted_effects/minimal_sdk_demo.txt"],
      "profiles": ["hoi4.effective-text.v1"]
    }
  ],
  "contributes": {
    "editors": [{
      "id": "dev.example.minimal-comment.editor",
      "title": "Minimal Comment Editor",
      "filePatterns": ["common/scripted_effects/minimal_sdk_demo.txt"],
      "fileOpenMode": "replace",
      "priority": 100,
      "ui": "ui/index.html",
      "persistence": { "profile": "hoi4.effective-text.v1" }
    }],
    "commands": [{
      "id": "dev.example.minimal-comment.append",
      "title": "Append demo comment",
      "editor": "dev.example.minimal-comment.editor"
    }]
  }
}
```

宿主区间只声明本例的 `0.2.x` 范围，不是对未来版本的保证。换目标版本时先验证接口，再调整区间。权限、文件匹配与保存 profile 都指向同一个测试文件。

#### comment-editor/package/ui/index.html

```html
<main>
  <h1 data-title></h1>
  <p data-file></p>
  <p data-status role="status" aria-live="polite"></p>
  <pre data-content tabindex="0"></pre>
</main>
```

宿主会把同目录的 `extension.css` 与 `extension.js` 注入沙箱，此处无需远程脚本或额外 script 标签。编辑器级操作放在宿主顶栏，内容区只展示文件。

#### comment-editor/package/ui/extension.css

```css
:root { color-scheme: light dark; font: 14px/1.5 "Segoe UI", sans-serif; }
body { margin: 0; background: Canvas; color: CanvasText; }
main { padding: 20px; }
h1 { margin: 0 0 12px; font-size: 20px; }
[data-file] { overflow-wrap: anywhere; }
[data-status] { min-height: 1.5em; }
[data-status][data-error="true"] { color: #c42b1c; }
pre { padding: 12px; border: 1px solid GrayText; border-radius: 6px; white-space: pre-wrap; overflow-wrap: anywhere; }
pre:focus-visible { outline: 2px solid Highlight; outline-offset: 3px; }
```

#### comment-editor/src/i18n.js

```js
const resources = {
  "zh-CN": {
    title: "最小注释编辑器", content: "当前文件内容",
    clean: "内容与已保存版本一致", dirty: "草稿已修改，请使用宿主顶栏保存",
    pending: "等待宿主确认草稿", failed: "操作失败："
  },
  "en-US": {
    title: "Minimal Comment Editor", content: "Current file content",
    clean: "Content matches the saved version", dirty: "Draft changed; save from the host topbar",
    pending: "Waiting for host draft confirmation", failed: "Operation failed: "
  }
};
export function translator(locale) {
  const values = resources[locale] || resources["en-US"];
  return key => values[key] || key;
}
```

#### comment-editor/src/main.js

```js
import { createXiapackRpcClient } from "@xiadev/extension-sdk";
import { translator } from "./i18n.js";

const client = createXiapackRpcClient();
const title = document.querySelector("[data-title]");
const fileLabel = document.querySelector("[data-file]");
const status = document.querySelector("[data-status]");
const content = document.querySelector("[data-content]");
const expectedFile = "common/scripted_effects/minimal_sdk_demo.txt";
let t = translator("en-US"), text = "", binding, documentState;
let disposed = false, busy = false;
const releases = [];

function show(value) {
  text = value;
  content.textContent = value;
}
function showState(state) {
  documentState = state;
  if (state.viewFault || state.projectionFault) return;
  status.dataset.error = "false";
  status.textContent = t(state.pending || state.unpublished ? "pending" : state.dirty ? "dirty" : "clean");
}
function fail(error) {
  if (disposed) return;
  status.dataset.error = "true";
  status.textContent = t("failed") + String(error?.message || error);
}
async function refresh() {
  const context = await client.editor.context();
  if (disposed) return;
  if (context.file !== expectedFile || context.documentDraft?.documentId == null) {
    throw Error("XIAPACK_DOCUMENT_CONTEXT_MISMATCH");
  }
  t = translator(context.language);
  title.textContent = t("title");
  content.setAttribute("aria-label", t("content"));
  fileLabel.textContent = context.file;
  if (binding) {
    showState(documentState);
    return;
  }
  show(context.documentDraft.content);
  binding = client.editor.bindDocument({
    document: context.documentDraft,
    onState: showState,
    onFlush: () => true,
    onReset: () => show(text),
    onChanged(change, { publishSource }) {
      publishSource(() => show(binding.applySourceChanges(text, change)));
    },
    onError: fail,
  });
}
async function appendComment() {
  if (busy || disposed) return;
  busy = true;
  try {
    if (!binding) await refresh();
    if (disposed) return;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    const separator = !text || /[\r\n]$/.test(text) ? "" : eol;
    const next = text + separator + "# minimal-sdk-marker" + eol;
    const before = text;
    show(next);
    try {
      await binding.updateSource(before, next);
    } catch (error) {
      binding.dispose();
      binding = undefined;
      if (!disposed) await refresh();
      throw error;
    }
  } finally {
    busy = false;
  }
}
const commandId = "dev.example.minimal-comment.append";
if (client.role === "command") {
  client.commands.register(commandId, () => ({ appendComment: true }));
} else {
  releases.push(client.on("command.result", ({ commandId: completed, result }) => {
    if (completed === commandId && result?.appendComment) void appendComment().catch(fail);
  }));
  releases.push(client.projectLanguage.onDidChange(() => { void refresh().catch(fail); }));
  void refresh().catch(fail);
}
window.addEventListener("pagehide", () => {
  disposed = true;
  binding?.dispose();
  releases.forEach(release => release());
  client.dispose();
}, { once: true });
```

追加命令把结果交给打开该文件的编辑器。编辑器通过 `updateSource` 提交改动，绑定把宿主接受的修订显示出来。示例只有源码预览，每次操作立即提交，所以 `onFlush` 返回 `true`。带临时输入框的编辑器应在此提交有效输入，或返回 `false`，让 `onReset` 根据已接受的文档复位控件。顶栏保存后，绑定的 `onState` 收到新的保存状态。可从顶栏撤销、重做并核对预览。

### 制作与打包

1. 按上述路径保存五份手写文件，检查 `package/` 内只有安装到宿主的资源。
2. 在工作目录执行以下命令。第一条命令校验清单，并在 `package/` 内生成 `extension.js` 和依赖许可。第二条命令将 `package/` 归档为 `.xiapack`。

```powershell
node (Join-Path $xiapackKit 'build-xiapack.mjs') .\comment-editor
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
powershell -NoProfile -File $packer -Source .\comment-editor\package -Output .\dist\minimal-comment-1.0.0.xiapack -Xiapack
if ($LASTEXITCODE -ne 0) { throw 'Plugin packaging failed.' }
```

### 安装与实际验证

1. 在“设置 → 扩展”安装 `dist\minimal-comment-1.0.0.xiapack`，阅读权限并启用。未签名是本例的预期状态。
2. 打开自己的隔离测试 Mod，在其 `common/scripted_effects/` 下创建 `minimal_sdk_demo.txt`，完整初始内容为一行 `# Minimal SDK test`。不要拿正式 Mod 做首次练习。
3. 从项目树打开该文件，应看到插件标题与初始注释。执行宿主顶栏的 “Append demo comment”，应新增 `# minimal-sdk-marker`，状态显示草稿未保存。
4. 在宿主顶栏撤销、重做，预览应同步；再保存、检查差异并确认。关闭后重新打开，注释应仍存在。
5. 取消保存时应保留草稿；外部修改文件后应出现宿主冲突处理，不能静默覆盖。

### 更新与排错

保持包 ID、编辑器 ID 和命令 ID 不变，将 Manifest `version` 改为 `1.0.1`；可把源码标记改为 `# minimal-sdk-marker-v2`。重新构建，使用输出名 `dist\minimal-comment-1.0.1.xiapack` 再次打包，然后从扩展页执行更新。权限不变时保留原启用状态；修改权限或文件范围后需要重新确认。

```powershell
node (Join-Path $xiapackKit 'build-xiapack.mjs') .\comment-editor
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
powershell -NoProfile -File $packer -Source .\comment-editor\package -Output .\dist\minimal-comment-1.0.1.xiapack -Xiapack
if ($LASTEXITCODE -ne 0) { throw 'Plugin update packaging failed.' }
```

- 构建找不到 SDK 或 esbuild 时，确认 `$xiapackKit` 指向完整解压的作者工具包，并执行 `npm --prefix $xiapackKit ci`。
- 提示完整性校验失败：修改发布文件后重新运行打包，不能沿用旧 `integrity.json`。
- 安装后没接管文件：依次检查是否启用、游戏/宿主版本、完整相对路径及其他高优先级插件。
- 页面空白：核对 `ui/index.html`、`ui/extension.js`、打包格式 `iife`，以及宿主反馈中的加载错误。
- 命令不可见：先激活匹配文件标签，再核对命令中的 `editor` 与编辑器 ID。
- 草稿未被确认：停止继续追加，重新打开文件核对宿主草稿与诊断；不要把超时当作保存成功。

### 接入 SDK

插件界面在宿主创建的沙箱中调用 `createXiapackRpcClient()`。实例身份由宿主注入，普通浏览器中直接运行此调用会因缺少身份而失败。

| SDK 入口 | 用法与处理要求 |
| --- | --- |
| `client.call(method, params)` | 调用宿主 RPC，处理权限拒绝、超时与项目变化 |
| `client.editor.context()` | 读取当前文件、编辑器和文档上下文 |
| `client.editor.bindDocument(options)` | 绑定规范文档与恢复回调；`update({edits, coordinateSystem: "utf16"})` 等待原生接受，卸载时 dispose |
| `client.editor.openDocument(file)` | 在当前编辑器声明范围内打开宿主文档会话 |
| `client.editor.updateDocument(draft)` | 提交 documentId、revision、ownerScope、requestId 与精确 UTF-16 源编辑，返回原生修订及脏状态 |
| `client.editor.onRestore(handler)` | 接收撤销、重做或恢复内容，并更新插件自己的控件 |
| `client.persistence.requestSave()` | 请求宿主统一保存，不能绕过审查与冲突检查 |
| `client.persistence.onReceipt(handler)` | 接收保存结果，依据回执更新状态 |
| `client.projectLanguage.current()` | 读取工程显示与写入语言上下文 |
| `client.projectLanguage.onDidChange(handler)` | 跟随顶栏语言变化更新当前视图 |
| `client.workspace.subscribeChanges(patterns, handler)` | 订阅授权范围内的文件变化，完成后调用返回的退订函数 |
| `client.scheduler.onTask(handler)` | 接收已声明后台任务，分批工作并调用 checkpoint |
| `client.dispose()` | 移除监听器并结束未完成 RPC 的等待 |

典型操作顺序是：读取宿主上下文，调用 `bindDocument` 绑定规范文档，编辑控件并调用绑定的 `update`，通过宿主顶栏撤销、重做、放弃与保存，最后根据回执确认结果。不要在每次输入时重新读取整个项目，也不要自己创建第二套保存工具栏。

后台任务还要声明 `entrypoints.worker`、`contributes.backgroundTasks` 及相应激活事件。当前 worker 入口在受调度的隐藏沙箱中运行，不代表获得独立系统进程或独立计算线程。批量文件解析优先使用 Rust Provider、分页目录和宿主服务，不能把全工程扫描搬进界面脚本。

### 停用与能力边界

在扩展设置中分别安装和启用依赖包。API 2.0 以 `dependsOn` 声明依赖和版本范围，宿主在已安装的包中核对版本与启用状态。停用或移除插件前先处理未保存的内容，随后确认入口、任务和订阅已退出。分发时提供本地安装包和来源信息，供使用者核验完整性和可选签名。

### 功能区分组

XIAPACK API 2.0 的编辑器命令可在 `contributes.commands[]` 中设置 `ribbonGroup`。内置对象命令须在 `builtin.placements` 中包含 `topbar`。插件编辑器命令沿用原有的编辑器绑定。分组只影响排版，宿主仍按当前编辑器、选中对象、文件匹配及授权决定可用性。独立工作台命令及仅挂在右键菜单的命令不能声明该字段。

| 值 | 功能区 |
| --- | --- |
| `"home"` | 开始 |
| `"text"` | 文本处理 |
| `"code"` | 代码 |
| `"editor"` 或省略 | 编辑器功能 |

独立分组可声明为 `"ribbonGroup": {"id": "checks", "labels": {"zh-CN": "审查", "en-US": "Review"}}`。分组 ID 限 1 至 64 个英文字母、数字、下划线或连字符。同包多个命令使用相同 ID 和相同双语名称即可归到同一组。不同包的 ID 相互独立。声明分组的命令也须提供双语 `labels`。最后一条可用命令退出时，宿主移除分组。

### 功能区特殊符号

在清单的 `contributes.textSymbols` 中声明符号，可在对应编辑框的“更多符号”菜单中使用。把下面的 `dev.example.punctuation` 换成插件 ID，每个符号的 ID 在包内唯一。仅声明符号时无需入口页面或权限，宿主负责插入文本、记录撤销和保留草稿，插件收不到选区内容。

`scopes` 可选本地化 `localisation`、脚本 `script` 或两者。单符号替换选区。提供 `closingText` 时，两段文字包裹选区，空选区时光标停在中间。每段为 1 至 128 个字符的单行纯文本，不能全为空白。每包最多 32 项，所有活跃插件合计最多 128 项。

```json
{
  "contributes": {
    "textSymbols": [
      {
        "id": "dev.example.punctuation.arrow",
        "labels": { "zh-CN": "箭头", "en-US": "Arrow" },
        "scopes": ["localisation", "script"],
        "insertText": "→"
      },
      {
        "id": "dev.example.punctuation.quote",
        "labels": { "zh-CN": "引号", "en-US": "Quotes" },
        "scopes": ["localisation"],
        "insertText": "«",
        "closingText": "»"
      }
    ]
  }
}
```

### 仅提供脚本补全的插件

纯清单插件可以给现有 HOI4 脚本搜索添加自己的 trigger、effect 模板。此例只需 PowerShell 打包。将 `entrypoints` 写成 `{}`，省略权限。

创建 `script-completions/package/manifest.json`，用 UTF-8 保存以下完整文件。

```json
{
  "schema": "xia.extension.package.v1",
  "id": "dev.example.hoi4-script-completions",
  "name": "HOI4 Script Completion Examples",
  "version": "1.0.0",
  "publisher": "example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": {
    "minVersion": "0.2.0",
    "maxVersionExclusive": "1.0.0"
  },
  "games": ["hoi4"],
  "entrypoints": {},
  "contributes": {
    "scriptCompletions": [
      {
        "id": "dev.example.hoi4-script-completions.date-range",
        "kind": "trigger",
        "insertText": "AND = {\n    date > 1937.1.1\n    date < 1939.1.1\n}",
        "aliases": {
          "l_english": ["date_range", "between_dates"],
          "l_simp_chinese": ["日期范围", "在两个日期之间"]
        }
      },
      {
        "id": "dev.example.hoi4-script-completions.extra-research-slot",
        "kind": "effect",
        "insertText": "add_research_slot = 1",
        "aliases": {
          "l_english": ["extra_research_slot", "grant_research_slot"],
          "l_simp_chinese": ["额外科研槽", "增加研究槽"]
        }
      }
    ]
  }
}
```

在工作目录执行以下命令。通用打包脚本会计算 `manifest.json` 的 SHA-256，并在包源目录生成 `integrity.json`。

```powershell
powershell -NoProfile -File $packer -Source .\script-completions\package -Output .\dist\hoi4-script-completions-1.0.0.xiapack -Xiapack
```

1. 在「设置 → 扩展」安装本地包，启用 **HOI4 Script Completion Examples**。
2. 在 HOI4 测试工程打开一个国策，把光标放在 `available` 条件编辑器的空行。在现有代码搜索中选简体中文并搜索 `在两个日期之间`，再选英语并搜索 `date_range`，两次都能找到同一模板。选择结果会插入完整的 `AND` 块，判定日期严格晚于 1937 年 1 月 1 日且严格早于 1939 年 1 月 1 日。
3. 在 `completion_reward` 效果编辑器用对应语言搜索 `增加研究槽` 或 `extra_research_slot`，选择结果会插入 `add_research_slot = 1`。直接在字段中输入时，使用当前工程显示语言对应的别名。
4. 停用插件后重做查询，检查插件贡献的模板已移除。

每个 `id` 在同一插件内唯一。`trigger` 对应条件位置，`effect` 对应效果位置。`insertText` 填完整的 Clausewitz 文本，JSON 内每行换行写成 `\n`。`aliases` 使用 HOI4 本地化语言代码，搜索按所选语言匹配别名。

`modifier` 对应普通修正项。默认新增独立候选。使用相同的 `kind`、`id` 和 `"replace": true` 可以修改已有候选，保留作用域和原搜索词。第一个本地化别名用作说明。目标不存在时不会创建替代项。多包冲突时按包 ID 升序取第一份。停用后恢复下一份或原项。`cursorOffset` 从零开始按 UTF-16 计数，换行使用 LF，指定后支持按当前行缩进对齐制表符。未指定时原样插入并将光标放在末尾。变量解释条目不能覆盖候选，数组展开不能指定固定光标。参见[可打包词库示例](../../examples/xiapack-completion-dictionary/)。

更新时保留插件 `id`，将 `version` 升为 `1.0.1`，修改一个别名或模板，换个输出文件名重新打包。在已安装插件上执行「更新」，再检查补全结果。安装失败时检查包根目录是否有两份 JSON，修改清单后重新打包。找不到补全时检查插件是否启用、搜索语言是否与别名一致，以及光标是否位于对应脚本字段的语句开头。

### 给脚本加解释和可配置数组范围

在 `contributes.scriptCompletions` 的 `effect` 条目中加入 `explanation`。`effect` 填游戏或 Mod 中的命令，`text` 填各语言说明。再选一种匹配方式。

- `variable` 匹配精确变量名。
- `variableArray` 用一次声明描述连续槽位。例如 `{ "name": "party_pop_array", "start": 4, "end": 9 }` 覆盖 `^4` 至 `^9`，包含两端。`insertText` 写 `party_pop_array^{index}`。可选 `labels` 是按语言分组的名称数组，第一项对应 `start`。别名和说明会展开 `{index}` 与 `{label}`。缺失名称依次使用英文名称和源码变量名。每包展开后的补全总数最多 512 项。
- `temporaryVariable` 读取当前脚本中该调用之前可确定的临时变量数值。`effect` 要能解析为当前工程的 scripted effect，并且以 `yes` 调用。

说明可代入草稿里的 `{value}`、带符号的 `{signedValue}` 或换算的 `{percentagePoints}`。同一份清单同时供编辑器补全、代码解析浮窗和 AI 的 `xia_hoi4_lookup_script_definitions` 使用。AI 会收到当前工程生效的 `extensionRecipes`，包括模板与所依据的命令定义。完整清单、可打包示例与验收步骤见[红色之梦脚本语言包](../../examples/xiapack-mdard-script-language/README.md)。

### 使用宿主的 HOI4 脚本编辑器

在 `sdk.editor.context()` 返回 `supportsEmbeddedScriptEditor: true` 的文件编辑视图中，将控件挂到已连接的代码框容器。宿主使用该视图绑定的文件，提供内置编辑器的语法高亮、联想、悬停说明、区块解释和右键编辑菜单。

```js
const control = await sdk.ui.mountScriptEditor(container, {
  value: rule.condition,
  label: fieldLabel,
  kind: "trigger",
  field: "available",
  objectKind: "decision",
  objectId: rule.id,
  onChange(value) { updateRuleDraft(value) },
  signal: viewLifetime.signal,
})
```

`kind` 为整份脚本时填 `syntax`，效果、条件和修正区块分别填 `effect`、`trigger` 和 `modifier`。草稿从宿主恢复时用 `control.setValue(value)` 同步显示。视图或字段卸载时，调用 `control.dispose()` 或取消传入的 `AbortSignal`。清单需授予绑定文件的 `project.read`，并声明 `hoi4.script.completion`、`hoi4.source.inspect` 和 `hoi4.source.diagnostics`。更新草稿使用已有的绑定接口，写入 Mod 继续走宿主的预览与保存流程。BOP 示例同时展示了区块与整文件入口。[完整 SDK 契约](XIAPACK_CONTROLS.md#shared-hoi4-script-editor)

### 从扩展面板调用图片组件

在可见的扩展面板调用 `sdk.media.selectImage()`，拿到用户选中的 PNG、尺寸和当前视图内的 `selectionId`。需要进一步裁剪和加蒙版时，调用 `sdk.media.editImage({ selectionId, target: "flag" })`。编辑窗也可以直接选图，或从 `{ file, source }` 加载已打包或获准读取的工程图片。可预填 `layers.background`、`layers.mask`、`layers.overlay`，也可让用户在窗内替换。点击「使用图片」返回成品 PNG，取消返回 `null`。写入工程走已有二进制草稿审查。

内置模板声明使用 `contributes.imageStyles`，目标为 `leader`、`advisor`、`flag` 或 `radio`。同一个样式可从对应的内置编辑器选择，也可作为插件编辑窗的 `styleId`。自定义画布使用 `target: "image"` 并传宽高。完整调用示例、PSD 导出和打包步骤见[图片样式包](../../examples/xiapack-image-styles/README.md)。

## 五 普通 Skill

### 最小示例与完整文件

本例提供只读 README 审阅流程，不需要脚本或额外资料。目录只有一个必需文件：

```text
skills/
└─ demo-readme-review/
   └─ SKILL.md
```

#### skills/demo-readme-review/SKILL.md

```md
---
name: demo-readme-review
description: Use when reviewing a README for clarity and completeness without changing files.
version: "1.0.0"
host:
  minVersion: "0.2.2"
---

# README review

1. Prefer the README text supplied by the user. If none was supplied, read the current project's README.
2. Check whether it explains the purpose, prerequisites, installation, and first successful action.
3. Report exactly three actionable findings, ordered by their effect on a new reader.
4. For each finding, identify the unclear part and suggest a concrete replacement or addition.
5. Do not edit files, run builds, install software, or claim to have tested instructions.
```

目录名与 `name` 必须一致。使用小写字母、数字和单个横线分段，最长 64 个字符。`description` 必填，最长 1024 个字符。示例声明了可选的 Skill 版本和宿主下界。也可单独给出上界 `maxVersionExclusive`，或同时给出两端。范围按 SemVer 比较。

### 制作与打包

1. 建立上述目录，保存 `SKILL.md`。如需配套资料，可在 `references/` 或 `assets/` 放入 Markdown、JSON、PDF 或图片。
2. 可直接安装文件夹；需要分发 ZIP 时，在工作目录运行：

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-readme-review -Output .\dist\demo-readme-review-1.zip
if ($LASTEXITCODE -ne 0) { throw 'Skill packaging failed.' }
```

ZIP 根目录应直接出现 `SKILL.md`。本脚本采用这一种结构，不会附加 `skills/` 或其他外层目录。

### 安装与实际验证

1. 在“设置 → Skill”选择安装文件夹或压缩包，指向本例目录或 `dist\demo-readme-review-1.zip`，确认列表名称为 `demo-readme-review`。
2. 在一个已打开项目的 AI 工作区发送以下测试请求，并将 README 文本一起提供：

```text
使用 $demo-readme-review 审阅下面的 README，只报告三条改进，不修改文件：
Demo project
This project processes files.
Run it to start.
```

3. 检查输出是否恰好三条、是否指出目的/安装/首次使用的缺口，并确认没有文件修改。模型调用使用读者自己的已配置提供方。

### 更新与排错

保持目录和 `name` 不变，修改审查步骤，把示例的 `version` 升到 `1.0.1`，再通过已安装条目的「更新」导入新 ZIP。当前工程可继承全局启停状态，也可单独启用或停用。宿主范围、`games` 和 `modSupport` 都会影响当前工程能否使用此 Skill。

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-readme-review -Output .\dist\demo-readme-review-2.zip
if ($LASTEXITCODE -ne 0) { throw 'Skill update packaging failed.' }
```

- 列表不显示：核对文件名 `SKILL.md`、两行 `---`、UTF-8、名称与目录及 ZIP 根目录。
- 同名已安装：使用更新，不要重复安装或改名来覆盖原条目。
- Agent 没采用流程：显式使用上述 `$demo-readme-review` 名称，核对任务是否匹配描述以及安装列表状态。
- 没有新按钮：这是正常情况，Skill 提供 AI 工作方法，不增加界面命令。

Skill 安装在 `%LOCALAPPDATA%\XiaAgent\agent-skills\<name>`。文件夹和 ZIP 准入规则一致。打包 `.ps1`、`.py`、`.sh`、`.js` 或 `.exe` 会返回 `SKILL_FILE_TYPE_DENIED`。可在正文写明工程已有的验证命令。已安装包损坏时，设置页保留条目，可用同名有效包更新修复。[安装与故障说明](agent-skill-system.zh-CN.md)

## 六 Template Skill

模板沿用普通 Skill 的文件准入、游戏与 Mod 适配和启停规则。`locales` 和 `applicability` 的插件、编辑器、字段与 profile 条件需同时匹配。将编辑器设为 `hoi4.spirit`、字段设为 `/desc`，即可限定到民族精神的描述字段。`contract.variants` 可为匹配字段补充写作指引与示例。`template.json` 上限 64 KiB，整个模板包最多 32 个文件、合计 256 KiB。[模板示例与字段限制](agent-skill-system.zh-CN.md#template-skill)

Template Skill 同时需要 `SKILL.md` 与 `template.json`。本例生成分成“背景”“作用”的短描述，先使用通配适用范围，避免第一次测试被字段筛选排除。

```text
skills/
└─ demo-description/
   ├─ SKILL.md
   └─ template.json
```

### 完整文件

#### skills/demo-description/SKILL.md

```md
---
name: demo-description
description: Use when drafting a short description under an explicitly selected writing template.
---

# Short description

Use the supplied facts only. Follow the active template's sections and length.
Do not invent dates, characters, effects, or gameplay outcomes.
Return the requested draft text for review; do not save project files.
```

#### skills/demo-description/template.json

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "demo-description",
  "priority": 10,
  "locales": ["*"],
  "applicability": { "editors": ["*"], "fields": ["*"], "profiles": ["*"] },
  "contract": {
    "tone": ["简洁", "克制"],
    "perspective": "third_person",
    "maxChars": 200,
    "requiredSections": ["背景", "作用"],
    "forbiddenTerms": ["无敌"]
  }
}
```

### 制作与打包

保存两份文件后，在工作目录执行：

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-description -Output .\dist\demo-description-1.zip
if ($LASTEXITCODE -ne 0) { throw 'Template Skill packaging failed.' }
```

ZIP 根目录必须同时出现两个文件，不能只有 `template.json`。

### 安装与实际验证

1. 在“设置 → Skill”安装该 ZIP，确认条目被识别为有效 Template Skill，在当前隔离项目选择或绑定它。
2. 打开一个可生成描述的对象，在描述生成流程中要求：“只根据‘工厂完成设备检修，恢复生产’生成短描述，不增加其他事实。”
3. 检查输出包含“背景”“作用”，不超过 200 字符，不出现禁用词，且没有虚构新增事实。只检查草稿，不要求自动写入 Mod。
4. 最小示例使用通配范围；开始用于作品前再缩小编辑器、字段、语言和档案范围，避免影响其他生成任务。

### 更新与排错

保持三个名称一致，把 `maxChars` 改为 `120`，打包为 `demo-description-2.zip` 并更新原条目，再生成一次检查新限制。若仍绑定该模板，确认绑定的名称没有改变。

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-description -Output .\dist\demo-description-2.zip
if ($LASTEXITCODE -ne 0) { throw 'Template update packaging failed.' }
```

- 被识别为普通 Skill：检查同级是否缺少 `template.json`。
- 模板无效：核对 schema 为 v2、合法 JSON、非空 `name` 与对象形式 `contract`；文件最大 64 KiB。
- 有效但没有选中：检查当前项目绑定、适用语言/编辑器/字段/档案及 Mod 声明；不要通过改名制造多个相同模板。
- 已选择但输出不符合合同：确认实际生成流程使用了该模板，再修正合同或重生成并人工审查，不能把模型偶然输出当作硬性保证。

项目绑定不把模板写进 Mod，也不能绕过 Mod 不匹配。停止使用时解除绑定并删除相应条目。

## 七 桌宠包

每个动作选择自己的 `atlas`、`row` 与 `frames`。`triggers` 可把点击、计时或工作事件关联到动画、气泡、音效和状态更新。在 `hitboxes`、`stateVars`、`audio` 与 `soundPools` 中声明对应的区域、变量和音效。包内收录清单引用的素材及可选的 `soul.md`，角色音效和减少动态效果由用户控制。[两套图集、点击热区和声音的完整示例](xiadevpet-package-format.zh-CN.md)

### 最小示例与完整文件

本例生成一个圆形测试角色，用于确认图集、播放和安装流程；作者可再替换成自己的角色素材。无需下载图片，绘图脚本也在本文内。

```text
pet/
├─ Make-Atlas.ps1
├─ atlas-source.png
└─ package/
   ├─ pet.json
   ├─ atlases/
   │  └─ spritesheet.webp
   └─ soul.md
```

脚本生成绘图源稿 `atlas-source.png` 和发布图集 `atlases/spritesheet.webp`。打包时只选择 `package/`。本例用主图集展示 16 个视线方向。

#### pet/package/pet.json

```json
{
  "schema": "xia-agent.pet-pack.v3",
  "id": "demo-blue-dot",
  "version": "1.0.0",
  "author": "Demo Studio",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "1.0.0" },
  "displayName": "Demo Blue Dot",
  "description": "A generated starter pet for package verification.",
  "renderer": "spritesheet",
  "atlases": {
    "main": { "path": "atlases/spritesheet.webp", "cellWidth": 192, "cellHeight": 208, "columns": 8, "rows": 11 }
  },
  "lookDirections": { "atlas": "main", "startRow": 9 },
  "animations": {
    "idle": { "atlas": "main", "row": 0, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "runningRight": { "atlas": "main", "row": 1, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "runningLeft": { "atlas": "main", "row": 2, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "waving": { "atlas": "main", "row": 3, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "jumping": { "atlas": "main", "row": 4, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "failed": { "atlas": "main", "row": 5, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "waiting": { "atlas": "main", "row": 6, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "running": { "atlas": "main", "row": 7, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "reviewing": { "atlas": "main", "row": 8, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] }
  }
}
```

#### pet/package/soul.md

```md
# Demo Blue Dot

Be friendly and concise. Describe only work that actually happened.
This persona does not grant tools or permission to modify files.
```

#### pet/Make-Atlas.ps1

```powershell
param([Parameter(Mandatory = $true)][string]$Ffmpeg)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$encoder = (Resolve-Path -LiteralPath $Ffmpeg).Path
$package = Join-Path $PSScriptRoot 'package'
[IO.Directory]::CreateDirectory($package) | Out-Null
$png = Join-Path $PSScriptRoot 'atlas-source.png'
$atlasDir = Join-Path $package 'atlases'
[IO.Directory]::CreateDirectory($atlasDir) | Out-Null
$webp = Join-Path $atlasDir 'spritesheet.webp'
$bitmap = [Drawing.Bitmap]::new(1536, 2288, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$white = [Drawing.SolidBrush]::new([Drawing.Color]::White)
$dark = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(255, 30, 41, 59))
$pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(255, 30, 41, 59), 3)
$colors = @('#5AA9FF','#43B5E5','#6F9FFF','#8DABFF','#51C4D3','#A5AFC0','#7DAED9','#4DAFBD','#879AE8','#5AA9FF','#5AA9FF')
try {
  $graphics.Clear([Drawing.Color]::Transparent)
  $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  for ($row = 0; $row -lt 11; $row++) {
    $body = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($colors[$row]))
    try {
      for ($column = 0; $column -lt 8; $column++) {
        $x = $column * 192
        $bob = if ($row -ge 9) { 0 } else { [Math]::Sin($column * [Math]::PI / 4) * 4 }
        $y = $row * 208 + $bob
        $angle = (($row - 9) * 8 + $column) * [Math]::PI / 8
        $dx = if ($row -ge 9) { [Math]::Cos($angle) * 3 } else { 0 }
        $dy = if ($row -ge 9) { [Math]::Sin($angle) * 3 } else { 0 }
        $graphics.FillEllipse($body, [single]($x+38), [single]($y+42), 116, 116)
        foreach ($eyeX in @(69, 111)) {
          $graphics.FillEllipse($white, [single]($x+$eyeX-9), [single]($y+77), 18, 24)
          $graphics.FillEllipse($dark, [single]($x+$eyeX-4+$dx), [single]($y+85+$dy), 8, 12)
        }
        $graphics.DrawArc($pen, [single]($x+77), [single]($y+103), 38, 25, 15, 150)
      }
    } finally { $body.Dispose() }
  }
  $bitmap.Save($png, [Drawing.Imaging.ImageFormat]::Png)
} finally {
  $pen.Dispose(); $dark.Dispose(); $white.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
& $encoder -v error -nostdin -y -i $png -c:v libwebp -lossless 1 -compression_level 6 $webp
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $webp)) { throw 'WebP encoding failed.' }
Get-Item -LiteralPath $webp | Select-Object FullName, Length
```

### 制作与打包

1. 保存上述三个手写文件，确认 `package/` 只包含 Manifest 与人格，尚未生成 WebP 也正常。
2. 指定 FFmpeg 的实际路径生成图集，再打包：

```powershell
$ffmpeg = (Get-Command ffmpeg -CommandType Application -ErrorAction Stop).Source
powershell -NoProfile -ExecutionPolicy Bypass -File .\pet\Make-Atlas.ps1 -Ffmpeg $ffmpeg
if ($LASTEXITCODE -ne 0) { throw 'Pet image generation failed.' }
powershell -NoProfile -File $packer -Source .\pet\package -Output .\dist\demo-blue-dot-1.xiadevpet
if ($LASTEXITCODE -ne 0) { throw 'Pet packaging failed.' }
```

本例透明 WebP 为 1536 × 2288，单格 192 × 208。前九行对应九个动画，后两行对应 16 个视线方向。自绘角色可用 PNG 或 WebP，按实际图集填写路径和网格，只需声明 `idle`。

### 安装与实际验证

1. 从“设置 → 桌宠 → 导入桌宠包”安装 `dist\demo-blue-dot-1.xiadevpet`，选择 Demo Blue Dot。
2. 确认能显示圆形角色和轻微帧间移动，再检查左右移动、任务状态和视线方向；本例不含独立眨眼。
3. 切换内置角色再切回来，确认自定义角色仍在；减少动态效果由用户设置决定，不要误判为包丢失。

### 更新与排错

保留 `id`，把 `version` 更新为 `1.0.1`。修改绘图脚本颜色并重新生成素材，再打包为 `demo-blue-dot-2.xiadevpet`。重新导入后，设置页显示新版本，并加载这次导入的图集。

```powershell
$ffmpeg = (Get-Command ffmpeg -CommandType Application -ErrorAction Stop).Source
powershell -NoProfile -ExecutionPolicy Bypass -File .\pet\Make-Atlas.ps1 -Ffmpeg $ffmpeg
if ($LASTEXITCODE -ne 0) { throw 'Pet image generation failed.' }
powershell -NoProfile -File $packer -Source .\pet\package -Output .\dist\demo-blue-dot-2.xiadevpet
if ($LASTEXITCODE -ne 0) { throw 'Pet update packaging failed.' }
```

- 找不到 FFmpeg：检查参数是可执行文件的完整路径，不是目录；存在但编码失败时查看错误中是否缺少 `libwebp` 编码器。
- 无法使用 System.Drawing：脚本面向 Windows PowerShell 或 Windows 上的 PowerShell 7，不适用于未提供此绘图库的系统。
- 遇到网格错误时，用实际图集核对列数 × 单格宽度、行数 × 单格高度。每轴最多 4096 像素。
- 遇到未声明文件时，检查 `pet/package` 内的路径。图集放入 `atlases/`，音频放入 `audio/`，两者都要在清单声明。
- 遇到解码错误时，确认图像实际编码与 PNG/WebP 后缀一致。ZIP 文件及展开内容各限 32 MiB，最多 128 个条目，`pet.json` 限 64 KiB。
- 人格没有变化：检查用户是否设置了人格覆盖；恢复预设后才会重新使用包内 `soul.md`。

同 ID 导入失败时原包保留，内置角色 ID 不可覆盖。停止使用时切换其他角色，再移除自定义角色；窗口置顶、穿透和跟随仍由用户控制。

## 八 主题包

### 先做最小主题

本例只使用配色令牌，不需要图片、CSS 或场景脚本，导入后即可改变颜色。建立以下唯一文件：

```text
theme/
└─ package/
   └─ manifest.json
```

#### theme/package/manifest.json

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "midnight-blue",
    "version": "1.0.0",
    "label": "Midnight Blue",
    "colorScheme": "dark",
    "tokens": {
      "appBg": "#10151d",
      "titlebarBg": "#151c26",
      "panel": "#1b2430",
      "text": "#e7edf5",
      "accent": "#5aa9ff"
    }
  }
}
```

这份内容放在包根目录 `manifest.json`。`theme.version` 必须是 SemVer，`theme.author` 可省略。声明 `theme.host` 时，同时给出 `minVersion`（含）和 `maxVersionExclusive`（不含）。五个颜色令牌全部必需。主题 ID 使用 2 至 48 个小写字母、数字或横线，并以字母或数字开头。

### 增加素材与场景

1. 将背景、装饰和图标放在 `assets/`，在 Manifest 中配置对应槽位。背景和装饰使用 PNG、JPEG 或 WebP。图标还支持受限的静态 SVG。主题可在 `fonts` 中声明 `assets/fonts/` 下的 WOFF2 字体。
2. 需要样式表时用 `theme.stylesheet` 指向 `runtime/` 内 CSS。样式作用于选中主题的应用根节点，不能通过 `url()`、`@import` 或 `@font-face` 另行加载资源。
3. 需要演出时用 `theme.scenes` 声明 HTML、可选 CSS、脚本和素材。场景脚本打包为普通脚本，运行在独立沙箱。
4. 装饰场景可放在启动、首页、项目栏、AI 区和工作区；需要交互的小组件使用 `sidebarWidget` 或 `agentWidget`，`height` 为 72–240 CSS 像素的整数，默认 112。用 `data-xia-theme-surface` 定位宿主公开的样式区域。[全部槽位与词表](xiadev-theme-pack.zh-CN.md)
5. 交互启动场景可声明 `interactive: true`，完成时发送 `xia-theme:startup-complete` 消息。用户仍可跳过，宿主在 120 秒后结束启动演出。

场景可读取 `xiaTheme` 提供的槽位、语言、色彩体系、减少动态效果状态及声明素材。它不能读取主页面、项目文件、Tauri 或插件 RPC，也没有任意网络接口。需要真正的项目功能应制作 XIAPACK。

### 制作与打包

1. 将完整 JSON 保存到上述 `manifest.json`，不要新建空的 `assets/`、样式表或场景文件。
2. 在工作目录执行：

```powershell
powershell -NoProfile -File $packer -Source .\theme\package -Output .\dist\midnight-blue-1.xiadev-theme
if ($LASTEXITCODE -ne 0) { throw 'Theme packaging failed.' }
```

### 安装与实际验证

1. 在“设置 → 外观 → 外挂主题”导入 `dist\midnight-blue-1.xiadev-theme` 并选择 Midnight Blue。
2. 检查背景、面板、文字与强调色；在主窗口和设置窗口分别检查文字对比、控件悬停、聚焦、禁用及错误状态。
3. 切回内置主题，再切回本主题，确认恢复正常。本例没有启动演出，不能以“没有动画”判断安装失败。

### 更新与排错

保持 `theme.id` 不变，将 `theme.version` 升至 `1.0.1`，把 `accent` 改为 `#ff8a3d`，输出为 `midnight-blue-2.xiadev-theme` 后再次导入。外观设置应显示新版本，选中后强调色应变为橙色。移除前切换到其他主题，再在同一设置区域删除自定义项。

```powershell
powershell -NoProfile -File $packer -Source .\theme\package -Output .\dist\midnight-blue-2.xiadev-theme
if ($LASTEXITCODE -ne 0) { throw 'Theme update packaging failed.' }
```

- 找不到清单：解压后应直接看到 `manifest.json`，不能先出现 `theme/` 或 `package/`。
- 缺少颜色：核对五个必需令牌及合法颜色值；不要用未知字段名代替令牌。
- 导入后颜色没变：核对当前选中主题与 `theme.id`，确认没有只完成导入而仍使用另一主题。
- 文字不可读：调整背景、文字、强调色及素材覆盖强度，再检查各状态。
- 自己扩展场景后不生效：核对场景槽位、`runtime/` 路径、脚本打包方式和减少动态效果；启动内容要在下一次出现启动页时检查。

普通主题与高级场景包配额不同：普通包最大 8 MiB，高级媒体或场景包最大 64 MiB。不要把高级配额用于解释静态图标或其他单项配额。

常见导入问题是缺少必需令牌、ZIP 多套目录、路径不在规定目录、图片实际格式不符或超限。只有部分样式没生效时，先核对令牌与槽位名；文字不清时调整对比度与背景覆盖强度。

## 九 语言包

本例新增一个日语测试语言，只翻译设置标题及两个通用动作，其他文字回退为英语。测试语言 ID 使用 `ja-x-sdk`，不会覆盖内置语言。

```text
language/
└─ package/
   ├─ manifest.json
   └─ translations.json
```

### 完整文件

#### language/package/manifest.json

```json
{
  "schema": "xia-agent.language-pack.v1",
  "language": {
    "id": "ja-x-sdk",
    "label": "日本語 SDK Demo",
    "direction": "ltr",
    "fallback": "en-US"
  },
  "hoi4": {
    "localisation": { "locale": "l_english", "folder": "english" }
  }
}
```

#### language/package/translations.json

```json
{
  "settings": { "title": "設定" },
  "common": { "cancel": "キャンセル", "save": "保存" }
}
```

### 制作与打包

1. 保存两份完整 JSON。`hoi4.localisation` 必填；本例明确使用英语 YML，不会凭空创建日语 HOI4 语言。
2. 在工作目录执行：

```powershell
powershell -NoProfile -File $packer -Source .\language\package -Output .\dist\ja-sdk-1.xiadev-language-pack
if ($LASTEXITCODE -ne 0) { throw 'Language packaging failed.' }
```

### 安装与实际验证

1. 在设置的语言包导入入口安装 `dist\ja-sdk-1.xiadev-language-pack`，再选择 日本語 SDK Demo。
2. 打开设置，标题应显示“設定”；使用相应通用动作的取消和保存文字应显示“キャンセル”“保存”，未翻译内容应回退为英语。
3. 分别检查主窗口和设置窗口，以及 HOI4 显示/写入语言默认映射；该包不会自动翻译 Mod 文件。

### 更新与排错

保留 `language.id`，把设置标题改为“設定 改訂版”，输出名改为 `ja-sdk-2.xiadev-language-pack`，再次打包、导入并检查标题。卸载正在使用的包会切回默认语言；内置 `zh-CN`、`en-US` 不允许被覆盖或卸载。

```powershell
powershell -NoProfile -File $packer -Source .\language\package -Output .\dist\ja-sdk-2.xiadev-language-pack
if ($LASTEXITCODE -ne 0) { throw 'Language update packaging failed.' }
```

- 被当成普通 ZIP 或无法选择：核对输出后缀完整为 `.xiadev-language-pack`，不是隐藏的 `.zip` 后缀。
- 导入时缺字段：检查两个根文件、schema、语言 ID 和 HOI4 映射，而不是把翻译对象直接当 Manifest。
- 某些文字仍为英语：本例只有三个键，这是回退机制；完整翻译应继续填写软件已有资源键。
- 新键不显示：检查键名和层级，不能自创键来替换已有键；带变量的翻译应保留原插值名称。
- 提示不安全键：删除 `__proto__`、`prototype`、`constructor` 等字段，不可绕过校验。

界面语言、HOI4 显示语言和写入语言是不同设置，语言包映射提供默认选择，不会替 Mod 自动翻译文本。日语等没有对应游戏语言的包需要明确选择映射目标。

`window.xiaI18n` 是宿主页面的集成接口，不是沙箱插件可以直接访问的公共 RPC。普通作者用资源包安装即可。

## 十 适配声明与共同边界

### 声明适用游戏

XIAPACK 的 `manifest.json` 使用 `"games": ["hoi4"]`，Skill 的 `SKILL.md` 在 YAML frontmatter 使用 `games: [hoi4]`。数组可以包含多个游戏 ID，按当前工程的游戏 ID 精确匹配。夏语智能体目前提供的游戏工作区是 `hoi4`（钢铁雄心4）。

插件必须填写至少一个游戏 ID。通用 Skill 可以省略 `games`。填写后，只有打开匹配游戏的工程时才可使用该组件；同时填写 `modSupport` 时，两项都需要匹配。组件安装后可在设置中查看它声明的游戏。

### 声明支持哪个 Mod

普通 Skill、模板 Skill 和 XIAPACK 插件共用 `modSupport`。**把声明写在功能所依赖的那一层。** 如果功能适用于千禧黎明本体，就声明千禧黎明。若功能依赖红色之梦独有的脚本，就只声明红色之梦。

宿主先匹配当前 Mod，再沿工程实际选用的依赖向上查找，包括已加载的间接依赖。只安装在磁盘上、尚未解析的依赖和无关的同名目录都不能让组件生效。这里假定组件已启用，游戏及其他条件均匹配。

| 打开的工程 | 声明千禧黎明 2.0.3 | 声明红色之梦 0.10 | 仅声明原版 |
| --- | --- | --- | --- |
| 千禧黎明 2.0.3 | 可用 | 不可用 | 不可用 |
| 红色之梦 0.10，已加载千禧黎明 2.0.3 | 可用 | 可用 | 不可用 |
| 另一个只依赖千禧黎明 2.0.3 的子 Mod | 可用 | 不可用 | 不可用 |
| HOI4 原版游戏根目录 | 不可用 | 不可用 | 可用 |

#### 插件写在 manifest.json

把下面两个顶层字段合入已有的 API 2.0 清单，保留插件自己的版本、权限和功能声明。此例适用于千禧黎明及依赖该版本的子 Mod。

```json
{
  "games": ["hoi4"],
  "modSupport": {
    "mods": [{ "workshopId": "2777392649", "version": "2.0.3" }]
  }
}
```

#### 普通 Skill 写在 SKILL.md

下面是一份仅面向红色之梦及其下游子 Mod 的 `SKILL.md`。在 `red-dream-events/` 目录中保存文件。工坊 ID 和版本用引号包起来，确保 YAML 把 `"0.10"` 保留为字符串。

```markdown
---
name: red-dream-events
description: 为红色之梦撰写事件正文，核对所选开局的党派名称。
games: [hoi4]
modSupport:
  mods:
    - workshopId: "2793633114"
      version: "0.10"
---

按事件日期核对当前国家的执政党和党名。缺少依据时标出待确认项。
```

#### 模板 Skill 沿用同一份 SKILL.md

要把上面的 Skill 用作事件文案模板，在同一目录增加 `template.json`。Mod 范围仍写在 `SKILL.md`。模板的 `applicability` 进一步限定编辑场景。自动选择、手动指定和工程绑定都要满足这些条件。

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "red-dream-events",
  "applicability": { "editors": ["hoi4.event"] },
  "contract": {
    "tone": ["纪实"],
    "perspective": "third_person",
    "maxChars": 220
  }
}
```

要让这两种 Skill 适用于千禧黎明及其子 Mod，将 `SKILL.md` 中的工坊 ID 和版本替换为插件示例里的值，并相应调整内容。已有正确父 Mod 声明的组件无需逐个列出子 Mod。

#### 身份、版本和多项声明

- 每项按 `workshopId` → `modId` → `name` 的顺序选取第一个已填写的标识，分别对应描述文件的 `remote_file_id`、`mod_id` 和显示名称。选中的 ID 缺失或不符时，该项匹配失败。需要独立的名称匹配时，另写一项。
- `mods` 最多 64 项，任一项匹配即可。把千禧和红梦各列一项会让组件在千禧本体也可用。只适配红梦时只列红梦。
- 身份和 `version` 必须匹配同一层。上例若按千禧 ID 匹配，就核对千禧的 `2.0.3`。把红梦的 `0.10` 配给千禧 ID 会匹配失败。省略 `version` 表示不限 Mod 版本。填写时按描述文件的 `version` 标签精确比较，忽略首尾空白和大小写。版本范围、游戏的 `supported_version` 和组件自身版本均不参与。
- 省略整个 `modSupport` 表示不限 Mod。仅支持原版时写 `"modSupport": { "vanilla": true }`。同时填写 `vanilla: true` 和 `mods` 可兼顾原版及指定 Mod。空对象无效。

#### 在子 Mod 中验收

1. 用支持单向继承的宿主分别打开父工程、子工程和无关工程，对照上表检查入口。子工程里看不到组件时，先核对工程已选用的父层、描述文件版本和启用状态。管理页仍会列出已安装但当前不适用的组件。
2. 模板还要核对编辑器、字段、语言和工程绑定。插件还要核对入口声明、文件范围和当前选用的实现。
3. 子 Mod 可以改写父 Mod 的脚本。插件用 `scope: "effective"` 读取实际生效内容，并检查 `sourceLayer` 和 `writable`。父层保持只读，写入按下一节的工程覆盖与草稿流程处理。适配声明不会增加权限。

详见[共享声明 Schema](../../packages/xiapack-sdk/schemas/mod-support.schema.json)、[插件入口规则](XIAPACK_PLUGIN_SYSTEM.zh-CN.md#声明-mod-适配范围)和 [Skill 选择规则](agent-skill-system.zh-CN.md#声明-mod-适配范围)。

### 工程读写与资源来源

`project.readText`、`project.readBinary` 和 `project.listFiles` 默认读取当前工程。API 2.0 用 `scope: "effective"` 读取覆盖顺序及 `replace_path` 生效后的资源。读取结果或分页的 `items` 给出 `sourceLayer` 和 `writable`。若同路径目标只存在于继承层，先通过宿主核验来源并建立当前工程副本，再读取该副本的指纹作为批量草稿的 `expectedFingerprint`。本地化按语言和键归属路由。

插件的保存配置、文件范围、草稿版本和权限必须一致。用户确认后的保存结果以宿主回执为准；更新本地 UI 的“已保存”文字不是写盘证据。

### 状态与清理

插件应局部更新控件，处理撤销恢复、语言变化和文件变更；离开编辑器、项目切换或停用时释放监听和任务。主题场景与桌宠规则也要遵守各自的隐藏、切换和卸载生命周期。

MCP 服务器、模型提供方和账户连接属于设置中的服务集成，不是上述资源包格式。组件包不能靠写入一个名称就自动取得外部连接或系统权限。

## 十一 导入失败与发布前检查

| 现象 | 排查顺序 |
| --- | --- |
| 找不到入口文件 | 解压检查根目录，再核对规定文件名与大小写 |
| 显示不支持的格式 | 核对后缀、真实容器、schema 和格式版本，不要只改后缀 |
| 插件安装后没有入口 | 查看是否启用，再看文件模式、游戏、Mod 声明和贡献项 |
| 插件 RPC 被拒绝 | 检查 capability、glob、profile、实例与当前项目，不要绕过宿主 |
| 安装更新后像旧版本 | 核对稳定 ID、实际安装版本、当前选择和资源来源 |
| 模板未应用 | 检查游戏、Mod、语言、编辑器、字段、档案与项目绑定 |
| 桌宠或主题只在部分状态异常 | 分别检查基础动作、触发条件、主题槽位、控件状态及减少动态效果 |
| 保存后原工程没有变化 | 区分草稿保存、当前 Mod 写入、继承来源与工程导出 |

发布前至少完成一次安装、核心操作、同身份更新、切换或停用及删除检查。插件还要覆盖外部文件冲突和项目切换；主题检查浅色或深色体系中的各控件状态；语言包检查变量与缺失键；桌宠检查全部必需动画。

应用尚处开发阶段，应按当前唯一数据契约制作并保留作者源文件。不要将旧 schema、旧安装缓存或旧草稿当作必须持续支持的公开接口。

## 十二 交付与验收记录

交付时应提供原始目录、打包后的文件、必要依赖版本、安装与更新步骤，以及实际完成的验证结果。生成图集脚本、插件源码和构建脚本应作为作者源文件保留，但不能误装进只接受规定文件的资源包。

| 验证层次 | 可以说明什么 |
| --- | --- |
| JSON、YAML、路径与摘要检查 | 内容格式和包结构正确 |
| 插件构建与模拟宿主测试 | 脚本可打包，并按协议处理草稿和消息 |
| 桌面应用实际安装与操作 | 当前构建中可以安装、选择或启用，并完成操作 |
| 真实项目或游戏测试 | 相应项目、场景与资源来源下的效果符合需求 |

不能把第一层成功写成全部验收通过。模型输出、原生窗口表现或游戏逻辑没有实际测试时，直接标明未验证。

交给其他 AI 执行时，明确要求它使用本文完整文件，不省略 Manifest 元信息、不用占位摘要、不虚构图片资源；只在自己新建的工作目录中构建，在隔离测试工程中安装验证，不操作正式 Mod。遇到缺依赖、权限拒绝、冲突或校验失败时保留精确错误，修正后重新打包，不扩大权限绕过问题。

## 只读文本模板

API 2.0 的 `contributes.textTemplates` 向指定槽位提供只读 UTF-8 文本。每包最多 32 项，包内 ID 唯一。资源放在 `assets/` 内，路径各段使用英文字母、数字、下划线、点或短横线，首字符不能是点。单文件最多 1 MiB，不含 NUL。文件随包纳入完整性清单。宿主列出已启用、依赖满足且适用于当前上下文的选项。新建工程尚无目标 Mod，应声明支持 `hoi4` 并避免仅针对特定 Mod 的匹配条件。选项不授予文件写入或代码执行权限。

下面是一份纯文本插件的 `package/manifest.json`。发布前请填写自己的标识、作者、许可和测试过的宿主版本。新建世界的「开局法律」使用 `hoi4.world.laws` 槽位。选择插件预设会完整替换本次生成的内置模板，其他工程和默认选项保持原样。

```json
{
  "schema": "xia.extension.package.v1",
  "id": "org.example.world-laws",
  "name": "World laws",
  "version": "1.0.0",
  "publisher": "Example",
  "license": "UNLICENSED",
  "apiVersion": "2.0",
  "games": ["hoi4"],
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "0.3.0" },
  "entrypoints": {},
  "contributes": {
    "textTemplates": [{
      "id": "custom",
      "slot": "hoi4.world.laws",
      "asset": "assets/laws.txt",
      "labels": { "zh-CN": "自定义法律", "en-US": "Custom laws" },
      "translations": {
        "l_simp_chinese": { "civilian_economy": "民用经济", "civilian_economy_desc": "优先保障民用生产。" },
        "l_english": { "civilian_economy": "Civilian economy", "civilian_economy_desc": "Prioritize civilian production." }
      }
    }]
  }
}
```

将[内置模板](../../packages/hoi4-map-generation/world_laws.txt)复制到 `package/assets/laws.txt` 后修改。仓库和作者包都包含这份文件。文件应包含完整 `ideas = { … }`，分类须在目标游戏的 `common/idea_tags` 中有定义。每个 `law = yes` 组须有且仅有一个 `default = yes` 的法案。生成器用这些 ID 初始化国家，保留文件正文和注释。可选的 `translations` 为模板提供多语言文本。法律模板只接受本文件定义的 ID 和对应的 `_desc`。改名时同步修改翻译键。生成器为每种语言写入带 UTF-8 BOM 的 `localisation/replace/world_laws_l_*.yml`，工程所选语言缺少的条目采用插件提供的英语文本。未提供翻译的原版 ID 继续使用游戏本地化。自定义图标和其他脚本依赖由作者提供。模板不可用时创建失败，不会自动替换成其他模板。
