# 工作区统一持久化 SDK

## 权威边界

所有编辑器都是规范文档的视图，并注册资源会话及保存目标。文档内容、版本、脏状态和历史由宿主唯一持有；顶栏、全部保存、关闭确认、并发去重、校验、冲突处理和保存回执由 `saveCoordinator` 编排。编辑器不得直接写文件或持有平行内容历史。强制注册与生命周期契约见[编辑会话与文档历史](editor-document-session.md)。

内置视图通过 `DocumentService` 提交修改。`DocumentSaveController` 按保存范围取得版本和写入上下文，在预览与保存时分别调用 `preview_open_documents` 和 `save_open_documents`。Rust 的 `open_documents` 负责工作内容、关联和历史。

## Profile

下表列出宿主的写入类型。插件能声明的类型由 `extensions/manifest/persistence.rs` 校验，限于 `hoi4.effective-text.v1` 与 `project.new-file.v1`。

| Profile | 用途 | 父/子 Mod 规则 |
| --- | --- | --- |
| `hoi4.effective-text.v1` | 源码编辑器和受信 GUI 文本草稿 | 当前 Mod 有文件则更新；否则验证父 Mod、DLC 或游戏来源后，在当前 Mod 创建同相对路径 |
| `hoi4.effective-binary.v1` | 内置二进制资源保存 | 与有效文本相同，但按字节保存；尚未开放为 XiPack 文件编辑器 profile |
| `hoi4.structured-file.v1` | focus、event、spirit、character、decision、GFX、dynamic modifier、MIO、bookmark 等源码保留式结构化编辑 | 以继承来源作为渲染基线，以当前 Mod 同相对路径作为原子写目标 |
| `hoi4.localisation-entries.v1` | 单 key 或一组 key 的本地化预览与提交 | 当前 Mod 已有键保留其拥有文件；继承键按宿主规则写最小覆盖；新键使用已解析的创建目标，详见[本地化归属](localisation-write-ownership.md) |
| `project.new-file.v1` | 明确的新文件创建 | 目标或有效来源已存在时拒绝，不覆盖已有资源 |

父 Mod、DLC 与游戏文件在所有 profile 中始终只读。普通脚本文件不得套用本地化的 `replace/99_*.yml` 规则。语言、已有键归属和插件规则只由共同写入层决定，不要求所有本地化文件具有专用节标记。

## 内置编辑器接入

在编辑器能力注册表声明保存目标、历史和会话资源。保存当前视图时先收束对应范围的输入，按原生文档版本和范围指纹复核审查目标。同一文件中其他对象尚未提交的修改仍保留为草稿。源码视图可以编辑完整文档。

继承文件保留读取来源，只向当前 Mod 写入。对象附属的本地化按[键归属](localisation-write-ownership.md)确定目标。多文件修改通过同一文档事务提交，由宿主返回实际写入、失败和未确认的结果。

## XIAPACK 文件编辑器

以下 API 2.0 清单片段展示接管文本文件时，如何让编辑器声明与权限中的文件范围和 profile 保持一致。

```json
{
  "apiVersion": "2.0",
  "permissions": [{
    "capability": "project.persistence.propose",
    "patterns": ["common/example/**/*.txt"],
    "profiles": ["hoi4.effective-text.v1"]
  }],
  "contributes": {
    "editors": [{
      "id": "com.example.editor",
      "filePatterns": ["common/example/**/*.txt"],
      "persistence": { "profile": "hoi4.effective-text.v1" }
    }]
  }
}
```

```js
const disposeReceipt = client.persistence.onReceipt(handleReceipt)
await binding.updateSource(beforeSource, afterSource)
await client.persistence.requestSave()
```

`requestSave()` 请求宿主保存当前标签页。插件不能直接调用后端写命令。宿主会复检 manifest、文件范围、profile、项目身份、来源层、环境快照和指纹，再进入现有保存协调器。

## 编辑事务与字段缓冲

注册方法、字段提交、关闭与放弃流程统一见[编辑会话与文档历史](editor-document-session.md)。项目会话最多保留 50 条原生事务，撤销与重做合计计算。一次跨文件操作或 AI 批次算一条。保存只推进基线，不会新增或清空历史。上限由 `open_documents/document_history.rs` 中的 `MAX_HISTORY_STEPS` 定义。

## XIAPACK 文档绑定

`client.editor.bindDocument` 接收宿主提供的 `document`，其中包含 `documentId`、`file` 和 `ownerScope`。插件必须提供 `onChanged`、`onState`、`onFlush` 和 `onReset`，可通过 `onError` 处理失败。

- 局部修改调用 `binding.update({ edits, coordinateSystem: "utf16" })`。完整源码编辑可用 `binding.updateSource(before, after)`。等待宿主确认，再使用返回的修订。
- 通过 `onChanged` 接收宿主变更。异步处理时检查 `isCurrent()`，不要把恢复结果再次提交为编辑。需要登记对象键时使用 `binding.declareKeys(bindings)`。
- 订阅保存回执后再请求保存。视图卸载时调用 `disposeReceipt()`、`binding.dispose()` 并释放客户端。关闭一个视图不影响其他订阅者。

绑定示例见 [XIAPACK 插件指南](../guides/XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。宿主使用 `EditorSessionContract.js` 校验会话声明，`check:api-unification` 检查保存入口。生命周期与插件回归分别见 `tests/workspace/documents/editorTransactionLifecycle.test.mjs` 和 `tests/extensions/xiapack/xiapackEditorTransactions.test.mjs`。
