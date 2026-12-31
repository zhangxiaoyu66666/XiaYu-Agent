# 主题包（`.xiadev-theme`）制作说明

## 宿主样式与恢复

选择器使用类、ID、`data-*`、`aria-*` 或 `:scope`，每个选择器最多 12 个组成部分，每条规则最多 8 个选择器。整份样式最多 256 条规则、1,024 项声明、12,000 个语法节点。允许配色、边框圆角、字体族、字重、字形、填充和描边。布局、点击行为、透明度、滤镜、动画、自定义属性声明、通配选择器、嵌套规则、At 规则和 `!important` 均会被拒绝。复杂视觉效果请放在场景内部。

导入、市场验证和运行时都检查主文档样式。请为 `text` 选用不透明颜色。它与 `appBg`、`panel` 合成后的各渐变色标至少保持 4.5∶1 对比度，文字不能在渐变中途与背景交叉。纯色标题栏由宿主单独选择文字颜色。设置导航和确认弹窗使用宿主配色，作者样式不能覆盖设置页和弹窗。导入主题需在 20 秒内确认，超时恢复原选择。

前景色变量只允许引用宿主的文字颜色。设置入口保留内置图标。自定义前景色请使用不透明色值，例如 #242424。
正文使用单色。文字、填充、描边、光标和强调色相对可见底色至少达到 4.5∶1。局部反色请在同一选择器中明确指定前景和背景，如 `.badge { color: #111; background-color: #f5c542 }`。只改背景时，校验会考虑从其他规则继承的文字颜色，包括不透明父元素的文字颜色。安装时保存并签验调色板，加载样式时再次检查。复杂的选择器叠加仍需作者在实际界面检查。


桌面端将资源签收、安装摘要、详情和待回收键保存在 `theme-assets/scene-approvals.sqlite3`。导入锁仅保护提交前的临时资源。窗口按需读取当前主题，清除 WebView 数据不会删除安装登记。未发布版没有旧注册表迁移，请保留源包并重新导入。

场景和幻灯片最多声明 32 个不同的图像或视频。PNG、JPEG、WebP、GIF、WebM、MP4 均计入预算。静态图最大 4096 × 4096。视频和动图每边最多 4096，每帧面积最多 4096 × 2160 像素。各场景分别计费，另加最大幻灯片，合计最多 64 × 1024² 像素（单份 RGBA8 为 256 MiB），其中视频和动图合计最多 16 × 1024² 像素。静态和动画图像按完整画幅累计最多 128 × 1024² 像素，单文件最多 512 帧。每个场景中，同一声明视频只能绑定一个解码元素。切换前先释放旧来源。隐藏窗口卸载场景。请尊重减少动态效果偏好。

原图、缩小版、场景文件和索引共用 64 MiB 安装上限。导入按全部不同文件累计解码量，动图合计最多 2,048 帧，单张最多 512 帧。视频经 FFprobe 核对尺寸、时长、视频包数、帧率和码率。单个视频最多 300 秒、约 60 fps、50 Mbit/s，按实际视频包时间戳和平均帧率核算。首页轮播按开销最大的一项计入播放预算，同时播放的场景逐项累加。每个场景内同一动图或视频只使用一次，CSS 背景和 SVG 图片也计入。禁止 Worker 和嵌套页面，包含空白子帧。

在设置的扩展性能页选择自动、低、中或高。主题、桌宠和插件共用同一个选择。下表列出自动分档条件。桌面按可用硬件在挂载场景时自动选择画质。脚本可读 `xiaTheme.quality`，取值为 `low`、`medium` 或 `high`。按实际图片尺寸绘制，粒子数量和视频素材可按档位选择。

| 画质 | 物理内存与单卡专用显存 | 场景静图最长边 | 动画回调 |
| --- | --- | --- | --- |
| 高 | 内存 > 16 GiB，显存 ≥ 4 GiB | 原图，最多 4096 | 跟随显示器 |
| 中 | 未达到高档，内存 > 8 GiB，显存 ≥ 2 GiB | 2048 | 约 30 帧/秒 |
| 低 | 其余配置或无法识别 | 1024 | 约 15 帧/秒 |

