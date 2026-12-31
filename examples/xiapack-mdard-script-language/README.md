# 红色之梦脚本语言包

在红色之梦 0.10 工程启用此包，打开国策的完成效果。用简体中文搜索 `新兴主义共产主义政党支持率` 可插入 `party_pop_array^4` 的完整效果。已有 `add_to_variable` 块内，在 `var = ` 后输入 `party_pop_array^` 可选 4 至 9。选择一项会补入对应的数组引用。打开效果解析后，浮窗会按当前草稿里的 `value` 显示该槽位和具体变动。`0.05` 表示支持率增加 5 个百分点。

搜索 `工会好感度` 会插入临时变量赋值及随后调用的 scripted effect。浮窗按实际执行顺序读取 `temp_opinion`，例如写成 `-4` 就显示基础变动 `-4`。实施效果的条件、修正和上下限由工程实际解析到的 Mod 脚本决定。

AI 可用相同的中文或英文意图查询 `xia_hoi4_lookup_script_definitions`。工具返回当前工程可用的 `extensionRecipes`、作者模板、解释及签名依据。试着让 AI 「写一个国策奖励，将新兴主义左翼激进主义政党支持率提高 2 个百分点，并让工会好感度提高 7」，然后审查草稿中的 `party_pop_array^5`、`value = 0.02`、`temp_opinion = 7` 和工会调用。

## 制作、打包和更新

`package/manifest.json` 是完整包源文件。作者可修改 `modSupport`、`variableArray.name`、`start` 和 `end` 适配其他项目。`start` 与 `end` 都包含在范围内。在 `insertText` 写 `数组名^{index}`，别名和解释中的 `{index}`、`{label}` 会按槽位替换。可省略 `labels`，缺少的名称会尝试英文名称，再使用 `数组名^序号`。文字说明可使用 `{value}`、`{signedValue}` 和 `{percentagePoints}`。每包展开后最多 512 项，包含普通补全和范围项。

在仓库根目录用 Windows PowerShell 打包。

```powershell
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-mdard-script-language\package -Output .\dist\mdard-script-language-1.0.3.xiapack -Xiapack
```

在「设置 → 扩展」从本地安装并启用。在非目标 Mod 工程或停用后，这套建议和注释不出现。更新时保留 `id`、增加 `version`、重新打包，再选已安装扩展的「更新」。找不到结果时检查项目 `descriptor.mod` 的工坊 ID 和版本、扩展状态、国策字段和搜索语言。工会解释还需要能从当前工程的有效资源层解析出 `change_labour_unions_opinion`，并能读到前面的临时变量数值。

样例的政党顺序来自红色之梦 `history/countries/CHI - China.txt` 的 `set_party_name` 段。显示名称参考其 `localisation/replace/parties_l_simp_chinese.yml`，工会调用来自 `common/national_focus/communist_china.txt`，条件与修正来自父 Mod 的 `common/scripted_effects/00_internal_faction_effects.txt`。
