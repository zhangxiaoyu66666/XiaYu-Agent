# XIAPACK 作者工具包 · Author Kit

从 [GitHub 下载 ZIP](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip) 后完整解压。在有 `build-xiapack.mjs` 和 `package-lock.json` 的目录打开 PowerShell。下文所有命令都从这里运行。工具包包含 SDK 2.0.2，插件清单使用 `apiVersion: "2.0"`。安装和试用插件需要支持相应能力的夏语智能体。

Extract the complete [GitHub ZIP](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip). Open PowerShell in the directory containing `build-xiapack.mjs` and `package-lock.json`. Run the commands below there. This kit ships SDK 2.0.2 for `apiVersion: "2.0"`. To install and try a plugin, use a XiaYu Agent build that supports its features.

## 第一个插件 · First plugin

**只用 PowerShell 就能试的脚本补全。** 下面的[示例](examples/xiapack-script-completions/README.md)只有清单，不需要 Node.js、界面代码或工程权限。

**PowerShell only.** This [script completion example](examples/xiapack-script-completions/README.md) uses a manifest and requests no project permissions. You can package it without Node.js.

```powershell
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-script-completions\package -Output .\dist\completions.xiapack -Xiapack
```

在 **设置 → 扩展与 Skills → 更新&安装** 选择 `dist\completions.xiapack`，核对信息后启用。在 HOI4 测试工程的国策 `available` 块中搜索「日期范围」或 `date_range`。选中后应插入两个日期条件。撤销刚才的插入，再停用插件并确认候选消失。

Choose **Settings → Extensions & Skills → Update & install**, select `dist\completions.xiapack` and enable the plugin. In an HOI4 test project, search for `date_range` inside a focus's `available` block. Choosing it should insert two date conditions. Undo the insertion, disable the plugin and check that the suggestion disappears.

