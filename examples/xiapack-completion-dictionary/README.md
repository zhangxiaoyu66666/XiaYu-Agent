# HOI4 补全词库

在「设置 → 扩展」安装本地文件 `dev.example.hoi4-dictionary.xiapack`，然后启用 **HOI4 补全词库**。需要支持 `replace`、`cursorOffset` 和 `modifier` 的宿主版本。包里只有清单和完整性索引，无执行入口，不请求读写权限。

| 输入位置 | 简体中文搜索词 | 英文搜索词 | 选中后的效果 |
| --- | --- | --- | --- |
| 国家效果 | 替换民族精神 | Swap ideas | 修改 `swap_ideas` 的说明和模板，光标停在 `add_idea` 的值处 |
| 国家效果 | 限时换精神 | Timed spirit swap | 新增一份含 `days` 的替换模板 |
| 地区条件 | 资源大于 | Resource threshold | 修改 `has_resources_amount`，保留 `amount >` 比较符 |
| 普通修正项 | 稳定度加成 | Stability bonus | 修改 `stability_factor` 的说明，留空数值 |

## 制作自己的包

1. 复制 `package/manifest.json` 到新目录，修改包的 `id`、`name`、`publisher`。在 `contributes.scriptCompletions` 里编辑词条。一个包内的词条 ID 不区分大小写且不能重复。
2. 新增用独立的 `id`。修改已有项用它的原始 `id` 和 `kind`，并写 `"replace": true`。只对有效候选生效，保留作用域、原始搜索词和修正项类型。多个包修改同一项时，按包 ID 升序取第一份。停用后自动恢复下一份或原项。
3. `aliases` 按 HOI4 语言分组。第一个词也是候选下方的说明。`insertText` 使用 LF 换行。`cursorOffset` 从零开始，按 UTF-16 计数，在 JavaScript 中可用 `"swap_ideas = {\n\tadd_idea = ".length` 得到 27。指定光标时，换行后用于缩进的 `\t` 会跟随当前行对齐。省略光标时保留原文并停在末尾。
4. 从仓库根目录调用通用打包器。将示例源码路径换成你的目录，输出文件名须未被占用。

```powershell
.\scripts\build\pack-component.ps1 -Source .\examples\xiapack-completion-dictionary\package -Output .\dist\my-dictionary-1.0.0.xiapack -Xiapack
```

更新时保留包 ID、递增 `version` 后重新打包。在「设置 → 扩展」执行「更新」。词库只改联想展示和接受时插入的文本。它不会改游戏语法、校验器或磁盘上的 Mod。

## English

Install the local package from Settings → Extensions. Edit the manifest in `package` and run the command above with a new output path. Each unique ID adds a snippet by default. Use the existing command ID with its exact role and `replace: true` to customize a matching host candidate. Scope restrictions still apply. Set `cursorOffset` in UTF-16 code units using LF line endings. The first alias in each HOI4 language supplies the description. Disable the dictionary to restore the original suggestions.
