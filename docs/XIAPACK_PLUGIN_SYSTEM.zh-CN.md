# XIAPACK 插件系统

[English](XIAPACK_PLUGIN_SYSTEM.md) | **简体中文**

XIAPACK 是夏语智能体的第三方功能扩展格式。插件以 `.xiapack` 包安装，可以贡献文件识别、对象类型、GUI 编辑器、命令、诊断器和导出器，但不能直接进入主 WebView，也不能绕过宿主访问磁盘或提交 Mod 修改。

| 项目 | 当前值 |
| --- | --- |
| 包扩展名 | `.xiapack` |
| Manifest schema | `xia.extension.package.v1` |
| Host API | `1.0` |
| UI runtime | 沙箱 iframe + `postMessage` RPC |
| 安装来源 | 用户选择的本地包 |
| 平台状态 | 内测技术预览 |

> 夏语智能体尚未公开应用源码和独立 SDK 发行包。本说明记录当前已实现协议；公开 SDK、JSON Schema、参考插件和兼容性测试将在程序稳定并开源时一并发布。

## 1. 插件不是什么

夏语有多种扩展机制，它们的权限和用途不同：

| 类型 | 用途 | 是否执行 UI 代码 | 是否接触项目文件 |
| --- | --- | --- | --- |
| XIAPACK | 编辑器、命令、诊断、导出与受控 Agent 能力 | 是，运行在沙箱中 | 只能通过声明权限的 Host RPC |
| Skill | 为 AI 提供知识、提示和可复用工作流 | 否 | 由 Agent 工具权限决定 |
| 语言包 | 增加界面翻译 | 否 | 否 |
| 主题包 | 增加视觉主题 | 否 | 否 |
| 桌宠包 | 增加角色动画和角色资料 | 否 | 否 |

XIAPACK 不是 Node 插件、Tauri 插件或动态链接库。V1 明确拒绝 `.exe`、`.dll`、`.msi`、`.bat`、`.cmd`、`.ps1`、`.com` 和 `.scr` 等原生载荷。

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

最小包结构：

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
└─ ui/
   ├─ index.html
   ├─ extension.js
   └─ extension.css
```

可选签名包：

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
├─ signature.ed25519
└─ ui/...
```

`.xiapack` 本身是 ZIP 容器。安装器当前执行以下检查：

- 压缩包不超过 64 MiB；
- 解压后总大小不超过 64 MiB；
- 最多 256 个条目；
- 单个条目不超过 16 MiB；
- `manifest.json` 不超过 256 KiB；
- `integrity.json` 不超过 512 KiB；
- 禁止绝对路径、反斜杠、盘符、空路径段、`.` 和 `..`；
- 禁止符号链接、重复路径和 Windows 大小写碰撞；
- 禁止原生可执行载荷；
- `integrity.json` 必须完整覆盖除自身和签名外的所有文件；
- 解压时逐文件复算 SHA-256，校验完成前不会进入正式包目录。

包先解压到 staging，全部通过后再原子移动到：

```text
%LOCALAPPDATA%\XiaAgent\extensions\packages\<extension-id>\<version>
```

