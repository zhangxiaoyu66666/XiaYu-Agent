# Skill 系统

## 发现与提示长度

每个作用域最多启用 32 个已安装 Skill。新增会超额时，安装后保持停用。发现目录最多 256 KiB，只传描述、路径、修订和调用标记。OpenCode 在调用时取正文，宿主重新核对工程适用性、启用状态和修订。修订失效时请重新加载。

安装、更新、启用和按需读取共用准入检查。`SKILL.md` 文件最多 128 KiB。正文为目录路径和包装预留 10 KiB，最多 118 KiB 且不超过 88,064 个 UTF-16 单元。可选文件示例仅列出放得下的条目。每条序列化目录记录最多 8,064 字节。存量超额按安装顺序准入，未登记的目录按创建时间排列，名称只影响展示及同时间排序，单项失败保留其他包和内置项。

正文和包装文本合计上限为 128 KiB、估算 24,576 个 Token。单次调用、同一提示的多个 Skill 附件、同一消息内多次 Skill 工具输出分别受限。估算使用 OpenCode 的文本估算器，与具体模型的分词结果会有差异。长篇参考材料请拆到包内独立文件。

[English](agent-skill-system.md) | **简体中文**

选择组件后，可按[自定义组件与 SDK 总说明](CUSTOMIZATION_SDK.zh-CN.md)打包、导入和更新。

Skill 为夏语 Agent 提供专业说明、工作流程和配套资料，告诉 Agent 遇到某类任务时应按什么方法工作。

例如，一个 HOI4 Skill 可以说明资源加载顺序、文件放置规则和验证命令；一个发布 Skill 可以规定版本检查、打包和校验步骤。

## Skill、XIAPACK、桌宠和主题的区别

| 类型 | 负责什么 | 能否扩展界面 | 主要入口 |
| --- | --- | --- | --- |
| Skill | Agent 的知识、步骤和任务规范 | 否 | `SKILL.md` |
| Template Skill | 特定编辑场景的文本结构与表达合同 | 否 | `SKILL.md` + `template.json` |
| XIAPACK | 编辑器、诊断器、命令、导出器和受控 Agent 工具 | 可以 | `manifest.json` |
| 桌宠包 | 角色动画、头像和默认人格 | 仅桌宠外观 | `pet.json` |
| 主题包 | 配色、背景、装饰和图标 | 仅受控主题槽位 | `manifest.json` |

