# HOI4 script completion XIAPACK example

This manifest-only plugin adds English and Simplified Chinese aliases for two templates in the existing HOI4 script completion list. It has no executable entrypoints and requests no permissions.

## Pack and install

Run from the repository root in Windows PowerShell. The shared packer generates `package/integrity.json` and writes the `.xiapack` outside the package source.

```powershell
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-script-completions\package -Output .\dist\hoi4-script-completions-1.0.2.xiapack -Xiapack
```

In Settings → Extensions, install the local package and enable **HOI4 Script Completion Examples**. Open a focus in a HOI4 test project. Start on an empty line in the specified block and select the corresponding language in the existing code search.

| Block | English aliases | Simplified Chinese aliases | Inserted script |
| --- | --- | --- | --- |
| `available` | `date_range`, `between_dates` | `日期范围`, `在两个日期之间` | An `AND` block with `date > 1937.1.1` and `date < 1939.1.1` |
| `completion_reward` | `extra_research_slot`, `grant_research_slot` | `额外科研槽`, `增加研究槽` | `add_research_slot = 1` |

Select the matching item so the editor replaces the typed alias with the script. Disable the plugin and repeat the query to check that its templates disappear. For an update, keep the package `id`, increment `version`, rebuild to a new output filename, and use the installed extension's **Update** action.

[简体中文制作与排错](../../docs/guides/CUSTOMIZATION_SDK.zh-CN.md#仅提供脚本补全的插件) · [English authoring and troubleshooting](../../docs/guides/CUSTOMIZATION_SDK.md#script-completion-only-plugin)
