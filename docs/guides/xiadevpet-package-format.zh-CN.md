# 桌宠包（`.xiadevpet`）制作说明

## 图集占用

不同图集文件合计最多 67,108,864 像素，同一路径必须声明相同尺寸。在设置的扩展性能页选择资源档位。低、中、高档的常驻、播放和解码预留分别共用 24、40、64 × 1024² 像素。大包按行读取。专用 Worker 按图集实际尺寸暂存解码后的像素，最多 256 MiB，同时保留浏览器配额和磁盘余量。临时存储不可用时保留当前图集的解码结果，切换行时复用，切换图集时释放。缺失的资源地址直接报错。

[English](xiadevpet-package-format.md) | **简体中文**

制作前可用 [v3 清单 Schema](../../apps/xia-agent-ui/src/pet/pet-behavior.schema.json) 检查 `pet.json` 的字段、必填项和数值范围。导入时宿主还会核验资源引用、文件格式、实际图集尺寸及版本兼容性。各类组件的打包与安装见[自定义组件与 SDK 总说明](CUSTOMIZATION_SDK.zh-CN.md)。

`.xiadevpet` 为夏语智能体添加一个有独立动画、头像、交互、音效和默认人格的桌面角色。宿主负责解释包里的声明式规则。角色包不能执行脚本、运行系统命令或修改应用界面。

v3 根目录的 `pet.json` 必填 `schema`、`id`、`version`、`author`、`host`、`displayName`、`description`、`renderer`、`atlases` 和 `animations`，其中须有 `animations.idle`。在仓库根目录运行 `powershell -NoProfile -File ./scripts/build/pack-component.ps1 -Source ./my-pet -Output ./my-pet.xiadevpet`，再从设置的桌宠页面导入。

## 制作一个 64 × 64 像素桌宠

1. 绘制一张带透明通道的 **128 × 64 PNG**，保存为 `atlases/body.png`。左侧 64 × 64 格画待机姿势，右侧格画挥手。
2. 将下面的清单保存为 UTF-8 编码的 `pet.json`。发布前填写作者、确定稳定的包 ID，并按实测通过的夏语智能体版本填写兼容区间。
3. 将 `pet.json` 和 `atlases` 目录直接压缩为 ZIP，再改名为 `my-pet.xiadevpet`。打开压缩包时，应在根目录直接看到 `pet.json`。
4. 在夏语智能体中打开 **设置 → 桌宠 → 导入桌宠包**，导入后选中该角色。

```text
my-pet.xiadevpet
├─ pet.json
└─ atlases/
   └─ body.png
```

```json
{
  "schema": "xia-agent.pet-pack.v3",
  "id": "my-pixel-pet",
  "version": "1.0.0",
  "author": "你的名字",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "0.3.0" },
  "displayName": "我的像素桌宠",
  "description": "一位小巧的像素风桌面伙伴",
  "renderer": "spritesheet",
  "atlases": {
    "body": { "path": "atlases/body.png", "cellWidth": 64, "cellHeight": 64, "columns": 2, "rows": 1 }
  },
  "animations": {
    "idle": { "atlas": "body", "row": 0, "frames": [0] },
    "waving": { "atlas": "body", "row": 0, "frames": [1], "durations": [450], "loop": false }
  }
}
```

## 加入音效、热区和状态

下面是一份完整的替代 `pet.json`，待机仍使用 64 × 64 格，挥手改用单独的宽体图集。将待机画面保存为 `atlases/body.png`，尺寸为 **64 × 64**。将两个 256 × 160 挥手帧横排，保存为 **512 × 160 WebP** `atlases/wave.webp`。另导出三个短 WAV，存为 `audio/hello.wav`、`audio/bye-a.wav` 和 `audio/bye-b.wav`。如果想沿用单图集，保留第一个示例的 `atlases` 和 `animations`，配合下方的交互字段即可。

