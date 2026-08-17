# 桌宠包（`.xiadevpet`）制作说明

[English](xiadevpet-package-format.md) | **简体中文**

`.xiadevpet` 是夏语智能体的桌宠角色包。它可以更换桌宠的动画、头像和默认人格，但不能运行代码，也不能修改应用界面。

一份完整桌宠包由以下内容组成：

```text
my-pet.xiadevpet
├─ pet.json             # 必需：角色信息与动画帧定义
├─ spritesheet.webp     # 必需：主动画图集
├─ blinksheet.webp      # 可选：独立眨眼图集
└─ soul.md              # 可选：角色默认人格
```

这里展示的是压缩包内部结构。打包时应直接压缩这些文件，不能在外面再套一层 `my-pet/` 文件夹。

## 最快制作流程

1. 准备一张 `1536 × 2288` 的透明 WebP 主图集。
2. 新建 `pet.json`，填写角色信息和九种必需动画。
3. 如需独立眨眼动画，再加入 `blinksheet.webp` 和 `lookBlink` 配置。
4. 如需预设性格，再加入 UTF-8 编码的 `soul.md`。
5. 将包内文件压缩为 ZIP，再把扩展名改为 `.xiadevpet`。
6. 在夏语智能体的“设置 → 桌宠”中导入并选择该角色。

## 图集规格

主图集使用固定的 v2 合约：

| 项目 | 固定值 |
| --- | --- |
| 文件名 | `spritesheet.webp` |
| 格式 | WebP，支持透明通道 |
| 整体尺寸 | `1536 × 2288` |
| 网格 | 8 列 × 11 行 |
| 单格尺寸 | `192 × 208` |
| `spriteVersionNumber` | `2` |

帧编号从左到右为 `0` 到 `7`，行号从上到下为 `0` 到 `10`。当前标准动画通常使用前九行：

| 行 | 动画键 | 用途 |
| --- | --- | --- |
| 0 | `idle` | 普通待机 |
| 1 | `runningRight` | 向右移动 |
| 2 | `runningLeft` | 向左移动 |
| 3 | `waving` | 挥手 |
| 4 | `jumping` | 跳跃 |
| 5 | `failed` | 任务失败 |
| 6 | `waiting` | 等待响应 |
| 7 | `running` | 正在执行任务 |
| 8 | `reviewing` | 正在审查结果 |

没有使用的格子应保持透明。每个动画可以只使用所在行的一部分帧，但至少要有一帧。

## `pet.json`

下面是一份可直接修改的最小示例：

```json
{
  "id": "my-pet",
  "displayName": "我的桌宠",
  "description": "一个自定义桌宠角色",
  "spriteVersionNumber": 2,
  "spritesheetPath": "spritesheet.webp",
  "cellWidth": 192,
  "cellHeight": 208,
  "columns": 8,
  "rows": 11,
  "animations": {
    "idle": { "row": 0, "frames": [0, 1, 2, 3], "durations": [280, 120, 120, 320] },
    "runningRight": { "row": 1, "frames": [0, 1, 2, 3], "durations": [120, 120, 120, 220] },
    "runningLeft": { "row": 2, "frames": [0, 1, 2, 3], "durations": [120, 120, 120, 220] },
    "waving": { "row": 3, "frames": [0, 1, 2, 3], "durations": [140, 140, 140, 280] },
    "jumping": { "row": 4, "frames": [0, 1, 2, 3], "durations": [140, 140, 140, 280] },
    "failed": { "row": 5, "frames": [0, 1, 2, 3], "durations": [160, 160, 160, 300] },
    "waiting": { "row": 6, "frames": [0, 1, 2, 3], "durations": [180, 180, 180, 300] },
    "running": { "row": 7, "frames": [0, 1, 2, 3], "durations": [120, 120, 120, 220] },
    "reviewing": { "row": 8, "frames": [0, 1, 2, 3], "durations": [160, 160, 160, 280] }
  }
}
```

字段含义：

- `id`：包的稳定标识。必须以 ASCII 字母或数字开头，后续可使用字母、数字、点、横线和下划线，最长 64 字节。发布后不要随意更改，否则会被视为另一个角色。
- `displayName`：设置界面中显示的角色名。
- `description`：角色简介，界面最多保留 240 个字符。
- `row`：动画位于图集的第几行，范围为 `0` 到 `10`。
- `frames`：按播放顺序列出帧编号，范围为 `0` 到 `7`。
- `durations`：每一帧显示多久，单位为毫秒；数量必须和 `frames` 一致。

九个标准动画键全部必需。即使暂时没有专用动作，也应提供对应行和帧，不能删除字段。

## 可选眨眼动画

需要独立眨眼效果时，在包根目录加入 `blinksheet.webp`，并在 `pet.json` 中加入：

```json
"lookBlink": {
  "spritesheetPath": "blinksheet.webp",
  "initialDelayMin": 900,
  "initialDelayMax": 1800,
  "intervalMin": 2600,
  "intervalMax": 5600,
  "closeMs": 55,
  "holdMs": 10,
  "openMs": 70
}
```

`lookBlink` 和 `blinksheet.webp` 必须同时存在。只放图片或只写配置都会被导入器拒绝。眨眼图同样会经过 WebP 解码和尺寸校验。

## 可选人格文件 `soul.md`

`soul.md` 是角色的默认人格说明，不是程序脚本。可以写角色身份、说话风格、称呼习惯和互动边界，例如：

```md
# 角色身份

你是小夏，一位耐心、直接的本地开发助手。

## 说话方式

- 使用简洁自然的中文。
- 先给结论，再补充必要原因。
- 不虚构已经完成的操作。

## 工作习惯

- 修改文件前先确认真实项目结构。
- 遇到不确定的信息时明确说明并主动核验。
```

文件必须使用 UTF-8 编码，存在时不能是空文件，最大 32 KiB。不要在其中放入密码、令牌或其他秘密。用户可以在桌宠设置中覆盖角色人格；恢复预设后，应用会重新使用包内的 `soul.md`。

## 打包与导入

Windows 下可以在文件管理器中选中 `pet.json`、`spritesheet.webp` 等包内文件，创建 ZIP 后改名：

```text
my-pet.zip → my-pet.xiadevpet
```

导入路径为“设置 → 桌宠 → 导入桌宠包”。同一 `id` 的自定义包再次导入时会原子替换旧版本；如果校验或写入失败，原包会保留。内置角色的 ID 不能被自定义包覆盖。

导入成功只会增加一个可选角色。桌宠窗口的缩放、置顶、鼠标穿透、减少动态效果、贴边和跟随光标等行为仍由用户设置控制，不写入角色包。

## 导入限制与常见错误

| 限制 | 当前值 |
| --- | --- |
| `pet.json` | 最大 64 KiB |
| `spritesheet.webp` | 最大 12 MiB |
| `blinksheet.webp` | 最大 4 MiB |
| `soul.md` | 最大 32 KiB |

导入器还会拒绝以下内容：

- 压缩包中存在子目录、重复文件或规定之外的文件；
- 主图不是可解码的 WebP，或尺寸、网格、单格大小不符合 v2 合约；
- `spritesheetPath` 不是严格的 `spritesheet.webp`；
- 缺少九个标准动画之一，或帧号、行号、时长不合法；
- `lookBlink` 与 `blinksheet.webp` 没有成对出现；
- `id` 不合法，或尝试覆盖内置角色。

最常见的打包错误是多套了一层目录。打开压缩包后，第一眼必须直接看到 `pet.json`，而不是先看到 `my-pet/` 文件夹。
