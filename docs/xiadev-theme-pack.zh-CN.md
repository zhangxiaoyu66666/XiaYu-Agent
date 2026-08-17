# 主题包（`.xiadev-theme`）制作说明

[English](xiadev-theme-pack.md) | **简体中文**

`.xiadev-theme` 用于更换夏语智能体的配色、背景、标题栏装饰和部分 Fluent 图标。它是一个受控的视觉资源包：不能执行 JavaScript，也不能注入任意 CSS。

这意味着主题作者可以改变外观，但不能读取项目文件、调用 Agent 工具或在界面上增加功能。需要功能扩展时，应使用 [XIAPACK](XIAPACK_PLUGIN_SYSTEM.zh-CN.md)。

## 最快制作流程

1. 新建一个文件夹，在根目录创建 `manifest.json`。
2. 先只填写五个必需颜色令牌，确认主题可以导入。
3. 将可选图片放进 `assets/`，再逐项配置背景、装饰或图标。
4. 直接压缩 `manifest.json` 和 `assets/`，不要多套一层目录。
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

## 完整目录示例

```text
example.xiadev-theme
├─ manifest.json
└─ assets/
   ├─ titlebar-center.png
   ├─ startup-background.webp
   ├─ home-background.webp
   ├─ project-sidebar.webp
   ├─ agent-panel.webp
   ├─ workspace.webp
   ├─ app-logo.png
   ├─ save.png
   └─ home-slide-01.webp
```

所有被引用的图片都必须位于 `assets/` 下。路径使用正斜线，例如 `assets/save.png`；不能使用反斜线、绝对路径或 `../`。

## 颜色令牌

令牌只控制应用已经开放的视觉变量，未知名称会被忽略。

<!-- theme-vocabulary:start -->
全部令牌：`appBg`、`titlebarBg`、`shellBg`、`panel`、`panelStrong`、`controlBg`、`controlBgSoft`、`text`、`muted`、`line`、`lineStrong`、`accent`、`accentSoft`、`shadow`、`danger`、`success`、`warning`。

装饰槽位：`titlebarLeft`、`titlebarCenter`、`titlebarRight`。

背景槽位：`startup`、`home`、`projectSidebar`、`agentPanel`、`workspace`，分别对应启动画面、首页、IDE 左侧项目区、中间 AI 区和右侧工作区。背景值既可直接写资源路径，也可写对象：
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
  "save": "assets/save.png",
  "folderOpen": "assets/folder-open.png"
}
```

常用键包括 `appLogo`、`save`、`folderOpen`、`settings`、`bot`、`send`、`add`、`dismiss` 和 `arrowUndo`。未提供的图标继续使用应用内置图标。图标键必须以小写字母开头，后续可使用英文字母或数字，最长 48 个字符。

建议使用透明 PNG 或 WebP，并保留足够留白。`appLogo` 会替换启动画面图标，在应用下一次显示启动画面时生效。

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

## 完整 `manifest.json` 示例

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "example-red",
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
      "save": "assets/save.png"
    },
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

选中 `manifest.json` 和 `assets/` 创建 ZIP，再改名：

```text
example-red.zip → example-red.xiadev-theme
```

导入路径为“设置 → 外观 → 外挂主题”。导入后，配色和大部分槽位按现有主题切换流程应用；启动背景和 `appLogo` 会在下一次显示启动画面时使用。主题可以在同一设置区域移除。

主题包不会作为代码执行。导入器读取并校验清单和被引用图片，应用将规范化后的主题数据保存到本地 UI 设置中。

## 大小限制与常见错误

| 限制 | 当前值 |
| --- | --- |
| 整个主题包 | 最大 8 MiB |
| ZIP 条目 | 最多 96 个 |
| `manifest.json` | 最大 64 KiB |
| 标题栏装饰 | 每张最大 512 KiB |
| 背景和轮播图 | 每张最大 1.5 MB |
| 图标 | 每张最大 128 KiB |
| 全部被引用图片合计 | 最大 3 MiB |
| 背景 | 最多 5 个 |
| 图标 | 最多 64 个 |
| 首页轮播 | 最多 8 张 |

图片只支持 PNG、JPEG 和 WebP，不支持 SVG。导入器会检查文件扩展名和真实文件签名是否一致。

常见错误：

- ZIP 外面多套了一层目录，导致根目录找不到 `manifest.json`；
- `schema` 不是 `xia-agent.theme-pack.v1`；
- `id` 使用大写、下划线或空格；
- 缺少五个必需颜色令牌；
- 图片不在 `assets/` 下，路径使用反斜线或包含 `../`；
- 把渐变写进不支持渐变的令牌；
- 图片扩展名是 `.webp`，实际内容却不是 WebP；
- 背景过亮且 `overlay` 太低，导致文字难以阅读。

建议先用最小主题完成一次导入，再逐组加入背景、装饰和图标。这样出现错误时，可以很快定位到具体配置。
