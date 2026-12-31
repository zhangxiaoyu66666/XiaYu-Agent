# HOI4 档案风图片样式包

此例用一份原创的 `archive.psd` 做出三种原色样式和两种黑白人像样式。在「设置 → 扩展」安装并启用后，领导人大头像和顾问小头像的「模板」下拉菜单、电台生成封面的「蒙版」下拉菜单都会出现对应的档案风选项。选择一张人物或封面图，选样式后调位置和大小，再使用原有的预览、应用和审查保存。黑白领导人和顾问模板复用原有边框与蒙版，通过 SDK 的去色参数处理照片。电台仍生成 `304 × 120` 的左右两帧，右帧有自己的选中描边。

## 从自己的 PSD 制作

准备好带底图和照片槽的分层 PSD。前景框、边饰和电台选中描边可放在单独的层或组。把本例的包清单复制到新工作目录，改 `id`、`name` 和版本，将 `contributes.imageTemplates` 置为空数组。PSD 提取工具用 `psd-tools` 读取真实图层和蒙版。

在仓库根目录执行下面的命令。按你的实际图层路径替换 `0`、`1` 和 `2`。

```powershell
python -m pip install "psd-tools[composite]==1.27.0"
python .\packages\xiapack-sdk\tools\compile-image-style.py .\examples\xiapack-image-styles\archive.psd --list-layers
python .\packages\xiapack-sdk\tools\compile-image-style.py .\examples\xiapack-image-styles\archive.psd .\my-image-pack\package --id my-leader --target leader --zh "我的领导人样式" --en "My leader style" --background 0 --mask 1 --overlay 2 --photo-rect 12 12 132 184
& .\scripts\build\pack-component.ps1 -Source .\my-image-pack\package -Output .\dist\my-image-pack.xiapack -Xiapack
```

`leader` 画布是 `156 × 210`，`advisor` 是 `65 × 67`，`radio` 每帧是 `152 × 120`，`flag` 是 `82 × 52`，国旗编辑器用成品生成三种尺寸。`--photo-rect` 填输出画布上的 `X Y 宽 高`，省略时使用整张画布。默认优先读取图层的 PSD 蒙版，其他图层可以用实际透明度出蒙版。黑白图层可加 `--mask-mode luminance`。程序导出 PNG 和清单，PSD 留在制作目录。载入时按底图、裁过的人像、前景框顺序合成，底图和边框保持自己的位置。原人物或照片已经有的透明边缘会和蒙版相乘。

可用原版 `pack-component.ps1` 重新打包此示例。更新时保留包 ID、递增版本、重新打包，然后在扩展设置选择「更新」。样式缺失时检查包是否为当前工程开启，以及声明的 `target` 是否对应当前入口。蒙版 PNG 的透明度决定裁剪，尺寸要和 `photoRect` 一致。底图和两种前景框 PNG 使用整个目标画布的尺寸。

## 扩展面板的图片浏览器和右键菜单

下例假定扩展自己的界面中已有一个名为 `image-preview` 的按钮或预览区域。把这段放进包原有的 UI 入口。`sdk` 是通过 `createXiapackRpcClient` 创建的连接。

```js
const preview = document.querySelector("#image-preview")
const file = "assets/image-styles/my-leader/background.png"
preview.addEventListener("click", () => void sdk.media.openImageViewer(file))
preview.addEventListener("contextmenu", event => {
  void sdk.ui.showContextMenu(event, [{ id: "show-source", label: "查看底图" }])
})
const unsubscribe = sdk.ui.onContextMenuAction(id => {
  if (id === "show-source") void sdk.media.openImageViewer(file)
})
window.addEventListener("pagehide", unsubscribe, { once: true })
```

图片来自 `assets/` 中已打包的文件。查看当前 Mod 的图片时用 `sdk.media.openImageViewer("gfx/leaders/example.dds", { source: "project" })`，清单需为该路径声明 `project.binary.read`。菜单项也可带 `commandId` 执行同包声明的工作区命令。`disabled: true` 显示禁用状态。菜单标签由作者提供，菜单行为和图片查看器由宿主负责。

## 扩展面板的通用选图与蒙版编辑

把下列代码接到扩展自己的按钮。示例使用包里已有的领导人蒙版，用户可在编辑窗裁剪、旋转、选择模板，也可以换底图、蒙版和前景叠层。

```js
document.querySelector("#edit-image").addEventListener("click", async () => {
  const picked = await sdk.media.editImage({mode:"select"})
  if (!picked) return
  const result = await sdk.media.editImage({
    mode:"crop",
    selectionId: picked.selectionId,
    target: "leader",
    styleId: "archive-leader",
    layers: { mask: { file: "assets/image-styles/archive-leader/mask.png" } },
  })
  if (result) document.querySelector("#image-preview").src = result.dataUrl
})
```

只要选图时用 `selectImage()`。要一步选图再编辑时可以直接调用 `editImage()`。已知图片路径时传 `{ file, source }`，同样可以预填 `layers.background`、`layers.mask`、`layers.overlay`。图片选择凭据只在当前扩展视图生效。项目图片和图层分别检查 `project.binary.read`。自定义画布填 `{ target: "image", width: 320, height: 240 }`。点击「使用图片」返回 PNG 与尺寸，取消返回 `null`。如需写入当前 Mod，使用现有 `draft.proposeBinary` 提交审查。