导入时保留原图，大静图按比例生成较小版本，纳入完整性检查和磁盘配额。动图和视频保留原始时序与分辨率。内存使用率达到 80% 或可用内存低于 4 GiB 时最高中档，达到 90% 或低于 2 GiB 时用低档。重新显示窗口会重新评估。运行中共享 GPU 持续繁忙时，宿主可临时进一步限制动画回调。帧率限制只作用于 `requestAnimationFrame`。

[English](xiadev-theme-pack.md) | **简体中文**

打包、安装和同 ID 更新的流程见[自定义组件与 SDK 总说明](CUSTOMIZATION_SDK.zh-CN.md)。

v1 根目录的 `manifest.json` 声明 `schema: "xia-agent.theme-pack.v1"`，并在 `theme` 中填写稳定 ID、版本和必填配色。在仓库根目录运行 `powershell -NoProfile -File ./scripts/build/pack-component.ps1 -Source ./my-theme -Output ./my-theme.xiadev-theme`，再从设置的外观页面导入外部主题。

`.xiadev-theme` 用于更换夏语智能体的配色、背景、标题栏装饰和部分 Fluent 图标。主题还可以在声明的场景槽位里渲染自己的 HTML、CSS 和 JavaScript。

场景在独立沙箱中运行。项目文件、编辑器命令和 Agent 能力由 [XIAPACK](XIAPACK_PLUGIN_SYSTEM.zh-CN.md) 提供。

## 最快制作流程

1. 新建一个文件夹，在根目录创建 `manifest.json`。
2. 先填写主题标识、版本和五个必需颜色令牌，确认主题可以导入。
3. 将可选图片放进 `assets/`，再逐项配置背景、装饰或图标。
4. 将 `manifest.json` 和用到的 `assets/`、`runtime/` 目录直接放在压缩包根目录。
5. 把 `.zip` 扩展名改为 `.xiadev-theme`。
6. 在“设置 → 外观 → 外挂主题”中导入并选择主题。

## 最小主题

最小主题不需要任何图片：

```text
my-theme.xiadev-theme
└─ manifest.json
```

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "midnight-blue",
    "version": "1.0.0",
    "label": "Midnight Blue",
    "note": "深蓝色低对比主题",
    "colorScheme": "dark",
    "tokens": {
      "appBg": "#10151d",
      "titlebarBg": "#151c26",
      "panel": "#1b2430",
      "text": "#e7edf5",
      "accent": "#5aa9ff"
    }
  }
}
```

五个必需令牌是 `appBg`、`titlebarBg`、`panel`、`text` 和 `accent`。缺少任何一个都会导入失败。

`theme.id` 是主题的稳定标识：长度为 2 到 48 个字符，只能使用小写字母、数字和横线，并以字母或数字开头。`label` 最长 80 个字符，`note` 最长 180 个字符。`colorScheme` 使用 `light` 或 `dark`，用于告诉应用这套颜色属于浅色还是深色体系。

## 版本、作者与兼容范围

- `version` 必填，使用严格的语义化版本号，例如 `1.0.0` 或 `2.0.0-beta.1`。
- `author` 可选。删除控制字符并去除首尾空白后，长度为 1 到 120 个 Unicode 字符。
- `host` 可选，用于声明支持的应用版本。必须同时提供 `minVersion`（含下界）和 `maxVersionExclusive`（不含上界）。按语义化版本优先级，下界必须小于上界。例如 `"host": { "minVersion": "0.2.0", "maxVersionExclusive": "1.0.0" }` 支持夏语智能体 `0.2.2`。

外观设置显示主题版本、兼容状态，以及作者提供的署名。如果应用更新后超出已安装主题的兼容范围，设置中仍可移除该主题。导入和选择主题时，主题必须兼容当前应用版本。

## 完整目录示例

```text
example.xiadev-theme
├─ manifest.json
├─ assets/
│  ├─ titlebar-center.png
│  ├─ startup-background.webp
│  ├─ home-background.webp
│  ├─ project-sidebar.webp
│  ├─ agent-panel.webp
│  ├─ workspace.webp
│  ├─ app-logo.png
│  ├─ save.svg
│  ├─ home-slide-01.webp
│  └─ fonts/
│     └─ reading-sans.woff2
└─ runtime/
   └─ workspace.css
