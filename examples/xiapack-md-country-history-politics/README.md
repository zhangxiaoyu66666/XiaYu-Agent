# 千禧黎明 · 国家历史政党

适用于《千禧黎明》2.0.3（Steam 工坊 ID `2777392649`）的 XIAPACK。它在夏语内置的「国家历史」编辑器旁增加「千禧黎明政党」面板。独立作者使用公开 SDK、公开接口说明和 Mod 样本完成。

## 安装与使用

1. 在包含当前 XIAPACK 2.0 契约的夏语中打开 **设置 → 扩展**，安装并启用 **千禧黎明 · 国家历史政党** 的 `.xiapack` 安装包。
2. 打开一份《千禧黎明》2.0.3 的**可写工作副本**。保留原来的 Mod 描述文件，再从项目树打开国家历史。当前宿主用活动项目的描述文件匹配插件，父 Mod 中有《千禧黎明》的独立子 Mod 不会因此自动启用。
3. 在 **千禧黎明政党** 选择历史日期和政党。选择同阵营另一政党、输入目标支持率，点击 **应用到草稿**。侧栏和源码能看到同一份改动。使用夏语顶栏撤销、重做或保存，确认审查后才会写盘。
4. 保持国家历史页签打开，在顶栏「项目语言」中切换写入语言。已输入的党名按语言和政党分别保留，切回即可接着编辑。点击 **审查党名修改** 后，确认才会写入当前语言的本地化文件。党名改动影响所选语言中使用同一游戏键的地方，包括其他历史日期。

美国 2000.1.1 示例选共和党与民主党，把共和党的脚本设定值由 27% 改为 28%。民主党的脚本设定值从 32% 变为 31%，历史文件中只改动这两个数字。英语党名改动使用 USA.conservatism，保留名称前已有的游戏图标。

## What the changes affect

- **Starting support** changes two direct numeric SET assignments in the selected date. Input has 0.1 percentage-point precision. Millennium Dawn's add_up_party_totals effect scales each party's declared share to its outlook's popularity when startup_politics runs. Preserving the two-party sum preserves that outlook's denominator. The resulting gameplay percentage can still differ from the declared value. For the USA example, the Western party seeds sum to 63% and the outlook's historical support is 63%, so the opening shares track the declared values before other game effects.
- **Displayed names** override the country-specific key using HOI4 localisation. The first save creates localisation/english/replace/zz_xia_md_party_titles_l_english.yml (or localisation/simp_chinese/replace/zz_xia_md_party_titles_cn_l_simp_chinese.yml). Later saves edit one value or append one key, preserving the other entries and existing line endings. The proposal begins with an HOI4 language header. XiaYu supplies the UTF-8 BOM on disk. The panel follows the project write language and verifies it again before sending an edit to review. Outer sprite and colour markup stays attached. A file with an existing competing replacement, an ambiguous entry, or active code embedded in the text needs manual review.
- **Scope limits.** The current selection comes from a dated history block with explicit party assignments. A transfer needs one direct start_politics_input followed by the assignments and one direct startup_politics, plus two unambiguous entries in the same outlook. Duplicate date blocks and script-controlled support require direct history editing. Generic names, names with country-specific date/flag branches, keys shared across countries, and missing exact-language entries need direct script or localisation editing. Conditional keys retain their original value when the corresponding branch wins. Later game events can change the opening support or select another localisation key.
- The extension uses XiaYu's public read, parse, localisation, and draft services. XiaYu owns the review, version check, and save action. Disabling the plugin removes its panel on reopening the editor. Confirmed Mod edits remain on disk.

## Build and verify

Run `npm ci` at the root of the extracted author kit. Then change to `examples/xiapack-md-country-history-politics` and run these commands.

~~~powershell
npm test
node ..\..\build-xiapack.mjs .
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
& ..\..\scripts\build\pack-component.ps1 -Source .\package -Output .\dist\md-country-history-1.1.8.xiapack -Xiapack
~~~

The packer creates a new unsigned archive with an integrity manifest. Choose a new output path for a rebuild. Keep the manifest ID stable and increase its version for an installable update. The synthetic example in fixtures/illustrative-history.txt is for verification and does not ship inside the archive.

