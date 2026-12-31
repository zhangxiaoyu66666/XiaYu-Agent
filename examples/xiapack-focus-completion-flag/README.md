# 国策完成旗标示例

在包含当前 XIAPACK 2.0 契约的夏语智能体中，经 **设置 → 扩展** 安装并启用 本示例的 `.xiapack` 安装包。打开一个 HOI4 工程，再打开 `common/national_focus/` 下有 `completion_reward` 的国策。

- 在顶栏或国策右键菜单点 **检查前置国策**，可看到命中国策的前置条目。该操作可在侧栏未打开时执行，也可从另一个同 ID 国策的右键菜单检查命中的物理定义。
- **前置国策**侧栏随选择更新。它只显示当前国策的摘要。
- 属性中的 **设定完成旗标** 关联 `completion_reward` 直接子级的 `set_country_flag = xia_example_focus_completed`。打开或关闭勾选框后，可在顶栏撤销或重做。用顶栏保存、审查改动，再重新打开源文件核对。省略 `completion_reward`、存在多个匹配或语法无法唯一定位时，编辑器会给出只读原因。

这个示例旗标可以由你的 Mod 加入后续条件。枚举规则只作用于 `xia_example_focus_` 名称空间，工程中其他奖励旗标仍由原流程处理。清单引用同一条 `scriptFields` 规则，宿主负责定位、更新草稿及保存。`src/main.js` 通过公开 SDK 注册命令，并在面板里订阅对象摘要。

解压 XIAPACK 作者工具包，在工具包根目录安装依赖并打包。再次打包时换用新的输出文件名。

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
node .\build-xiapack.mjs .\examples\xiapack-focus-completion-flag
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-focus-completion-flag\package -Output .\dist\dev.example.focus-completion-flag.xiapack -Xiapack
```

变更源码后先重新构建，再打包到新文件名。打包工具会重新计算 `integrity.json`。返回扩展设置可停用或更新本包。若看不到属性，检查组件是否启用以及当前国策是否取自清单声明的文件。若仅能查看，请检查属性旁的原因，并在源码编辑器确认奖励所在的语法位置。