```json
{
  "schema": "xia-agent.pet-pack.v3",
  "id": "my-talkative-pet",
  "version": "1.0.0",
  "author": "你的名字",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "0.3.0" },
  "displayName": "爱打招呼的桌宠",
  "description": "一位记得刚刚有没有打过招呼的桌面伙伴",
  "renderer": "spritesheet",
  "atlases": {
    "body": { "path": "atlases/body.png", "cellWidth": 64, "cellHeight": 64, "columns": 1, "rows": 1 },
    "wave": { "path": "atlases/wave.webp", "cellWidth": 256, "cellHeight": 160, "columns": 2, "rows": 1 }
  },
  "animations": {
    "idle": { "atlas": "body", "row": 0, "frames": [0] },
    "waving": { "atlas": "wave", "row": 0, "frames": [0, 1], "durations": [180, 320], "loop": false }
  },
  "audio": {
    "hello": "audio/hello.wav",
    "byeA": "audio/bye-a.wav",
    "byeB": "audio/bye-b.wav"
  },
  "soundPools": { "goodbyes": ["byeA", "byeB"] },
  "hitboxes": { "head": { "x": 0.2, "y": 0.1, "width": 0.6, "height": 0.35 } },
  "stateVars": { "greeted": false, "taps": 0 },
  "triggers": [
    {
      "id": "say-hello",
      "on": "pointer.click",
      "when": { "all": [
        { "field": "hitbox", "op": "eq", "value": "head" },
        { "stateVar": "greeted", "op": "eq", "value": false }
      ] },
      "animation": "waving",
      "sound": "hello",
      "setState": { "greeted": true, "taps": { "delta": 1 } },
      "consume": true
    },
    {
      "id": "say-goodbye",
      "on": "pointer.click",
      "when": { "all": [
        { "field": "hitbox", "op": "eq", "value": "head" },
        { "stateVar": "greeted", "op": "eq", "value": true }
      ] },
      "soundPool": "goodbyes",
      "volume": 0.6,
      "setState": { "greeted": false, "taps": { "delta": 1 } },
      "consume": true
    }
  ]
}
```

打包时同时选中 `pet.json`、`atlases` 和 `audio`。在**设置 → 桌宠**中开启**角色音效**，再点击角色上方居中的位置，桌宠会挥手并播放问候音效。等音效播完后点同一个位置，会随机播放一条道别音效。点击其他位置仍会按原方式打开主窗口。音效开关和免打扰只控制此处的声音，命中的规则照常执行动画和状态更新。

## 清单与图集

- 包的 `id` 以 ASCII 字母或数字开头。图集、动作、热区、状态变量、池、音效和规则的 ID 以 ASCII 字母开头。后面都可使用 ASCII 字母、数字、点、横线和下划线，最长 64 个字符。包内的其他 ID 禁用 `constructor` 和 `prototype`。发布后保留原包 ID。
- `version` 是包的语义化版本号。`host.minVersion` 是包含的最低宿主版本，`host.maxVersionExclusive` 是不包含的上界。宿主版本不在区间内时会拒绝导入。`author` 与 `displayName` 必须填写，界面最多显示 240 个字符的 `description`。
- `atlases` 最多 128 项。图集须为 `atlases/<文件名>.png` 或 `atlases/<文件名>.webp`。`cellWidth` 和 `cellHeight` 为 32–512 像素，`columns` 为 1–32，`rows` 为 1–64。图像实际宽高必须分别等于 `cellWidth × columns` 和 `cellHeight × rows`，每个轴最多 4096 像素，未用格可保持透明。
- 每个动作的 `atlas` 字段指向图集 ID。`row` 和 `frames` 是从 0 起算的行号和列号。每个动作可包含 1–256 帧。`frameRows` 可为每帧指定行，`durations` 可设置 40–60000 毫秒的帧时长，未填时每帧为 140 毫秒。这两个数组如果填写，长度都必须和 `frames` 一致。`loop: false` 会让动作停在最后一帧，`mirrorX: true` 水平翻转画面。
- `idle` 是唯一必填动作。可选标准动作为移动用的 `runningRight`、`runningLeft`，互动与成功用的 `waving`，运动用的 `jumping`，以及任务反馈用的 `failed`、`waiting`、`running`、`reviewing`。缺少 `runningLeft` 时优先镜像已有的 `runningRight`，其他缺少的标准动作回退到 `idle`。规则引用的自定义动作必须声明。任何动作都没有固定的图集行。
- 待机格决定角色画布比例。比例不同的动作格会缩放至画布内，水平居中并沿底边对齐。
- 要单独指定头像，可令 `previewPath` 为 `preview.png` 或 `preview.webp`，并把对应文件放在包根目录。省略时使用 `idle` 的第一帧。

### 可选视线和眨眼图集

需要跟随指针视线时，填写 `lookDirections`，例如 `{ "atlas": "body", "startRow": 9 }`。引用的图集须与待机格等大，至少有八列，从 `startRow` 起留出两行。第一行放方向 0–7，第二行放 8–15，从向上（0）顺时针排列，4 向右，8 向下，12 向左。未配置视线图时，宿主继续显示待机姿态。