```

所有被引用的图片都必须位于 `assets/` 下。路径使用正斜线，例如 `assets/save.png`；不能使用反斜线、绝对路径或 `../`。

## 颜色令牌

令牌只控制应用已经开放的视觉变量，未知名称会被忽略。

<!-- theme-vocabulary:start -->
全部令牌：`appBg`、`titlebarBg`、`shellBg`、`panel`、`panelStrong`、`controlBg`、`controlBgSoft`、`text`、`muted`、`line`、`lineStrong`、`accent`、`accentSoft`、`shadow`、`danger`、`success`、`warning`。

装饰槽位：`titlebarLeft`、`titlebarCenter`、`titlebarRight`。

背景槽位：`startup`、`home`、`projectSidebar`、`agentPanel`、`workspace`。

场景槽位：`startup`、`home`、`projectSidebar`、`agentPanel`、`workspace`、`sidebarWidget`、`agentWidget`。

样式区域（`data-xia-theme-surface`）：`titlebar`、`home`、`project-sidebar`、`agent-panel`、`workspace`、`statusbar`。

清单字段：`version`、`author`、`host`、`minVersion`、`maxVersionExclusive`、`fonts`、`height`。
<!-- theme-vocabulary:end -->

令牌用途：

| 令牌 | 用途 |
| --- | --- |
| `appBg` | 应用最外层背景 |
| `titlebarBg` | 标题栏背景 |
| `shellBg` | 主工作台背景 |
| `panel`、`panelStrong` | 普通和强调面板 |
| `controlBg`、`controlBgSoft` | 输入框、按钮等控件背景 |
| `text`、`muted` | 主文字和次要文字 |
| `line`、`lineStrong` | 普通和强调边界线 |
| `accent`、`accentSoft` | 主强调色和弱强调底色 |
| `shadow` | 面板阴影 |
| `danger`、`success`、`warning` | 错误、成功和警告状态 |

颜色支持十六进制、`rgb()`、`rgba()`、`hsl()` 和 `hsla()`。只有 `appBg`、`shellBg` 可以使用受限的 `linear-gradient()` 或 `radial-gradient()`；`shadow` 可以使用受限阴影值。主题值不能包含 `url()`、分号、花括号或 HTML 片段。

可选的 `palette` 最多放 6 个颜色，用于主题预览：

```json
"palette": ["#10151d", "#5aa9ff", "#e7edf5"]
```

## 背景图片

新标签页和互助会（市场）共用 `home` 背景。聊天页、引导模式和专业模式的 AI 面板共用 `agentPanel` 背景。静态图片和动态场景都按这个范围显示。切换标签页时，只有前台可见的槽位运行场景。

背景可以直接写图片路径：

```json
"backgrounds": {
  "home": "assets/home-background.webp"
}
```

需要控制显示方式时写成对象：

```json
"backgrounds": {
  "home": {
    "asset": "assets/home-background.webp",
    "fit": "cover",
    "position": "center",
    "overlay": 0.58
  }
}
```

- `asset`：`assets/` 下的图片路径。
- `fit`：`cover`、`contain`、`auto` 或 `stretch`。
- `position`：`center`、`top`、`right`、`bottom`、`left`、`top left`、`top right`、`bottom left` 或 `bottom right`。
- `overlay`：范围 `0` 到 `0.95`。数值越大，前景面板越实、背景越淡，文字通常也越容易阅读。

示例：

```json
"backgrounds": {
  "startup": { "asset": "assets/startup-background.webp", "fit": "cover", "position": "center", "overlay": 0.58 },
  "home": { "asset": "assets/home-background.webp", "fit": "cover", "position": "center", "overlay": 0.42 },
  "projectSidebar": { "asset": "assets/project-sidebar.webp", "fit": "cover", "position": "center", "overlay": 0.70 },
  "agentPanel": { "asset": "assets/agent-panel.webp", "fit": "cover", "position": "top", "overlay": 0.72 },
  "workspace": { "asset": "assets/workspace.webp", "fit": "cover", "position": "center", "overlay": 0.78 }
}
```

## 标题栏装饰

标题栏提供左、中、右三个装饰槽位：

```json
"decorations": {
  "titlebarCenter": "assets/titlebar-center.png"
}
```

装饰图不会接收鼠标事件，也不会覆盖窗口控制按钮。建议使用透明 PNG 或 WebP，并在不同窗口宽度下检查裁切效果。

## 自定义图标

`icons` 使用应用内部的 Fluent 图标名作为键：

```json
"icons": {
  "appLogo": "assets/app-logo.png",
  "save": "assets/save.svg",
  "folderOpen": "assets/folder-open.png"
}
```

常用键包括 `appLogo`、`save`、`folderOpen`、`settings`、`bot`、`send`、`add`、`dismiss` 和 `arrowUndo`。未提供的图标继续使用应用内置图标。图标键必须以小写字母开头，后续可使用英文字母或数字，最长 48 个字符。

建议使用透明 PNG、WebP 或静态 SVG，并保留足够留白。`appLogo` 会在应用下一次显示启动画面时替换启动图标。SVG 支持几何图形、路径、分组、渐变、裁切、蒙版，以及受支持属性内的同文件片段引用，例如 `fill="url(#paint)"`。文字请转成路径。脚本、事件属性、动画、外来元素、嵌入图片、内联样式和外部资源均会被拒收。

### 顶栏图标方案

用户在「⋮ → 自定义顶栏 → 图标方案」选择「跟随主题」后，会采用当前主题的整套顶栏图标。切换到「内置图标」只影响顶栏。主题不能修改按钮顺序、显隐、快捷键或扩展权限。设置入口、更多菜单和窗口控制键由应用保留。

在同一个 `icons` 对象里使用 `titlebarSearch`、`titlebarSave`、`titlebarUndo`、`titlebarRedo`、`titlebarRibbon`、`titlebarExtensions`、`titlebarFeedback`、`titlebarManual`。例如 `"titlebarSave": "assets/top-save.svg"` 只替换顶栏的保存按钮。缺项先使用通用图标，如 `save`，再使用内置图标。功能区的箭头以朝下为基准，由应用按展开状态旋转。

固定扩展使用 `titlebarPin` 加扩展 ID。小写字母和数字不变，点号、连字符、下划线分别换成大写 `D`、`H`、`U`，原有大写字母前加 `X`。例如 `dev.localisation` 对应 `titlebarPindevDlocalisation`。键名超过 48 个字符或未提供图片时显示扩展简称。

## 本地字体

`theme.fonts` 最多声明 4 个 WOFF2 字体。每个文件最大 2 MiB，直接放在 `assets/fonts/` 下。字体族名必须以 ASCII 字母开头，最长 48 个字符，只能使用 ASCII 字母、数字、空格或短横线。末尾不能有空格，名称按忽略大小写判断是否重复。

```json
"fonts": { "Reading Sans": "assets/fonts/reading-sans.woff2" },
"stylesheet": "runtime/workspace.css"
```

应用负责注册字体，并在切换主题时释放。在主题样式表中通过 `font-family` 引用已声明的字体族。发布时使用你有权分发的字体。

## 首页轮播

首页可以按清单顺序播放最多 8 张图片：

```json
"homeSlideshow": {
  "intervalMs": 5000,
  "slides": [
    {
      "image": "assets/home-slide-01.webp",
      "name": "角色名",
      "tip": "一句简短说明"
    }
  ]
}
```

`intervalMs` 范围为 2000 到 30000 毫秒。每张幻灯片的 `name` 最长 80 个字符，`tip` 最长 180 个字符。

动图或视频用 `media` 指向包内的 GIF、MP4 或 WebM。可以同时用 `image` 指定静态封面，加载期间或系统启用减少动态效果时显示。纯静态幻灯片只写 `image`。以下清单会用一张动图取代整组默认人物轮播：

```json
"homeSlideshow": {
  "slides": [
    { "media": "assets/portrait.gif", "image": "assets/poster.webp", "name": "角色名" }
  ]
}
```

多张幻灯片可以混用图片、GIF 和视频。只有当前项播放，视频静音循环，切换幻灯片或离开首页时释放播放资源。媒体按高级主题包的配额校验，每个文件最大 32 MiB，整包最大 64 MiB。请把媒体一起压入发布用的主题包。

## 完整 `manifest.json` 示例

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "example-red",
    "version": "1.0.0",
    "author": "Example Studio",
    "host": { "minVersion": "0.2.0", "maxVersionExclusive": "1.0.0" },
    "label": "Example Red",
    "note": "暗红色主题示例",
    "colorScheme": "dark",
    "palette": ["#18090c", "#c52b36", "#f2d8b0"],
    "tokens": {
      "appBg": "linear-gradient(135deg, #18090c, #2b1015)",
      "titlebarBg": "rgba(53, 9, 15, 0.88)",
      "shellBg": "#1c0c0f",
      "panel": "#241014",
      "panelStrong": "#30161b",
      "controlBg": "#35191f",
      "controlBgSoft": "#2a1418",
      "text": "#f2d8b0",
      "muted": "#bd9f91",
      "line": "#6f343b",
      "lineStrong": "#98505a",
      "accent": "#c52b36",
      "accentSoft": "rgba(197, 43, 54, 0.20)",
      "shadow": "0 18px 48px rgba(0, 0, 0, 0.45)",
      "danger": "#ff6b72",
      "success": "#5ec98b",
      "warning": "#e8b65b"
    },
    "decorations": {
      "titlebarCenter": "assets/titlebar-center.png"
    },
    "backgrounds": {
      "startup": { "asset": "assets/startup-background.webp", "fit": "cover", "position": "center", "overlay": 0.58 },
      "home": { "asset": "assets/home-background.webp", "fit": "cover", "position": "center", "overlay": 0.42 },
      "projectSidebar": { "asset": "assets/project-sidebar.webp", "fit": "cover", "position": "center", "overlay": 0.70 },
      "agentPanel": { "asset": "assets/agent-panel.webp", "fit": "cover", "position": "top", "overlay": 0.72 },
      "workspace": { "asset": "assets/workspace.webp", "fit": "cover", "position": "center", "overlay": 0.78 }
    },
    "icons": {
      "appLogo": "assets/app-logo.png",
      "save": "assets/save.svg"
    },
    "fonts": { "Reading Sans": "assets/fonts/reading-sans.woff2" },
    "stylesheet": "runtime/workspace.css",
    "homeSlideshow": {
      "intervalMs": 5000,
      "slides": [
        { "image": "assets/home-slide-01.webp", "name": "角色名", "tip": "角色说明" }
      ]
    }
  }
}
```

