# Host resource write policies / 宿主资源写入规则

## Contract

Manual copying preserves the source's relative filename, language and bytes,
including YML. An existing destination requires overwrite, rename or cancellation.
Copying does not invoke localisation override naming.

Editor saves materialize canonical documents before applying write rules.
Localisation key ownership and default routing are maintained in the
[localisation ownership contract](localisation-write-ownership.md): an existing
current-Mod key keeps its owning file; inherited, new-language and missing-key
operations use their respective host-resolved targets. Display language and an
editor's creation preference do not relocate an existing key. No implicit
translation is performed. Parent, DLC and game source files remain immutable.

The shared parser and line writer retain unrelated destination entries. Value
changes preserve destination metadata; metadata edits use a three-way merge.
Full-text conflicts fail with `LOCALISATION_FULL_TEXT_MERGE_REVIEW_REQUIRED`;
conflict markers are never written. Files use the existing UTF-8 BOM codec.

## Plugin declaration

This declaration contributes a path policy, not a filesystem callback or a write
permission. It applies at the canonical text stage (`hoi4.effective-text.v1`),
including candidates produced by structured editors. Other persistence adapter
profiles are not valid rule profiles; unsupported rules are rejected at install,
not silently registered. Existing persistence APIs keep their own profiles.

```json
{
  "permissions": [{
    "capability": "project.write-policy.propose",
    "patterns": ["localisation/**"],
    "profiles": ["hoi4.effective-text.v1"]
  }],
  "contributes": {
    "writePolicies": [{
      "schema": "xia.write-policy.v1",
      "id": "custom-localisation",
      "priority": 100,
      "match": {
        "operations": ["edit-save"],
        "patterns": ["localisation/**"],
        "sourceLayers": ["project", "parent", "game", "dlc"],
        "profiles": ["hoi4.effective-text.v1"]
      },
      "target": {
        "kind": "localisation-override",
        "directory": "localisation/{folder}/replace",
        "prefix": "90_",
        "language": { "kind": "configured" }
      },
      "contentProfile": "hoi4.effective-text.v1"
    }]
  }
}
```

- `preserve-relative` keeps the destination path; it does not authorize overwrite.
- `localisation-override` supports only the shown directory template. A prefix
  cannot contain path separators. It cannot match `copy`.
- `language` is `configured`, or `{"kind":"fixed","locale":"l_…"}` using
  a registered language-to-folder mapping.
- Both source and destination must match the contributor's permission scope.
  Caller permissions, confirmation, exact document versions and atomic commit
  validation still apply independently.
- Only active, enabled packages contribute. A highest-priority tie is an error.
  Package changes invalidate the rule revision and outstanding native reviews.
- Review and save receipts report actual destinations. Plugins must adopt the
  receipt's filename; host sessions retain their canonical document identity and
  undo history after retargeting.

## 中文说明

主动复制任何文件（包括 YML）都保留原名、语言及原始字节，重名时选择覆盖、
重命名或取消，不自动添加 `99_`。

编辑器先物化规范文档，再应用宿主规则。本地化键的默认目标统一以
[本地化写入归属](localisation-write-ownership.md)为准：当前 Mod 已有键保留拥有文件，
继承键、目标语言变化和缺失键分别解析目标，不能把所有编辑都送入 `replace/99_*`。
父 Mod、DLC 和游戏源文件不修改，也不会自动翻译文本。默认保留未编辑的键和注释；
全文合并冲突时拒绝写入，不将冲突标记写进 Mod。

插件使用上面的 `writePolicies` 声明特殊目标规则。规则在统一文本候选阶段生效，
不是额外写文件接口。当前规则的内容协议是 `hoi4.effective-text.v1`，不接受无法
实际派发的其他适配器协议。插件原有保存接口及权限不因此扩大。

`preserve-relative` 保持相对路径；`localisation-override` 可声明合法前缀，语言
可以跟随程序设置或指定已注册的语言。两者均不能绕过确认、源/目标权限、版本
检查和宿主原子写入。规则优先级最高者相同则拒绝；禁用或更新插件会使旧审查失效。

编辑器的接入步骤见[持久化 SDK](WORKSPACE_PERSISTENCE_SDK.zh-CN.md)。维护者可在宿主源码仓库的 `src-tauri/src/backend/resource_write/` 查看路径策略实现，在 `docs/superpowers/reports/2026-09-22-shared-resource-write-verification.md` 查看当时实际验证的入口和范围。