需要闭眼帧时，声明一张独立的 **8 列 × 2 行**图集，格子大小与待机格相同，再让 `lookBlink.atlas` 引用该图集。闭眼帧按同样的方向顺序排列，在视线跟随时与睁眼帧对齐，使用单独的图集图片。可选时间字段均以毫秒为单位，默认值为 `initialDelayMin`/`initialDelayMax` 900/1800，`intervalMin`/`intervalMax` 2600/5600，`closeMs`/`holdMs`/`openMs` 70/55/90。有效时间为 1–60000 毫秒，最小值不能大于对应最大值。

## 触发规则

每条规则需要唯一的 `id`、触发事件 `on` 和至少一个动作字段，支持 `animation`、`sound`、`soundPool`、`setState` 和 `speechPool`。仅播放声音、修改状态或显示气泡的规则可以独立执行。新增舞蹈等自定义动作时，在 `animations.dance` 声明图集 ID 和帧坐标，再在规则中用 `"animation": "dance"` 引用。清单引用作者准备好的图像和音频。

| `on` | 触发时机 |
| --- | --- |
| `startup` | 角色运行时启动，包括重新导入当前角色 |
| `session.greeting` | 在新的本地时段打开桌宠 |
| `pointer.click` / `pointer.doubleClick` | 指针主键单击或双击 |
| `pointer.down` / `pointer.up` | 指针主键按下或正常松开 |
| `pointer.enter` / `pointer.leave` | 指针进入或离开桌宠 |
| `pointer.headpat` | 指针在热区内来回轻抚，省略热区时使用默认头部范围 |
| `drag.start` / `drag.end` | 确认开始拖拽或拖拽结束 |
| `activity.changed` | 任务状态变化 |
| `movement.changed` | 窗口移动方向变化 |
| `gaze.changed` | 视线方向变化 |
| `edge.changed` | 贴边方向变化 |
| `exercise.changed` | 运动动作变化 |
| `context.greet` | 用户在桌宠菜单中选择打招呼 |
| `work.saved` | Mod 工作区保存成功 |
| `work.breakthrough` | 连续失败后的首次成功 |
| `window.returned` | 离开主窗口较长时间后回到工作区 |
| `idle` | 连续无交互达到必填的 `afterMs`，每段空闲触发一次 |
| `timer` | 达到必填的 `intervalMs`，跳过错过的周期 |

`when` 支持用 `all`、`any` 和 `not` 组合条件。根条件从深度 0 起算，最大深度 8，每条条件树最多 64 个节点。叶子条件选择 `field` 或 `stateVar` 之一，再加上 `op` 和 `value`。比较支持 `eq`、`ne`、数值比较 `lt`/`lte`/`gt`/`gte`，以及数组包含判断 `in`/`notIn`，每个数组最多 32 项。

| `field` | 值 |
| --- | --- |
| `activity` | `idle`、`active`、`reviewing`、`waiting_input`、`waiting_permission`、`success`、`failed`、`break_reminder` |
| `movement` | `idle`、`left`、`right`、`moving` |
| `hovered` / `dragging` / `reduceMotion` | 布尔值 |
| `edgeDock` | `null`、`left`、`right` |
| `exercise` | `idle`、`jumping` |
| `gazeDirection` | `null` 或 0–15 |
| `headpatStreak` | 近期连续摸头次数 |
| `consecutiveFailed` | 连续失败的任务次数 |
| `idleMs` | 距上次桌宠交互或任务、移动、贴边、运动状态变化的毫秒数。视线更新不重置。 |
| `hour` / `weekday` | 本地小时 0–23，星期日 0 至星期六 6 |
| `timePeriod` | `morning`、`afternoon`、`evening`、`lateNight` |
| `soulPresetId` | 当前内置人格预设 ID，未选时为空字符串 |
| `hitbox` | 本次事件命中的热区名，无命中时为 `null` |

`hitboxes` 最多 16 个，`x`、`y`、`width` 和 `height` 按画布显示区域归一化。左上角为原点，宽和高必须大于 0，矩形不得超出横纵轴的 0–1 范围。热区重叠时按 ID 排序取第一个命中项。配置热区后，若希望保留可摸头的部位，请在对应位置放置一个热区。

`stateVars` 最多 16 个，初值为数字、字符串或布尔值。条件比较值及数组内的每一项都须与声明的类型一致。`setState` 可以赋同类型的新值，数值变量还支持 `{ "delta": 1 }` 这样的增量。触发后更新的值供后续事件判断，状态只保存在本次角色运行时的内存中。

