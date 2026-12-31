# 夏语智能体（XiaYu Agent）

[English](README.md) | **简体中文**

[官方网站](https://xiavoiceagent.com/) · [软件使用说明书](docs/guides/USER_MANUAL.zh-CN.md) · [文档导航](docs/README.md) · [下载 XIAPACK 作者工具包](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip)

夏语智能体是一款面向《钢铁雄心 IV》Mod 作者的 Windows 本地工作台。你可以在当前 Mod、父 Mod、DLC 和游戏本体之间追踪定义，编辑国策树，让 AI 查找引用，在保存前核对源码和差异。

**使用软件**请从[使用说明书](docs/guides/USER_MANUAL.zh-CN.md)开始。夏语智能体桌面应用保持闭源。[MIT 许可证](packages/xiapack-sdk/LICENSE)适用于[扩展 SDK](packages/xiapack-sdk/)。GitHub ZIP 提供开发工具和文档。

## 制作插件

完整解压 ZIP，在包含 `build-xiapack.mjs` 的目录打开 PowerShell。[工具包入门](AUTHOR_KIT.md)带你完成构建、安装、验证和更新。清单中的 `apiVersion` 填 `"2.0"`，随包 SDK 的版本是 `2.0.2`。

| 想做什么 | 从这里开始 |
| --- | --- |
| 只用 PowerShell 制作脚本补全 | [清单和打包方法](examples/xiapack-script-completions/README.md) |
| 在工具菜单里加一条命令 | [CSV 工作台](examples/xiapack-api-2-workbench/README.md) |
| 用 `@` 调出地图选择、表单或抽屉 | [源码内联工具](examples/xiapack-inline-tools/README.md) |
| 让模型查询脚本效果 | [只读查询工具](examples/xiapack-agent-tools/README.md) |
| 做一个支持撤销和保存的编辑器 | [最小注释编辑器](docs/guides/CUSTOMIZATION_SDK.zh-CN.md#最小示例的效果与完整文件) |

制作界面插件需要 Node.js 24 和 npm。权限、沙箱和草稿审查见 [XIAPACK 插件规范](docs/guides/XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。制作 Skill、主题、桌宠或语言包可查阅[自定义组件指南](docs/guides/CUSTOMIZATION_SDK.zh-CN.md)。

![夏语智能体工作区](https://static.trotskyism666.cn/xia-agent-object-storage-20260816-212602/screenshots/%E5%B7%A5%E4%BD%9C%E5%8C%BA.webp)

## 设计目标

夏语智能体围绕实际 Mod 工程，帮助作者完成以下工作。

- 从当前 Mod、父 Mod、DLC 与游戏本体中解析实际生效的定义；
- 保留对象的来源层、覆盖关系和可写目标，不把继承内容误写回依赖目录；
- 让 AI 获得当前项目、文件、对象、草稿与诊断上下文；
- 将 AI 输出转换为可预览、可验证、可撤销的本地修改；
- 在大型 Mod 中保持文件打开、搜索、补全和编辑操作可响应；
- 为专业编辑器、检查器和外部智能工具提供统一的领域能力。

## 系统架构

```mermaid
flowchart LR
    A["本地项目 / 父 Mod / DLC / 游戏本体"] --> B["Project Session"]
    B --> C["资源清单与有效层解析"]
    C --> D["HOI4 领域索引"]
    D --> E["源代码与结构化编辑器"]
    D --> F["AI 上下文与领域工具"]
    E --> G["Draft / Preview"]
    F --> G
    G --> H["项目检查与冲突检测"]
    H --> I["当前 Mod 写入事务"]
    I --> J["文件变更监听与增量重建"]
    J --> B
```

系统分为六个主要边界：

| 边界 | 职责 |
| --- | --- |
| Desktop Runtime | Tauri 窗口、本地文件能力、子进程、系统集成与发行封装 |
| Project Session | 项目生命周期、文件清单、目录分页、搜索、草稿和变更监听 |
| Resource Layer | 当前 Mod、父 Mod、DLC、游戏本体与 `replace_path` 的有效资源解析 |
| HOI4 Domain | 脚本语义、对象目录、引用关系、本地化、GFX、地图及结构化补丁 |
| Editor Runtime | 标签页、顶栏动作、撤销重做、预览、诊断、保存与生命周期清理 |
| Agent Runtime | 对话、上下文快照、领域工具调用、任务取消、草稿生成与证据回传 |

## HOI4 资源层模型

普通文本编辑器只知道“文件路径”，但 HOI4 对象的真实语义取决于加载层和覆盖规则。夏语智能体为每个有效资源保留来源身份，并按项目配置解析：

```text
当前 Mod
  ↓ 覆盖
父 Mod / 依赖 Mod（按加载顺序）
  ↓ 覆盖
DLC
  ↓ 覆盖
游戏本体
```

处理规则包括：

- 在遍历前应用 `replace_path`，被高层隐藏的低层资源不会进入有效索引；
- 搜索、补全、悬停、引用查找和项目检查共享同一套有效资源语义；
- 诊断可以展示被遮蔽资源作为证据，但不会把它当成当前有效定义；
- 父 Mod、DLC 与游戏目录只作为依赖源读取；
- 编辑继承对象时，在当前 Mod 中生成最小覆盖，而不是修改原始来源；
- 写入目标由当前项目和对象来源共同解析，不依赖猜测路径。

## 项目加载与索引

项目打开采用分阶段就绪模型：

1. 建立项目身份、根目录和依赖配置；
2. 优先恢复目录状态、文件树和当前工作区；
3. 在 Rust 后台构建文件清单与有效资源视图；
4. 按需准备脚本语义、对象引用、本地化、GFX 和地图索引；
5. 通过文件变更监听只刷新受影响的索引范围。

前端不执行完整工程扫描、批量文件读取或全量语义解析。后台任务使用有界并发，并具备取消、背压、去重、错误隔离和失败负缓存；交互任务与维护任务使用不同优先级，避免大型索引阻塞当前文件操作。

## 编辑事务

所有结构化编辑器使用同一类写入链路：

```text
Parse → Draft → Preview / Diff → Validate → Commit → Reindex
```

- **Parse**：从真实文件和有效依赖层读取对象；
- **Draft**：修改先进入内存草稿，不直接覆盖源文件；
- **Preview / Diff**：展示字段、文件和文本变化；
- **Validate**：检查语法、引用、资源、本地化和领域约束；
- **Commit**：执行路径校验、外部变更指纹检查和原子写入；
- **Reindex**：写入后由统一变更通道刷新项目树、搜索、补全与对象视图。

结构化补丁尽量保留未修改字段、注释、顺序和换行。撤销、重做、脏状态与顶栏动作由共享编辑器生命周期管理，编辑器关闭或切换时会清理事件和异步任务。

## AI 上下文模型

Agent 不直接接收整个项目文本。每轮任务按需组装上下文：

- 当前项目及其资源层配置；
- 当前文件、选区和结构化对象；
- 未保存草稿及其版本；
- 相关定义、调用方、本地化和资源证据；
- 当前诊断、保存能力与可写范围。

领域工具负责查询真实项目，模型负责理解目标和生成草稿。工具结果带有文件、对象与来源信息，最终修改仍进入编辑事务，不允许 AI 绕过预览和保存边界直接写入依赖层。

## 已接入的专业工作区

| 领域 | 当前能力 |
| --- | --- |
| 国策 | 树结构、前置关系、效果、引用、图标、本地化与源码 |
| 事件与决议 | 对象编辑、跨文件引用、调用关系、本地化与资源检查 |
| 国家内容 | 国家历史、民族精神、角色、头像、意识形态与标签目录 |
| 军事系统 | 单位、OOB、师模板、装备需求、特质与部署信息 |
| 科技与工业 | 科技树、动态修正、军工机构 MIO 与相关脚本语义 |
| 地图 | 省份、州、战略区、补给、胜利点、国家归属与地图资源 |
| 本地化 | YML key、颜色、图标、变量、动态文本、翻译草稿与安全写回 |
| 资源 | GFX、旗帜、GUI、DDS、TGA、图片、音频与电台工作流 |
| 源代码 | 补全、悬停解释、定义定位、引用查询和结构诊断 |

不适合结构化处理的文件始终可以回到源代码编辑器。专业工作区与源码模式共享草稿、诊断和保存状态。

## 项目检查

检查器支持两种作用域：

- **当前文件**：使用编辑器内尚未保存的草稿；
- **整体项目**：检查当前 Mod，并结合依赖层中的有效定义解析引用。

诊断包含严重级别、文件、行号和证据来源，可直接回到对应源码位置。检查器与编辑器、补全和 AI 工具共享领域索引，避免同一规则在多个入口产生不同结果。

## 扩展接口

### MCP

向兼容客户端提供项目搜索、对象读取、脚本检查、GFX、本地化等 HOI4 领域能力；夏语智能体也可以连接外部 MCP 服务。

### Skill

支持标准 `SKILL.md` 目录或 ZIP 包的安装、更新、删除和运行时加载。普通 Skill 为 Agent 提供专业工作流程；Template Skill 可以按项目绑定文本结构与表达合同。制作、打包和安装方法见 [《Skill 系统》](docs/guides/agent-skill-system.zh-CN.md)，公开实现示例见 [hoi4skill](https://github.com/zhangxiaoyu66666/hoi4skill)。

### XIAPACK

XIAPACK 用于扩展文件识别、编辑器、诊断器、导出器、命令和受控 Agent 工具。扩展通过宿主 API 访问项目能力，并使用宿主的权限、草稿和提交链路，不自行绕过文件边界。

完整协议、权限、沙箱、RPC 与生命周期说明见 [《XIAPACK 插件系统》](docs/guides/XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。

### 桌宠与主题

桌宠包使用 `.xiadevpet`，提供固定图集合约、九种运行状态、可选角色人格与声明式动作。主题包使用 `.xiadev-theme`，支持受控颜色、图片、图标、首页媒体和自定义场景。场景 HTML、CSS 与 JavaScript 在现有受限场景宿主中运行，包内容不获得原生文件系统或进程权限。

- [《桌宠包制作说明》](docs/guides/xiadevpet-package-format.zh-CN.md)
- [《主题包制作说明》](docs/guides/xiadev-theme-pack.zh-CN.md)

## 技术栈

| 层 | 技术 |
| --- | --- |
| Desktop | Tauri 2、Rust、WebView2 |
| UI | Vite 8、ES Modules、Fluent UI Web Components |
| Editor | CodeMirror 6、Monaco Editor |
| Async / Parallel | Tokio、Rayon、有界后台调度 |
| Agent | OpenCode runtime、MCP SDK、Skill runtime |
| Media / Search | FFmpeg、FFprobe、ripgrep sidecar |

Windows 发行包会携带编译后的前端、Agent runtime 和所需 sidecar。最终用户不需要单独安装 Node.js、npm 或 Bun；这些工具只属于源码开发和构建环境。

## 数据与网络边界

- 项目扫描、索引、草稿、编辑和写入在本机完成；
- 应用不要求把整个 Mod 上传到夏语服务器；
- 使用本地模型时，推理可以完全留在本机；
- 使用云端模型时，仅当前任务选择的对话和项目上下文会发送给用户配置的模型服务商；
- 外部 MCP、模型和扩展具有独立的数据边界，具体行为取决于用户启用的服务与权限。

Windows 应用持续开发中。其他 Paradox 游戏编辑器已预留扩展入口，尚待完整发布。

## XIAPACK SDK 规范

公开的 [XIAPACK 扩展 SDK](packages/xiapack-sdk) 采用 [MIT 许可证](packages/xiapack-sdk/LICENSE)。查看[插件系统规范](docs/guides/XIAPACK_PLUGIN_SYSTEM.zh-CN.md)、[插件清单 Schema](packages/xiapack-sdk/schemas/xiapack/manifest.schema.json)和 [Mod 适配 Schema](packages/xiapack-sdk/schemas/mod-support.schema.json)。

文件自身带有单独许可证声明时，以该声明为准。第三方组件、游戏内容和素材适用各自的许可。

## 非官方声明

夏语智能体是独立开发的非官方 Mod 创作辅助工具，不隶属于 Paradox Interactive。

项目不包含、不提供、不分发《Hearts of Iron IV》游戏本体或第三方 Mod 资产。使用第三方代码、素材、设定、翻译和 Mod 内容时，请遵守相应许可证与社区规则。