## 打包、导入与移除

选中 `manifest.json` 和用到的 `assets/`、`runtime/` 目录创建 ZIP，再改名。

```text
example-red.zip → example-red.xiadev-theme
```

导入路径为“设置 → 外观 → 外挂主题”。导入后，配色和大部分槽位按现有主题切换流程应用；启动背景和 `appLogo` 会在下一次显示启动画面时使用。主题可以在同一设置区域移除。

导入器校验清单和引用资源。静态资源和场景文件安装在应用私有目录。选中对应主题且槽位可见时，应用会加载场景文件。

## 自定义场景

主题可用 `theme.stylesheet` 指定 `runtime/` 下的 CSS 文件，最大 128 KiB，例如 `"stylesheet": "runtime/workspace.css"`。它通过浏览器原生 CSS 解析，以 `@scope` 限定在当前选中主题的应用根节点内，可以修改面板、排版、边框和状态样式。切换主题后自动卸载，设置窗口独立应用。`:scope` 表示当前应用根节点。媒体仍通过背景、图标、首页媒体及场景资源声明加载，样式表不支持 CSS 转义、`@import`、`@font-face`、`url()` 或 `image-set()`。

请用 `data-xia-theme-surface` 选择上文列出的稳定区域。例如在 `runtime/workspace.css` 中写 `[data-xia-theme-surface="workspace"] { font-family: "Reading Sans", sans-serif; }`，即可把包内字体应用到工作区。应用内部类名可能随版本变化。