### 播放控制

- `priority` 的整数范围为 -1000 至 1000，默认 0。优先执行最高优先级的匹配规则。同级按声明顺序选择，有同级规则设置 `weight` 时采用加权随机，存在其他合格候选时避开上一次选择。`weight` 的整数范围为 1–100。
- `cooldownMs` 范围为 0–86400000，默认 1000。`durationMs` 可设置 40–60000 毫秒的动作时长，默认播放一轮，最多 60 秒。`interruptible` 默认为 `true`，相同或更高优先级的动作可打断当前允许中断的动画，受阻事件不排队。
- `consume` 适用于单击和双击，命中的规则设置为 `true` 时，本次点击只交给该规则处理。存在双击规则时，单击会等 350 毫秒判断有无同一区域的第二次点击。拖拽和取消不算点击。
- `intervalMs` 与 `afterMs` 范围为 250–86400000，每隔 250 毫秒检查时间规则。角色隐藏时结束当前播放，重新显示后重计时。切换角色会启动新的运行时。
- `sound` 引用 `audio` 中的音效 ID，`soundPool` 从指定音效池选择一条。每条规则只能用其中一个字段。`volume` 为 0–1，默认 1。宿主同一时刻只播放一个音效，并在逐条冷却之外限制音效频率。
- `speechPool` 引用 `speechPools`，`speechChance` 范围为 0–1，`speechDurationMs` 为 1200–12000，`speechBypassQuiet` 只影响语音气泡。每组最多 24 条、每条 1–120 个字符，可写为数组或最多八种语言的分组，如 `zh-CN`、`en-US`。`{user}` 插入用户昵称，`restReminder` 可替换离线休息提醒文案。
- `exerciseProfile` 可设置 `speedMultiplier`、`jumpWeight`、`strollWeight`、`roundTripWeight`、`sideStandWeight`、`pauseMsMin` 和 `pauseMsMax`。

规则动画会临时覆盖任务、移动、视线或贴边姿势。若只希望空闲时播放，在 `when` 中检查 `activity` 为 `idle`。

## 可选人格文件

在包根目录保存非空的 UTF-8 `soul.md`，可描述身份、说话方式、称呼、工作习惯和互动边界。用户可在桌宠设置中覆盖角色人格，也可恢复包内默认值。请勿在文件中放置密码、访问令牌或其他秘密。

```markdown
# 角色身份

你是小夏，一位耐心、直接的本地开发助手。

## 说话方式

- 使用简洁自然的中文。
- 先给结论，再补充必要原因。
- 不虚构已经完成的操作。

## 工作习惯

- 修改文件前确认项目的真实结构。
- 主动核验不确定的信息，并说明哪些情况仍待确认。
```

## 打包限制与常见错误

| 项目 | 上限或要求 |
| --- | --- |
| ZIP 文件及解压后的内容总量 | 各 32 MiB，最多 128 个 ZIP 条目 |
| `pet.json` / `soul.md` | 64 KiB / 32 KiB |
| 图集与预览图 | PNG 或 WebP，宽高各不超过 4096 像素 |
| 音效 | Ogg、MP3 或 WAV，单文件 2 MiB，合计 16 MiB |
| 清单项目数 | 128 张图集、128 个音效 ID、256 个动作、128 条规则，各 64 个音效池及气泡词池 |
| 每个音效池 | 1–32 个已声明的音效 ID |

除 `pet.json` 和可选的 `soul.md` 外，压缩包只允许清单声明的预览图、图集和音效。图集与音效文件分别直接放在 `atlases/` 或 `audio/` 下，扩展名小写。文件主名为 1–96 个 ASCII 字符，首字符可用字母、数字、下划线或横线，后续也可用点。文件名必须和清单一致。导入器拒绝额外的外层目录、未声明的文件、重复文件名（含仅大小写有别）、Windows 保留设备名、链接、绝对路径和路径穿越。

导入失败时，先看 `pet.json` 是否在 ZIP 根目录，再检查 `host` 区间、资源路径、实际图像尺寸和文件格式、规则引用及帧和热区的边界。如果只改扩展名，没有导出为对应格式，媒体校验会报错。

导入后的资源保存在应用管理的私有目录。桌宠窗口通过本地资源引用加载已声明的图集，音效在触发时读取。角色包无法任意读文件或发起网络请求。同 ID 的自定义包在验证和安装均成功后原子替换，内置角色 ID 保留。桌宠缩放、置顶、鼠标穿透、减少动态效果、贴边、跟随指针和音效仍由用户设置控制。