The packaged index is generated from Millennium Dawn's public game data. The generator verifies all slots against the two election display maps and the reset array's size, derives the outlook boundaries from set_outlook_from_party_index, and classifies each country's scripted title branch across all 24 display keys. It emits slot IDs, outlook IDs, localisation key names, and conditional/ambiguous markers. The existing MD reference files and game text stay out of the archive. A game update needs a fresh compatibility review before changing the pinned version.

To verify or regenerate the index from the local MD 2.0.3 sources, use:

~~~powershell
node .\scripts\generate-md-index.mjs <MD-reference-directory> --check
~~~

Omit --check to regenerate the JavaScript index. Set the MD_REFERENCE_DIR environment variable to the same directory before running npm test to include the real USA, United Kingdom, Brazil, and Canada source checks. The tests cover both proposal paths, numeric guards, exact source preservation, exact language selection, draft cancellation, stale versions, and localisation markup. Use a disposable MD working copy to verify install, review, persisted writes, cancellation, and reopening in the host. To verify game presentation, activate the modified copy in HOI4 and start a fresh game at the tested date and language.

## Windows 原生复验

从仓库根目录运行 验收脚本 `scripts/verification/verify-xiapack-country-history-native.mjs`（仅宿主源码仓库提供）。按顺序传入隔离宿主 `aii022_native_replay.exe`、Playwright `index.mjs`、Windows SDK `mt.exe`、HOI4 安装目录、千禧黎明 2.0.3 安装目录和安装包路径。脚本复制实际美国和德国历史、两种语言的党名、意识形态及开局文件，在隔离工程完成审查、保存和回读。工坊安装只读，原始历史和本地化文件逐字节核对。

- 旧版 1.1.3 在同一美国页签里切两次写入语言，侧栏卸载并重挂两次，切回英语后丢失待审查党名。新版 1.1.4 从原生设置页安装后，在同一页签执行「填英文 → 切中文填中文 → 切回英文 → 审查并保存英文 → 切回中文审查并保存」。原侧栏的 iframe 和窗口全程为同一实例，新增、移除、重新加载和 `srcdoc` 修改均为零。切回每种语言时都找回了对应草稿。
- 首次取消英文审查时，两份目标文件都未生成，英文草稿仍在。确认英文后，仅 `localisation/english/replace/zz_xia_md_party_titles_l_english.yml` 含 `XIAPACK Test Republican Party`。确认中文后，`localisation/simp_chinese/replace/zz_xia_md_party_titles_cn_l_simp_chinese.yml` 含 `XIAPACK 测试党名`，英文文件字节一致。两份文件均逐字节校验，包括一个 UTF-8 BOM、对应语言头和带原图标的 `USA.conservatism`。
- 美国 2000.1.1 支持率首次取消审查时磁盘原样，第二次确认后历史文件只有 `0.270 → 0.280` 和 `0.320 → 0.310` 两处变化。打开德国再重开美国页签，支持率和两种党名均能读回。德国及原始工坊文件通过字节比较，设置页停用包通过，隔离原生宿主退出码为 `0`。
- 1.1.4 的插件测试 16 项、`npm run test:xiapack` 145 项和 `npm run build:ui` 均通过，新增侧栏生命周期回归纳入 `test:editor-lifecycle`。

### 1.1.5 共享草稿复验

- 在美国 2000.1.1 通过侧栏应用 27% → 28%。在源码读到未落盘的两个支持率修改，从源码撤销，在国家历史重做，再回源码核对。顶栏首次保存时取消审查，原文件保持原字节。第二次确认后，只写入 `0.270 → 0.280` 和 `0.320 → 0.310`。重新打开美国后读回 28%。
- 同一国家历史页签中切换中英文，侧栏在两份党名输入、审查、保存期间维持同一 iframe。取消审查保留输入。两份本地化文件分别核对 UTF-8 BOM、语言头、`USA.conservatism`、游戏图标和党名，重开后逐语言读回。
- 对德国副本的重复 CDU 支持率，验证顶栏计数、工程检查、源码第 2 行第 12 列的光标定位和 CodeMirror 警告标注。确认插件停用和隔离宿主退出，原工坊历史及本地化文件逐字节一致。
