# XIAPACK 2.0 内联工具示例

从作者工具包根目录执行以下命令。工具包中的 `examples/xiapack-inline-tools/` 已按可构建目录排好，`src/` 存放源码，`package/` 存放清单和界面。首次安装依赖后只需重复构建和打包，重打包时请换一个输出文件名。

Run these commands at the root of the Author Kit. Install dependencies once, then rebuild and package with a fresh output name after each change.

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
node ./build-xiapack.mjs ./examples/xiapack-inline-tools
if ($LASTEXITCODE -ne 0) { throw 'XIAPACK build failed.' }
./scripts/build/pack-component.ps1 -Source ./examples/xiapack-inline-tools/package -Output ./dist/inline-tools.xiapack -Xiapack
```

在测试 Mod 中安装并启用插件。在事件效果块或国策奖励块输入 `@`，显式选中命令。三种模式都以选择顺序为准。

- `@地区提示` 打开抽屉。框选地区后，确认将脚本和本地化条目一起写入草稿。取消选择或关闭抽屉时不提交。
- `@转让地区` 打开表单。选择接收国和地区，确认后生成带国家作用域的多行效果。
- `@选择地区` 直接打开地图。框选后，每行插入一个地区编号对应的效果，继承当前缩进。

用撤销检查草稿和脚本是否同步恢复。确认草稿内容后再保存。

Enable the package in a test Mod. In an event effect or a focus reward, type `@` and choose a command. Try `@stateTooltip` for the drawer and companion localisation draft, `@transferStates` for the form, or `@pickStates` for the map picker. Cancel first, then confirm a selection and undo it. Review the changes before saving.