**做自己的版本。** 将整个示例目录复制到新位置。编辑 [package/manifest.json](examples/xiapack-script-completions/package/manifest.json)，替换包 ID 和各贡献 ID 的共同前缀，填写自己的名称、作者、版本和许可，再修改 `insertText` 和各语言的 `aliases`。更改插入内容后同步调整 `cursorOffset`，也可删去该项让光标停在末尾。按下文安装构建依赖，使用 `node .\build-xiapack.mjs .\my-plugin` 校验自己的目录，再用上方命令打包自己的 `package\`。每次使用新的输出文件名。

**Make it yours.** Copy the example folder to `my-plugin`. In [package/manifest.json](examples/xiapack-script-completions/package/manifest.json), change the package ID and matching contribution ID prefixes, name, publisher, version and license. Edit `insertText` and the language-specific `aliases`. Adjust `cursorOffset` or omit it for an end-of-text caret. Install the build dependencies below, run `node .\build-xiapack.mjs .\my-plugin` to validate your copy, then pack its `package\` directory to a fresh output filename.

| 想做什么 · Goal | 可直接构建的示例 · Buildable example | 关键入口 · Entry |
| --- | --- | --- |
| 增加菜单命令 · Menu command | [CSV 工作台 · CSV workbench](examples/xiapack-api-2-workbench/README.md) | `contributes.commands` |
| 输入 `@` 打开抽屉、表单或地图 · Inline picker | [源码内联工具 · Inline tools](examples/xiapack-inline-tools/README.md) | `contributes.inlineTools` |
| 让模型查询脚本效果 · Read-only agent search | [声明式查询 · Object search](examples/xiapack-agent-tools/README.md) | `contributes.agentTools` |
| 增加字段和侧栏 · Extend an editor | [国策完成旗标 · Focus flag](examples/xiapack-focus-completion-flag/README.md) | `contributes.editorFields` |
| 编辑文件、撤销和保存 · File editor | [权力平衡 · Balance of power](examples/xiapack-bop-editor/README.md) | `contributes.editors` |

## 选择组件规范 · Choose a component standard

下列链接可在解压后的工具包中离线打开。每种组件按自己的格式声明版本。普通 Skill 与模板 Skill 共用安装入口。

These references open locally in the extracted kit. Each format has its own version rules. Ordinary and Template Skills share the Skill installer.

**功能区 · Ribbon** · [分组](docs/guides/CUSTOMIZATION_SDK.zh-CN.md#功能区分组) · [特殊符号](docs/guides/CUSTOMIZATION_SDK.zh-CN.md#功能区特殊符号) · [Groups](docs/guides/CUSTOMIZATION_SDK.md#ribbon-groups) · [Symbols](docs/guides/CUSTOMIZATION_SDK.md#ribbon-symbols)

**API 2.0 性能工具** · [调度、取消与监控](docs/guides/CUSTOMIZATION_SDK.zh-CN.md#api-20-性能与排查) · [Performance and troubleshooting](docs/guides/CUSTOMIZATION_SDK.md#api-20-performance-and-troubleshooting)

**父子 Mod 适配** · [中文示例](docs/guides/CUSTOMIZATION_SDK.zh-CN.md#声明支持哪个-mod) · [English examples](docs/guides/CUSTOMIZATION_SDK.md#declare-mod-support)

千禧黎明的插件和 Skill 可以在加载它的红梦工程中使用。红梦专用组件只声明红梦。指南提供三种组件的写法、版本匹配规则和验收表。

Millennium Dawn plugins and Skills can run in a Red Dream project that loads Millennium Dawn. Declare only Red Dream for Red Dream-specific components. The guide includes examples for all three formats, version matching and a test matrix.

| 组件 · Component | 入口与格式 · Entry and format | 中文 | English |
| --- | --- | --- | --- |
| XIAPACK | `manifest.json` · API 2.0 | [插件规范](docs/guides/XIAPACK_PLUGIN_SYSTEM.zh-CN.md) · [CSV 工具台](examples/xiapack-api-2-workbench/README.md) | [Plugin specification](docs/guides/XIAPACK_PLUGIN_SYSTEM.md) · [CSV workbench](examples/xiapack-api-2-workbench/README.md) |
| Skill | `SKILL.md` · YAML `name`, `description` | [Skill 规范](docs/guides/agent-skill-system.zh-CN.md) | [Skill guide](docs/guides/agent-skill-system.md) |
| Template Skill | `SKILL.md` + `template.json` · `xia.agent.template_skill.v2` | [模板示例](docs/guides/agent-skill-system.zh-CN.md#template-skill) | [Template guide](docs/guides/agent-skill-system.md#template-skill) · [Schema](packages/agent-contracts/schemas/template-skill.schema.json) |
| 桌宠 · Desktop pet | `pet.json` · `xia-agent.pet-pack.v3` · `.xiadevpet` | [图集、交互与音效](docs/guides/xiadevpet-package-format.zh-CN.md) | [Pet guide](docs/guides/xiadevpet-package-format.md) · [Schema](apps/xia-agent-ui/src/pet/pet-behavior.schema.json) |
| 主题 · Theme | `manifest.json` · `xia-agent.theme-pack.v1` · `.xiadev-theme` | [令牌、字体与场景](docs/guides/xiadev-theme-pack.zh-CN.md) | [Theme guide](docs/guides/xiadev-theme-pack.md) · [Packable starter](examples/xiadev-theme/minimal/) |

[纯文本模板插件示例](docs/guides/CUSTOMIZATION_SDK.zh-CN.md#只读文本模板) · [Text-only plugin example](docs/guides/CUSTOMIZATION_SDK.md#read-only-text-templates) · [HOI4 开局法律 / Starting laws](packages/hoi4-map-generation/world_laws.txt)

## 构建、打包与安装 · Build, package, and install

界面插件和清单校验需要 Node.js 24 与 npm。以下命令安装锁定的依赖、核验 SDK、从源码构建 API 2.0 CSV 工作台，并生成含完整性哈希的安装包。每次解压新工具包只需执行一次 `npm ci`。

插件直接导入 SDK 公共依赖或其子路径时，构建器统一使用工具包锁定的版本，避免重复注册组件。插件目录可以放在工具包外。

The bundler resolves direct SDK dependencies and their exported subpaths from the locked kit. A plugin can live outside the kit without registering the same components twice.

Use Node.js 24 and npm for UI plugins and manifest validation. Run `npm ci` once per fresh extraction. The remaining commands verify the SDK, build the API 2.0 CSV workbench and package it with integrity hashes.

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
node .\packages\xiapack-sdk\tools\verify-sdk-release.mjs --installed --author-kit .
if ($LASTEXITCODE -ne 0) { throw 'SDK verification failed.' }
node .\build-xiapack.mjs .\examples\xiapack-api-2-workbench
if ($LASTEXITCODE -ne 0) { throw 'XIAPACK build failed.' }
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-api-2-workbench\package -Output .\dist\csv-workbench.xiapack -Xiapack
```

在夏语的「设置 → 扩展」安装并启用 `dist\csv-workbench.xiapack`。打开 HOI4 测试工程，在工具菜单选择「复制 CSV」。先取消一次文件选择，再从同一工作台选择 CSV 并另存到工程外。比较原文件与副本的内容。需要开发带保存和撤销的编辑器时，可继续使用总说明中的完整注释编辑器示例。[中文教程](docs/guides/CUSTOMIZATION_SDK.zh-CN.md)

In XiaYu, install and enable `dist\csv-workbench.xiapack` in **Settings → Extensions**. Open an HOI4 test project and choose **Tools → Copy CSV**. Cancel the picker once. Open the picker again in the same workbench, select a CSV, save the copy outside the project, and compare the contents. For a file editor with Save and Undo, build the complete comment-editor example. [English tutorial](docs/guides/CUSTOMIZATION_SDK.md)

## 写自己的插件 · Write your own plugin

