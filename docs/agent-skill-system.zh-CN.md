# Skill 系统

[English](agent-skill-system.md) | **简体中文**

Skill 是一组提供给夏语 Agent 的专业说明、工作流程和配套资料。它解决的是“遇到某类任务时，Agent 应该按什么方法工作”，不是给界面增加按钮，也不是获得系统权限。

例如，一个 HOI4 Skill 可以说明资源加载顺序、文件放置规则和验证命令；一个发布 Skill 可以规定版本检查、打包和校验步骤。

## Skill、XIAPACK、桌宠和主题的区别

| 类型 | 负责什么 | 能否扩展界面 | 主要入口 |
| --- | --- | --- | --- |
| Skill | Agent 的知识、步骤和任务规范 | 否 | `SKILL.md` |
| Template Skill | 特定编辑场景的文本结构与表达合同 | 否 | `SKILL.md` + `template.json` |
| XIAPACK | 编辑器、诊断器、命令、导出器和受控 Agent 工具 | 可以 | `manifest.json` |
| 桌宠包 | 角色动画、头像和默认人格 | 仅桌宠外观 | `pet.json` |
| 主题包 | 配色、背景、装饰和图标 | 仅受控主题槽位 | `manifest.json` |

如果目标只是让 Agent 更懂一套规范，使用 Skill；需要新的编辑器或宿主能力时，才使用 XIAPACK。

## 最小 Skill

最小目录只需要一个 `SKILL.md`：

```text
release-helper/
└─ SKILL.md
```

`SKILL.md` 必须以 YAML frontmatter 开头：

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

## 推荐目录结构

只有 `SKILL.md` 是安装必需项。复杂 Skill 可以把长资料和工具拆开：

```text
release-helper/
├─ SKILL.md
├─ references/
│  ├─ release-checklist.md
│  └─ package-layout.md
├─ scripts/
│  └─ verify-release.ps1
├─ assets/
│  └─ changelog-template.md
└─ agents/
   └─ openai.yaml
```

- `references/`：按需读取的规范、表格和领域资料。
- `scripts/`：可复用的验证或自动化脚本。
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

## 如何写出可执行的 `SKILL.md`

一篇有效的 Skill 通常需要回答五件事：

1. 什么任务触发它，什么任务不属于它；
2. 开始前需要读取哪些项目文件或上下文；
3. 操作顺序、判断分支和停止条件是什么；
4. 必须运行哪些检查，怎样才算完成；
5. 最终应向用户报告哪些结果和未验证项。

建议直接写可观察的要求，例如“运行项目已有的发布测试并报告失败项”，不要写“确保质量良好”之类无法验收的口号。

Skill 可以附带脚本，但它本身不会自动执行脚本，也不会因为被安装就获得文件、网络或进程权限。实际操作仍由 Agent 的工具权限、用户授权和当前项目边界控制。不要安装来源不可信且包含脚本或二进制文件的 Skill。

## 安装、更新与删除

夏语支持两种安装来源：

- **文件夹**：选择包含 `SKILL.md` 的 Skill 目录；
- **ZIP**：选择一个 Skill 压缩包。

在“设置 → Skill”中可以安装文件夹、安装压缩包、刷新列表、更新和删除。安装后的 Skill 位于：

```text
%LOCALAPPDATA%\XiaAgent\agent-skills\<name>
```

安装文件夹时，所选目录名必须与 `SKILL.md` 中的 `name` 完全一致。ZIP 支持两种结构：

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

同名 Skill 已安装时，请使用“更新”，不要再次安装。更新包的 `name` 不能改变。安装、更新和删除采用暂存及原子目录切换；失败时会尽量保留或恢复原版本。变更完成后，当前项目的 Agent 运行实例会重新加载 Skill 列表。

## Template Skill

Template Skill 是普通 Skill 的可选扩展，用于约束某个编辑器或字段生成的文本风格与结构。它仍然保留标准 `SKILL.md`，并在同级加入 `template.json`：

```text
historical-description/
├─ SKILL.md
└─ template.json
```

最小示例：

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "historical-description",
  "priority": 10,
  "locales": ["zh-CN"],
  "applicability": {
    "editors": ["*"],
    "fields": ["description"],
    "profiles": ["historical"]
  },
  "contract": {
    "tone": ["克制", "史料化"],
    "perspective": "third_person",
    "maxChars": 220,
    "requiredSections": ["背景", "影响"],
    "preferredTerms": ["政府", "工业"],
    "forbiddenTerms": ["逆天", "无敌"],
    "examples": ["政府随后调整了工业计划，以应对持续扩大的生产缺口。"]
  }
}
```

主要字段：

- `schema`：当前固定为 `xia.agent.template_skill.v2`。
- `name`：模板名称，建议与 Skill 的 `name` 保持一致。
- `priority`：多个模板同时匹配时的优先级参考。
- `locales`：适用语言；空数组或 `*` 表示不限制。
- `applicability.editors`、`fields`、`profiles`：适用的编辑器、字段和表达档案。
- `contract`：语气、视角、最大字符数、必需章节、推荐词、禁用词和示例。

当前合同上限为：`tone` 最多 8 项、`requiredSections` 最多 12 项、推荐词和禁用词各最多 40 项、示例最多 4 条且每条最多 800 字符，`maxChars` 会限制在 1 到 4000。`template.json` 最大 64 KiB。

有效的 Template Skill 会显示在 Skill 设置中，并可绑定到当前项目。绑定表示该项目优先使用指定模板，不会把模板内容写进项目源文件。没有 `template.json` 的 Skill 始终按普通 Skill 处理。

## 安装限制与常见错误

| 限制 | 当前值 |
| --- | --- |
| 文件数量 | 最多 512 个 |
| 单个文件 | 最大 16 MiB |
| 全部文件 | 最大 64 MiB |
| `SKILL.md` | 最大 1 MiB |

文件必须是普通文件或目录，符号链接会被拒绝；ZIP 中的绝对路径和 `../` 路径也会被拒绝。

常见错误：

- `SKILL.md` 不在 Skill 根目录；
- 文件名写成 `skill.md` 或其他名称；
- frontmatter 缺少开头或结尾的 `---`；
- `name` 使用大写、下划线、空格，或与目录名不一致；
- ZIP 外层目录名和 `name` 不一致；
- 更新时改了 `name`；
- `template.json` 使用了旧 schema、缺少 `contract`，或不是合法 JSON。

排查时先解压 ZIP，确认目标目录中能直接看到 `SKILL.md`，再核对 frontmatter 的 `name` 与目录名。