`scenes.startup` 可额外声明 `"interactive": true`。应用加载工作区时启动演出继续显示，并接收点击与键盘操作。演出完成后调用 `parent.postMessage({ type: "xia-theme:startup-complete" }, "*")`，宿主只接受当前启动沙箱发出的完成消息。宿主始终提供跳过按钮，120 秒后自动结束；隐藏窗口时释放演出，减少动态效果开启时跳过该演出。交互启动仅在本次应用启动期间播放。

在 `theme` 下添加可选的 `scenes`。文件随主题一起放进 ZIP，作者可独立发布整包。以下最小场景只需要一个 HTML 片段：

```json
"scenes": {
  "startup": { "html": "runtime/startup.html" }
}
```

- `html` 必填，内容放进沙箱文档的 body。可选 `css` 和 `script` 分别指向 `runtime/` 下的 `.css` 和 `.js`。请把 JavaScript 打包成单个普通脚本。
- `assets` 是可选路径数组，只引用包内 `assets/` 的 PNG、JPEG、WebP、GIF、MP4、WebM、MP3、WAV、OGG 或 FLAC。脚本可用 `xiaTheme.assets["assets/name.webm"]` 给媒体元素设置地址。具体编码的播放能力取决于当前 WebView。
- `xiaTheme` 还提供 `slot`、`locale`、`colorScheme` 和 `reducedMotion`。主题 CSS 作用域是场景本身，宿主控件沿用主题令牌。沙箱不开放宿主 DOM、项目访问、Tauri IPC 或网络请求接口。
- `home`、`projectSidebar`、`agentPanel` 和 `workspace` 在内容后绘制，输入交给宿主。`startup` 默认也用装饰模式，随启动页退出。显式设置 `interactive: true` 时采用上文的交互启动流程。开启减少动态效果后显示静态外观。
- 交互槽位为 `sidebarWidget`、`agentWidget`，适合自定义小组件或播放器。可选的 `height` 接受 72 到 240 的整数，单位为 CSS 像素，默认 112。请给控件添加键盘操作、可见焦点和无障碍名称，并由用户操作启动有声播放。窗口隐藏或主题切换时场景会销毁，再次显示时会重新加载。
- 场景包最大 64 MiB，最多 192 个 ZIP 条目。被安装的场景资源合计最大 64 MiB，单文件最大 32 MiB，单个 HTML、CSS、JS 最大 256 KiB。普通主题和静态图片仍使用下表限制。