用 Skill 教 Agent 遵循一套规范。需要自定义 UI、编辑器、受控 Worker 或宿主工具时，参阅 [XIAPACK 开发指南](XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。

## 最小 Skill

当前 Skill 的入口为 `SKILL.md`，YAML frontmatter 必须填写 `name` 和 `description`，目录名称与 `name` 一致。Template Skill 同级增加 `template.json`，其中 `schema` 为 `xia.agent.template_skill.v2`，并提供 `name`、`applicability` 和 `contract`。两种 Skill 从设置的 Skills 页面按文件夹或 ZIP 安装。在仓库根目录可运行 `powershell -NoProfile -File ./scripts/build/pack-component.ps1 -Source ./my-skill -Output ./my-skill.zip` 打包。

最小目录只需要一个 `SKILL.md`：

```text
release-helper/
└─ SKILL.md
```

`SKILL.md` 以 YAML frontmatter 开头。

```md
---
name: release-helper
description: 在准备版本发布、生成发行包或核对发布清单时使用
---

# 发布流程

1. 读取项目版本和变更记录。
2. 运行项目规定的构建与测试。
3. 核对发行包内容，不包含缓存和本地秘密。
4. 输出版本号、校验结果和仍未验证的项目。
```

两个 frontmatter 字段都必需：

- `name`：Skill 的稳定标识，同时也是目录名。只能使用小写字母、数字和单个横线分隔，例如 `release-helper`；最长 64 个字符。
- `description`：说明何时应该使用这个 Skill，不能为空，最长 1024 个字符。

`description` 不应只写“帮助开发”。应写清任务触发条件和适用范围，这会直接影响 Agent 能否在正确场景发现它。

### Skill 版本与宿主范围

以下是同一个 frontmatter 可以加入的可选字段。

```yaml
version: "1.2.0"
host:
  minVersion: "0.2.0"
  maxVersionExclusive: "1.0.0"
```

- `version` 是 Skill 自身的版本。可省略，填写时使用 SemVer 字符串，例如 `"1.2.0"` 或 `"1.2.0-beta.1"`。
- `host` 约束夏语 Agent 宿主版本。`minVersion` 包含下界，`maxVersionExclusive` 排除上界。两者都使用 SemVer 字符串。省略 `host` 时不设范围，声明 `host` 时至少填一端，同时填写时下界必须小于上界。
- 宿主超出范围时，安装和更新会返回 `SKILL_HOST_INCOMPATIBLE`。已安装包在当前宿主上不兼容时，设置页仍保留该条目供更新或删除。

## 声明游戏适配范围

在 frontmatter 中用 `games: [hoi4]` 限定游戏。数组至少包含一个宿主使用的稳定游戏 ID。省略 `games` 表示不限游戏，同时仍须通过 `modSupport` 等其他已声明的条件。有游戏限制的 Skill 需要匹配当前工程的游戏 ID。宿主调用可以显式传 `gameId`，例如 `"victoria3"`。已有 HOI4 工程入口省略该值时沿用 HOI4 默认值。

## 声明 Mod 适配范围

[千禧黎明与红色之梦的适配示例](CUSTOMIZATION_SDK.zh-CN.md#声明支持哪个-mod)包含插件清单、普通 Skill、模板 Skill 和父子工程验收表。

Skill 和 XIAPACK 插件共用可选的 `modSupport` 声明。在 `SKILL.md` 的 YAML frontmatter 中填写：

```yaml
modSupport:
  vanilla: false
  mods:
    - modId: author.example-mod
      name: 示例 Mod
      workshopId: "1234567890"
      version: "2026.11 beta"
```

`vanilla: true` 表示声明支持原版游戏。`mods` 最多包含 64 项，每项至少提供 `modId`、`workshopId`、`name` 中的一项。`modId` 是作者约定的稳定标识，`name` 是 Mod 显示名称；`workshopId` 是 Steam 创意工坊条目 ID，对应 Mod 描述文件的 `remote_file_id`，必须使用**加引号的十进制字符串**。`version` 描述适配的 **Mod 版本**，允许非 semver 版本标签，与 Skill 自身标识和游戏支持版本分开。

省略 `modSupport` 表示不限 Mod。空声明会被拒绝。普通 Skill 和 Template Skill 都会在设置中显示声明。管理页保留已安装项目供更新和删除。只有同时满足游戏、Mod、验证和启用条件的 Skill 可供当前工程使用，手动指定或工程绑定的模板也须遵守这些条件。

普通 Skill、模板 Skill 和 [XIAPACK 插件](XIAPACK_PLUGIN_SYSTEM.zh-CN.md) 使用同一套单向匹配规则。宿主检查当前 Mod 和工程实际选用、可沿依赖关系到达的父 Mod，包括已加载的间接依赖。举例来说，红梦依赖千禧黎明时，可以使用千禧黎明的 Skill。只声明支持红梦的 Skill 在千禧黎明本体和其他不依赖红梦的工程里不可用。未解析的依赖名称不能单独作为匹配依据。

每项声明的身份和版本必须匹配同一层描述文件。填写 `workshopId` 时匹配 `remote_file_id`，否则按 `modId` 匹配作者提供的 `mod_id`，最后才按 `name` 匹配显示名称。已声明的 ID 缺失或不符时，该项匹配失败。填写 `version` 时按该层的 Mod 版本标签精确匹配，忽略大小写和两端空白。例如，子 Mod 1.0 依赖父 Mod 2.0 时，声明父 Mod 的 Skill 应填写 2.0。该字段不接受版本范围，也不会匹配游戏的 `supported_version`。

`vanilla: true` 只匹配已识别的 HOI4 游戏根目录。空工作区或身份不明的工程不会当作原版。继承只影响适用范围，工程启用设置、模板筛选条件和选择优先级保持不变。匹配成功并不保证内容兼容，也不会改动工程或 Mod 文件。

共用的 [JSON Schema](../../packages/xiapack-sdk/schemas/mod-support.schema.json) 同时验证 [XIAPACK 清单](XIAPACK_PLUGIN_SYSTEM.zh-CN.md) 中的 `modSupport`。安装和更新时会拒绝未知声明字段及格式错误的 ID。

## 推荐目录结构

只有 `SKILL.md` 是安装必需项。较大的 Skill 可以将长资料、模板和配套资源分开存放：

```text
release-helper/
├─ SKILL.md
├─ references/
│  ├─ release-checklist.md
│  └─ package-layout.md
├─ assets/
│  └─ changelog-template.md
└─ agents/
   └─ openai.yaml
```

- `references/`：按需读取的规范、表格和领域资料。
- `assets/`：模板、示例和生成任务所需资源。
- `agents/openai.yaml`：兼容 Agent 客户端可读取的显示名称、简短说明和默认提示。

`SKILL.md` 应保留入口、判断条件和完整工作流程，不要把全部资料堆成一篇巨型文档。引用文件时使用 Skill 目录内的相对路径，例如 `references/release-checklist.md`。

一个简单的 `agents/openai.yaml` 可以写成：

```yaml
interface:
  display_name: "Release Helper"
  short_description: "Validate and package a project release"
  default_prompt: "Use $release-helper to prepare and verify this release."
```

该文件不是夏语安装 Skill 的必要条件；真正的身份来源始终是 `SKILL.md` frontmatter。

## 如何写出可操作的 `SKILL.md`

一篇有效的 Skill 通常需要回答五件事：

1. 什么任务触发它，什么任务不属于它；
2. 开始前需要读取哪些项目文件或上下文；
3. 操作顺序、判断分支和停止条件是什么；
4. 必须运行哪些检查，怎样才算完成；
5. 最终应向用户报告哪些结果和未验证项。

建议直接写可观察的要求，例如“运行项目已有的发布测试并报告失败项”，不要写“确保质量良好”之类无法验收的口号。

Skill 包可携带 `.md`、`.yaml`、`.json`、`.pdf`、`.png` 等受支持的文档、数据和媒体，以及 `LICENSE` 等许可文件。安装器对文件夹和 ZIP 内容应用相同的准入规则，发现 `.ps1`、`.py`、`.sh`、`.js` 或 `.exe` 等脚本与可执行载荷时返回 `SKILL_FILE_TYPE_DENIED`。收到该错误后，移除报错指出的文件再安装。可以在 `SKILL.md` 中记录工程已经提供的验证命令。实际运行仍由 Agent 的工具权限、用户授权和工程边界决定。

## 安装、更新与删除

夏语支持两种安装来源：

- **文件夹**：选择包含 `SKILL.md` 的 Skill 目录；
- **ZIP**：选择一个 Skill 压缩包。

在“设置 → Skill”中可以安装文件夹、安装压缩包、刷新列表、启停、更新和删除。安装后的 Skill 位于：

```text
%LOCALAPPDATA%\XiaAgent\agent-skills\<name>
```

安装时选择包含 `SKILL.md` 的 Skill 目录，其目录名须与 `name` 完全一致。也可选择仅包含一个候选 Skill 目录的外层目录。以下两种 ZIP 结构均可安装。

```text
# 结构 A：SKILL.md 位于压缩包根目录
release-helper.zip
├─ SKILL.md
└─ references/

# 结构 B：压缩包只有一个 Skill 顶层目录
release-helper.zip
└─ release-helper/
   ├─ SKILL.md
   └─ references/
```

结构 B 中的目录名也必须等于 `name`。压缩包里有多个候选 Skill 目录时，安装器不会猜测要装哪一个。

同名 Skill 已安装时使用“更新”，并保留原 `name`。安装、更新和删除使用暂存及原子目录切换。更新校验失败时保留已安装包。

### 全局开关与工程覆写

技能默认全局启用。全局开关是各工程继承的默认值。当前工程可以单独**启用**或**停用**技能，也可以选**继承全局**来清除覆写。工程设置按规范化的工程目录保存。

| 命令 `set_agent_skill_enabled` 的 `request.scope` | `request.enabled` | 效果 |
| --- | --- | --- |
| `global` | `true` / `false` | 修改全局默认值 |
| `project` | `true` / `false` | 为 `projectPath` 设置启用 / 停用的覆写 |
| `project` | `null` | 清除 `projectPath` 的覆写，继承全局 |

请求同时携带 `name`。管理记录中的 `globalEnabled` 是全局值，`projectEnabled` 是工程覆写或 `null`，`enabled` 是当前生效的开关值。停用会把该 Skill 排除在当前工程的受管理 Agent 技能集合和模板选择之外，文件仍保留在安装目录中。切换后，应用会刷新当前工程的受管理运行时。

如果 OpenCode 运行时重载失败，设置页会保留已保存的启停设置并提示等待重试，后续技能目录请求会重试运行时更新。

### 修复隔离的安装包

如果已安装包的 `SKILL.md` 损坏、宿主版本不兼容、内容违反文件准入规则，或 `template.json` 校验失败，设置页会保留该条目并标记对应状态（`invalid_manifest`、`host_incompatible`、`unsafe_payload` 或 `invalid`）。该包被排除在受管理运行时和模板选择之外，其余正常条目仍可用。使用同名的有效包更新，或删除该条目。

## Template Skill

Template Skill 是普通 Skill 的可选扩展，用于约束某个编辑器或字段生成的文本风格与结构。它仍然保留标准 `SKILL.md`，并在同级加入 `template.json`：

```text
historical-description/
├─ SKILL.md
└─ template.json
```

以下 `template.json` 面向 HOI4 民族精神编辑器的描述字段。将它与 `name: historical-description` 的 `SKILL.md` 放在同一目录，正文可说明模板适用的写作任务。

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "historical-description",
  "priority": 10,
  "locales": ["zh-CN"],
  "applicability": {
    "plugins": ["hoi4"],
    "editors": ["hoi4.spirit"],
    "fields": ["/desc"],
    "profiles": ["narrative"]
  },
  "contract": {
    "tone": ["克制", "史料化"],
    "perspective": "third_person",
    "maxChars": 220,
    "requiredSections": ["背景", "影响"],
    "preferredTerms": ["政府", "工业"],
    "forbiddenTerms": ["逆天", "无敌"],
    "examples": ["政府随后调整了工业计划，以应对持续扩大的生产缺口。"],
    "variants": [
      {
        "editors": ["hoi4.spirit"],
        "fields": ["/desc"],
        "textType": "national_spirit",
        "guidance": ["写出长期政策如何影响工厂日常运转。"],
        "examples": ["金属统筹令实施后，地方工厂按月配领钢材，维修车间率先恢复了夜班。"]
      }
    ]
  }
}
```

- `schema` 固定为 `xia.agent.template_skill.v2`。
- `name` 标识模板，建议与 Skill 的 `name` 保持一致。
- `priority` 参与多个匹配模板的排序。
- `locales` 指定适用语言，例如 `zh-CN`。
- `applicability.plugins` 使用已注册的插件 ID，例如 `hoi4`。当前模板选择从编辑器 ID 的 `插件.编辑器` 命名空间读取插件 ID。
- `applicability.editors` 使用已注册的编辑器 ID，例如 `hoi4.spirit`。
- `applicability.fields` 使用编辑器提供的实际目标字段路径，例如 `/desc`。
- `applicability.profiles` 使用任务提供的 profile ID，例如 `narrative`。
- `contract` 定义语气、视角、最大字符数、必需章节、推荐词、禁用词和示例。

`locales` 和 `applicability` 里的各选择器都接收非空字符串数组。每个选择器省略、传空数组或含 `*` 时表示不限，其余值按完整字符串匹配并忽略大小写。多个已声明的条件须同时满足。`variants` 可按具体编辑器及字段为同一合同补充写作指引和专用示例。

`template.json` 最大 64 KiB，整个 Template Skill 包最多 32 个文件，共 256 KiB。`tone` 最多 8 项，`requiredSections` 最多 12 项，`preferredTerms` 和 `forbiddenTerms` 各最多 40 项。最多可声明 8 个变体。公共示例与每个变体的示例各最多 8 条，每条最多 800 字符。`maxChars` 必须是 1 至 8000 的整数。安装、读取和前端使用同一份 Schema，拼错或未声明的字段会导致校验失败。参见 [v2 Schema](../../packages/agent-contracts/schemas/template-skill.schema.json)。

有效且适用的 Template Skill 可在设置中绑定到当前项目。绑定保存的是模板选择，模板内容仍在 Skill 包中。省略 `template.json` 即为普通 Skill。

## 安装限制与常见错误

| 限制 | 当前值 |
| --- | --- |
| 普通 Skill 文件数量 | 最多 512 个，ZIP 条目总数也不得超过 512 |
| 单个文件 | 最大 16 MiB |
| 全部文件 | 最大 64 MiB |
| `SKILL.md` | 最大 128 KiB |

安装器只接受普通文件和目录，并拒绝符号链接、Windows 重解析点、ZIP 中的绝对路径和 `../` 越界路径。

常见错误：

- `SKILL.md` 不在 Skill 根目录；
- 文件名写成 `skill.md` 或其他名称；
- frontmatter 缺少开头或结尾的 `---`；
- `name` 使用大写、下划线、空格，或与目录名不一致；
- ZIP 外层目录名和 `name` 不一致；
- 更新时改了 `name`；
- `template.json` 使用了旧 schema、缺少 `contract`，或不是合法 JSON。

排查时先解压 ZIP，确认目标目录中能直接看到 `SKILL.md`，再核对 frontmatter 的 `name` 与目录名。