安装状态由同目录下的 SQLite 注册表统一管理，Mod 目录中不会出现插件包、注册表或运行日志。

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
  "apiVersion": "1.0",
  "host": {
    "minVersion": "0.2.0",
    "maxVersionExclusive": "1.0.0"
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
      "capability": "project.draft.propose",
      "patterns": ["common/bop/**/*.txt"]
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
| `apiVersion` | 当前只能为 `1.0` |
| `host` | 宿主最低版本与不包含上界，安装时按 SemVer 检查 |
| `games` | 至少声明一个游戏 ID |
| `entrypoints` | UI 入口必须位于 `ui/` 下并以 `.html` 结尾 |

`activationEvents` 已进入数据结构，但当前运行时仍以“已启用状态 + contribution 匹配”为实际激活条件；不要依赖该字段实现延迟激活语义。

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

签名是可选的：

1. Manifest 的 `publisherKey` 保存 Base64 编码的 Ed25519 公钥；
2. `signature.ed25519` 保存对原始 `integrity.json` 字节签名后的 Base64 文本；
3. 安装器验证签名并记录 `verified` 或 `unsigned` 状态；
4. 存在签名但公钥缺失、编码错误或签名无效时，安装会失败。

当前公钥由 Manifest 自身携带，因此签名能证明“包内容与该密钥一致”，但不能独立证明发布者现实身份。平台级发布者信任目录、密钥撤销和市场分发仍未开放。

## 5. 权限模型

权限默认拒绝。未声明的 RPC 会返回权限错误；带文件范围的权限还必须通过 glob 匹配。

| Capability | 范围 | 能力 |
| --- | --- | --- |
| `project.read` | 必须声明 `patterns` | 分页列出并读取匹配的 UTF-8 项目文本 |
| `project.draft.propose` | 必须声明 `patterns` | 为匹配文件提出单文件或批量文本草稿 |
| `hoi4.clausewitz.ast.query` | 无文件 glob | 使用宿主解析器解析 Clausewitz 候选文本 |
| `hoi4.localisation.read` | 无文件 glob | 按当前项目资源层解析本地化 key |
| `hoi4.script.completion` | 无文件 glob | 使用宿主 HOI4 脚本补全 |
| `hoi4.source.inspect` | 无文件 glob | 检查光标位置的脚本语义和引用 |
| `hoi4.source.diagnostics` | 无文件 glob | 请求宿主的文件诊断 |
| `hoi4.catalog.query` | 无文件 glob | 分页查询 modifier、trait 等宿主目录 |

路径权限还有两条硬限制：

- glob 不能指向 `.git/` 或 `.xia-*` 私有目录；
- 读取与草稿目标必须位于当前项目根目录内，符号链接和逃逸路径会被拒绝。

`project.draft.propose` 不等于 `project.write`。V1 没有直接写权限，也不存在启动进程、Shell、任意网络或密钥访问权限。

## 6. Contribution 类型

| Contribution | 作用 |
| --- | --- |
| `objectTypes` | 声明新的领域对象类型 |
| `objectProviders` | 声明对象类型与项目文件来源的关系 |
| `editors` | 注册独立、替换、增强或后备 GUI 编辑器 |
| `commands` | 向宿主动作注册表贡献命令 |
| `validators` | 提交结构化诊断结果 |
| `exporters` | 生成由用户选择位置保存的导出文件 |

`commands`、`validators` 和 `exporters` 的 ID 必须使用插件 ID 作为命名空间，例如：

```text
com.example.hoi4-bop-editor.validate
```

编辑器支持四种文件打开模式：

| 模式 | 行为 |
| --- | --- |
| `standalone` | 作为独立工作区入口，不依赖当前文件 |
| `replace` | 匹配文件时作为主编辑器，优先于内置路由 |
| `augment` | 保留原编辑器，在侧栏增加插件面板 |
| `fallback` | 没有更高优先级替换项时接管文件 |

多个插件同时匹配时按 `priority` 从高到低排序，允许范围为 -1000 到 1000。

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

插件不能直接发起 HTTP/WebSocket 请求。与宿主的通信只能通过 `xiadev-extension-v1` 的 `postMessage` RPC。每个 frame 都有独立 `instanceId` 和递增 `generation`，旧 frame 或伪造实例发出的消息会被拒绝。

## 8. Host RPC

SDK 当前提供通用 `call(method, params)`，以及编辑器文档会话的便捷封装。

```js
const client = createXiapackRpcClient()

const context = await client.editor.context()
const snapshot = await client.call("project.readText", {
  file: context.file,
})

await client.editor.updateDocument({
  file: context.file,
  content: nextContent,
  expectedFingerprint: snapshot.fingerprint,
  dirty: true,
})

client.editor.onRestore(({ content, dirty }) => {
  // 响应宿主撤销、重做或草稿恢复
})
```

### 8.1 当前 RPC 清单

| Method | 说明 |
| --- | --- |
| `host.getContext` | 返回游戏、语言、插件、编辑器、当前文件、文档草稿和领域快照信息 |
| `host.updateDocument` | 更新宿主管理的当前文档草稿 |
| `host.clearDocument` | 丢弃当前文档草稿 |
| `project.listFiles` | 按授权 glob 分页列出项目文件，每页最多 500 条 |
| `project.cancelList` | 取消正在进行的文件枚举 |
| `project.readText` | 读取授权范围内的 UTF-8 文本和 SHA-256 指纹 |
| `hoi4.clausewitz.parse` | 使用宿主解析器解析候选文本 |
| `hoi4.localisation.resolve` | 解析最多 256 个本地化 key |
| `hoi4.script.complete` | 请求 HOI4 脚本补全 |
| `hoi4.source.inspect` | 请求光标语义检查 |
| `hoi4.source.diagnostics` | 请求文件级诊断 |
| `hoi4.catalog.query` | 查询 modifier 或 trait 目录，每页最多 100 条 |
| `draft.proposeText` | 预览并请求提交单文件草稿 |
| `draft.proposeBatch` | 预览并请求提交最多 64 个文件的批量草稿 |
| `validator.report` | 向宿主提交最多 500 条匹配声明范围的诊断 |
| `exporter.produce` | 生成导出数据，并由用户选择工程外保存位置 |

项目文本、候选脚本和单个宿主文档会话当前限制为 2 MiB、2 MiB 和 8 MiB。超出限制时插件应使用分页、摘要或领域目录 RPC，而不是尝试传输整个大型工程。

## 9. 宿主管理的文档会话

文件编辑器不自行维护保存协议。调用 `host.updateDocument` 后，草稿进入宿主的项目隔离文档会话，并自动接入：

- 顶栏保存、全部保存与脏状态；
- 关闭标签页前确认；
- 撤销和重做；
- Agent 当前编辑器上下文；
- 项目切换隔离；
- 文件指纹冲突检查；
- 保存成功后的项目增量刷新。

撤销历史当前每个文档保留最多 10 个快照。宿主通过 `document.restore` 事件把撤销、重做或恢复后的内容发回插件 UI。

如果编辑器在 Manifest 中声明 Agent 配置：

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
  → project.draft.propose 权限复检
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

1. 用户在设置中选择本地 `.xiapack`；
2. 宿主校验包结构、版本范围、完整性和可选签名；
3. 通过 staging 原子安装并写入 SQLite 注册表；
4. 新插件保持“已安装、未启用”；
5. 设置页展示发布者、许可证、签名状态和逐项权限；
6. 用户确认后才能启用。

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

### 已实现

- 本地安装、启用、停用、更新和删除；
- Manifest、宿主版本、文件完整性与可选 Ed25519 签名验证；
- SQLite 单一注册表和同 ID 单活跃版本；
- 沙箱 UI、独立 CSP 和实例代际校验；
- 对象、编辑器、命令、验证器和导出器 contributions；
- 权限范围内的文件读取、AST、本地化、补全和 Source Intelligence；
- 宿主管理的草稿、顶栏保存、撤销重做和 Agent 编辑适配；
- 单文件与批量预览、确认、备份、原子提交和回滚；
- BOP 可视化编辑器参考实现。

### 尚未作为公开能力提供

- 插件市场、远程仓库和自动更新源；
- 平台发布者身份认证、密钥撤销和信任目录；
- 插件依赖解析；
- WASM 或其他后台计算运行时；
- 原生二进制、DLL、Shell 和任意进程能力；
- 插件自己的网络访问；
- 崩溃配额与自动隔离区；
- 稳定发布的公共 SDK 包和完整兼容性承诺。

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