可以从[最小模板](../../examples/xiadev-theme/minimal/)开始，或参考 [Xia Cyber Red](../../examples/xiadev-theme/cyber-red/) 的启动动画、动态壁纸和本地播放器。发布时使用自制或明确获授权的素材。

## 大小限制与常见错误

| 限制 | 当前值 |
| --- | --- |
| 普通主题压缩包 | 最大 8 MiB，每个声明的字体可再增加最多 2 MiB |
| ZIP 条目 | 最多 192 个 |
| `manifest.json` | 最大 64 KiB |
| 标题栏装饰 | 每张最大 512 KiB |
| 背景和轮播图 | 每张最大 1.5 MB |
| 图标 | 每张最大 128 KiB |
| 全部被引用图片合计 | 最大 3 MiB |
| 背景 | 最多 5 个 |
| 图标 | 最多 128 个 |
| 字体 | 最多 4 个，每个最大 2 MiB |
| 首页轮播 | 最多 8 张 |

图片槽位支持 PNG、JPEG 和 WebP。图标也支持上文所述的静态 SVG。导入器会校验引用文件的格式。

常见错误：

- ZIP 外面多套了一层目录，导致根目录找不到 `manifest.json`；
- `schema` 不是 `xia-agent.theme-pack.v1`；
- 缺少有效版本号、作者信息无效，或宿主范围未覆盖当前应用版本；
- `id` 使用大写、下划线或空格；
- 缺少五个必需颜色令牌；
- 图片不在 `assets/` 下，路径使用反斜线或包含 `../`；
- 把渐变写进不支持渐变的令牌；
- 图片扩展名是 `.webp`，实际内容却不是 WebP；
- 背景过亮且 `overlay` 太低，导致文字难以阅读。

建议先用最小主题完成一次导入，再逐组加入背景、装饰和图标。这样出现错误时，可以很快定位到具体配置。
