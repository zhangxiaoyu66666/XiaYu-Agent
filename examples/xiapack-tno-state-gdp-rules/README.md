# TNO 州历史 GDP 分类

在包含当前 XIAPACK 2.0 契约的夏语智能体中，将 本示例的 `.xiapack` 安装包导入 **设置 → 扩展** 后启用。打开 TNO 1.10.0b 或 1.10.0c 工程并进入地图，选中一个州。

- 从顶栏或地图州右键菜单点 **检查州概况**，查看选中或命中的州。选择另一州时，状态检查面板会更新同一摘要。
- 从州属性 **GDP 分类**修改基础分类，可在顶栏撤销、重做或审查并保存。字段只处理 `state.history` 直接子级。日期、条件、清除等产生歧义时会显示只读原因。
- 在内置源码编辑器打开 `history/states/1071-Mosambikinsel.txt`，在 `set_state_flag = GDP_category_` 处触发补全。遇到无效值时，同一条规则会在编辑器和保存审查中标出它。

规则适用于创意工坊项目 `2438003901` 的 `1.10.0b` 和 `1.10.0c` 版本。八项枚举最初取自 `1.10.0b` 的 `common/scripted_effects/TNO_economy_backend_scripted_effects.txt` 中的 `has_state_flag = GDP_category_…`。规则路径为 `state → history → set_state_flag`，只匹配采用该前缀的标记，其他州标记由现有流程处理。

该版本的州文件还写有 `GDP_category_towwn` 和 `GDP_category_small_island`，分别出现在 `1759-Orleansville.txt` 和 `693-Southern Bahamas.txt`。经济脚本没有读取这两个标记，规则会提示审查它们。

解压 XIAPACK 作者工具包，在工具包根目录安装依赖并打包。再次打包时换用新的输出文件名。

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
node .\build-xiapack.mjs .\examples\xiapack-tno-state-gdp-rules
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-tno-state-gdp-rules\package -Output .\dist\dev.example.tno-state-gdp-rules.xiapack -Xiapack
```

重建包后可在扩展设置更新或停用。若打开的是 TNO 子 Mod 或其他版本，先在工程资源中确认当前项目身份及描述文件。

仓库的源码规则原生往返测试读取本机 TNO 文件，在临时项目副本和隔离扩展注册表中安装、启用、保存、重开和停用。测试名为 `xiapack_document_rules_tno_real_mod_round_trip`。