- **新文件编辑器。** 从 `examples/xiapack-bop-editor` 看完整实现。在 `contributes.editors` 声明 `fileOpenMode: "replace"` 和精确的 `filePatterns`，用 `editor.context()` 取当前文档，用 `editor.bindDocument()` 提交局部编辑。保存和撤销走宿主顶栏。
- **给内置编辑器加功能。** 国策和州 GDP 两个例子展示 API 2.0 的顶栏命令、右键、侧栏和声明字段。按钮与侧栏用公开对象摘要，字段用已开放的宿主锚点。
- **自己的目录。** 放入 `package/manifest.json`、`package/ui/index.html` 和 `src/main.js`。界面源码可 `import { createXiapackRpcClient } from '@xiadev/extension-sdk'`，构建器会把客户端打包。执行 `node .\build-xiapack.mjs .\your-plugin`，再用上面的同一打包命令指向 `your-plugin\package`。
- **Fluent 控件。** 在界面入口从 `@xiadev/extension-sdk/fluent` 导入并调用 `installXiapackFluentTheme()`，使用 `fluent-button`、`fluent-text-input`、`fluent-dropdown` 等控件。构建器把实际用到的运行时和声明写入安装包。 [Fluent UI](https://github.com/microsoft/fluentui/blob/master/LICENSE) · [FAST](https://github.com/microsoft/fast/blob/main/LICENSE)
- **现有编辑器中的共享草稿。** `examples/xiapack-md-country-history-politics` 展示如何把支持率修改交给国家历史和源码的同一份草稿，以及如何将诊断送进工程检查。该参考包适配千禧黎明 2.0.3。
- **替换已存在的功能。** API 2.0 的 `contributes.implementations` 按目标 ID 登记编辑器入口、规则、预览页、解析器和脚本定义。支持率入口的清单、脚本触发器示例和原生解析协议见 [公开 SDK](docs/guides/XIAPACK_IMPLEMENTATIONS.md)。

- **Implementation providers.** API 2.0 supports editor entries, rules, previews, parsers, and script definitions in `contributes.implementations`. [Provider declarations and parser ABI](docs/guides/XIAPACK_IMPLEMENTATIONS.md)
- **New file editor.** Use `examples/xiapack-bop-editor` as the full reference. Declare `fileOpenMode: "replace"` and exact `filePatterns` in `contributes.editors`. Read the active document with `editor.context()` and submit patches with `editor.bindDocument()`. Use the host toolbar for Save and Undo.
- **Built-in editor contributions.** The focus and state GDP examples show API 2.0 toolbar commands, object menus, panels, and fields. Commands and panels use the public object summary. Fields use the anchors exposed by the host.
- **Your project folder.** Add `package/manifest.json`, `package/ui/index.html`, and `src/main.js`. The entry can `import { createXiapackRpcClient } from '@xiadev/extension-sdk'`; the builder bundles it. Run `node .\build-xiapack.mjs .\your-plugin` and package `your-plugin\package` with the same packer.
- **Fluent controls.** Import and call `installXiapackFluentTheme()` from `@xiadev/extension-sdk/fluent` in the entry. Use controls such as `fluent-button`, `fluent-text-input` and `fluent-dropdown`. The builder includes the used runtime and dependency notices.
- **A shared draft in a built-in editor.** `examples/xiapack-md-country-history-politics` shows how to submit support changes to the document shared by Country History and Source and how to report diagnostics to Project Check. The reference package targets Millennium Dawn 2.0.3.

更新时保留 Manifest `id`，增加 `version`，构建并用新输出名打包，再通过扩展页更新。若匹配文件没有打开插件，核对包已启用、游戏和宿主版本匹配、文件相对路径在声明范围内，以及是否有同路径的另一插件接管。生成 ZIP 或 JSON 出错时，检查构建输出和清单编码，使用 UTF-8。

To update, keep the manifest `id`, increment `version`, rebuild with a new package filename, and use the update action in Extensions. If a file opens without the plugin, check activation, host and game versions, declared relative paths, and any other plugin that claims that file. Save text files as UTF-8 and use the build diagnostics to locate invalid manifest entries.

SDK 为[所有公开入口](packages/xiapack-sdk/package.json)提供 [TypeScript 声明](packages/xiapack-sdk/types/)。若单独维护 TypeScript 工程，请在该工程安装指向工具包内 `packages/xiapack-sdk` 的本地依赖，并使用 NodeNext 或 Bundler 模块解析。工具包自带的构建器以 `src/main.js` 为入口。

The [public exports](packages/xiapack-sdk/package.json) all include [TypeScript declarations](packages/xiapack-sdk/types/). In a separate TypeScript project, install a local dependency pointing at `packages/xiapack-sdk` in the kit and use NodeNext or Bundler module resolution. The supplied builder expects `src/main.js`.

图片样式 PSD 编译器可单独使用。运行前用 `python -m pip install -r packages/xiapack-sdk/tools/requirements-image-style.txt` 安装可选依赖。

The optional PSD image-style compiler uses the Python dependencies listed in `packages/xiapack-sdk/tools/requirements-image-style.txt`.

完整契约见 [SDK](packages/xiapack-sdk/README.md) 与 [中文示例](docs/guides/CUSTOMIZATION_SDK.zh-CN.md)。 See the [SDK contract](packages/xiapack-sdk/README.md) and [English examples](docs/guides/CUSTOMIZATION_SDK.md) for the full authoring workflow.
