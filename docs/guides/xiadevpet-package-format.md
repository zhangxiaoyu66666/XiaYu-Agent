# Desktop Pet Package (`.xiadevpet`) Guide

## Atlas residency

Distinct atlases may total 67,108,864 pixels. Aliases must agree on dimensions. Select a resource level under Settings → Extensions → Performance. Low, Medium and High share 24, 40 and 64 Mi pixels respectively across resident rows, playback and decode reservations. A dedicated worker streams large sheets. One writer can stage up to 256 MiB of decoded rows, limited by the actual atlas dimensions, browser quota and free disk space. If storage is unavailable, the worker keeps one decoded sheet and reuses it until the source changes. Missing asset URLs fail before fetch.

**English** | [简体中文](xiadevpet-package-format.zh-CN.md)

Use the [v3 manifest schema](../../apps/xia-agent-ui/src/pet/pet-behavior.schema.json) to check `pet.json` fields, required values, and numeric limits. Import also checks referenced files, media formats, actual atlas dimensions, and host compatibility. For packaging and installation, see the [custom components and SDK guide](CUSTOMIZATION_SDK.md).

A `.xiadevpet` package adds a desktop character with its own animations, avatar, interactions, sounds, and default persona. The host runs the package's declarative rules. Packages cannot execute scripts, run system commands, or modify the application interface.

The v3 root `pet.json` requires `schema`, `id`, `version`, `author`, `host`, `displayName`, `description`, `renderer`, `atlases`, and `animations`, including `animations.idle`. From the repository run `powershell -NoProfile -File ./scripts/build/pack-component.ps1 -Source ./my-pet -Output ./my-pet.xiadevpet`, then use Settings → Desktop Pet → Import Package.

## Make a 64 × 64 pixel pet

1. Create a transparent **128 × 64 PNG** at `atlases/body.png`. Draw the idle pose in the left 64 × 64 cell and the wave pose in the right cell.
2. Save the manifest below as UTF-8 `pet.json`. Set the author and choose a stable package ID before publishing. Set the host version range to the XiaYu Agent versions you tested.
3. Compress `pet.json` and the `atlases` directory into a ZIP and rename it to `my-pet.xiadevpet`. Open the archive and check that `pet.json` is at its root.
4. In XiaYu Agent, open **Settings → Desktop Pet → Import Package** and select your character.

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
  "author": "Your Name",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "0.3.0" },
  "displayName": "My Pixel Pet",
  "description": "A small pixel-art desktop companion",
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

## Add a sound, a hitbox, and state

This complete alternative `pet.json` keeps a 64 × 64 idle pose and uses a separate wide atlas for the wave. Save a **64 × 64 PNG** with the idle pose at `atlases/body.png` and a **512 × 160 WebP** with two 256 × 160 wave frames at `atlases/wave.webp`. Export three short WAV clips to `audio/hello.wav`, `audio/bye-a.wav`, and `audio/bye-b.wav`. To use a single atlas, use the first example's `atlases` and `animations` and keep the interaction fields below.

```json
{
  "schema": "xia-agent.pet-pack.v3",
  "id": "my-talkative-pet",
  "version": "1.0.0",
  "author": "Your Name",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "0.3.0" },
  "displayName": "My Talkative Pet",
  "description": "A desktop companion that remembers the last greeting",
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

Include `audio` along with `pet.json` and `atlases` when packaging. Turn on **Settings → Desktop Pet → Character sounds** and click the upper middle of the pet to see it wave and hear the greeting. Wait for the clip to finish, then click the same spot for a random goodbye. Click elsewhere to open the main window as usual. The sound setting and Quiet Mode affect audio playback, while the matching rule still handles its animation and state updates.

## Manifest and atlas reference

- `id` starts with an ASCII letter or digit. `atlases`, `animations`, `hitboxes`, `stateVars`, pool names, sound IDs, and trigger IDs start with an ASCII letter. Both allow subsequent ASCII letters, digits, dots, hyphens, and underscores, up to 64 characters total. Names besides the package ID cannot be `constructor` or `prototype`. Keep your package ID stable across releases.
- `version` is the package's Semantic Version. `host.minVersion` is inclusive and `host.maxVersionExclusive` is exclusive. Import rejects an incompatible host range. `author` and `displayName` are required and must contain text. The interface shows up to 240 characters of `description`.
- `atlases` allows up to 128 entries. Each image must be a PNG or WebP at `atlases/<filename>.png` or `atlases/<filename>.webp`. Set `cellWidth` and `cellHeight` to 32–512 pixels, `columns` to 1–32, and `rows` to 1–64. The image must be exactly `cellWidth × columns` wide and `cellHeight × rows` high, with each axis at most 4096 pixels. Leave unused cells transparent.
- Every animation selects an `atlas` ID. `row` and `frames` are zero-based row and column indexes in that atlas. Each animation may have 1–256 frames. Optional `frameRows` selects a row for every frame. Optional `durations` sets each frame's time to 40–60000 milliseconds and defaults to 140 milliseconds per frame. Both arrays must match the length of `frames`. `loop: false` holds at the last frame, and `mirrorX: true` flips the drawn frames horizontally.
- `idle` is the only required animation. The optional standard actions are `runningRight` and `runningLeft` for movement, `waving` for greetings and success, `jumping` for exercise, and `failed`, `waiting`, `running`, and `reviewing` for task feedback. An omitted `runningLeft` mirrors `runningRight` if it exists. Other omitted standard actions use `idle`. Custom action names must be declared if a trigger references them. Animation keys have no fixed atlas rows.
- The idle cell sets the pet's proportions. Other animation cells fit into that viewport, centered horizontally and aligned to the bottom.
- For a custom avatar, set `previewPath` to `preview.png` or `preview.webp` and include that image at the archive root. Without it, the avatar uses the first frame of `idle`.

### Optional look and blink sheets

For gaze tracking, set `lookDirections` to an object such as `{ "atlas": "body", "startRow": 9 }`. The atlas must have the same cell size as `idle`, at least eight columns, and two rows starting at `startRow`. Put directions 0–7 in the first row and 8–15 in the second, running clockwise from up (0), with right at 4, down at 8, and left at 12. Without a gaze sheet, the host uses the idle pose.

For closed-eye frames, add an independent atlas with 8 columns, 2 rows, and the same cell size as `idle`. Point `lookBlink.atlas` at its ID. Lay out the blink frames in the same direction order so they align with the open-eye pose during gaze tracking. Use a dedicated image file. Optional timing keys in milliseconds are `initialDelayMin`/`initialDelayMax` (900/1800), `intervalMin`/`intervalMax` (2600/5600), and `closeMs`/`holdMs`/`openMs` (70/55/90). Valid timings are 1–60000 ms and each minimum must be no greater than its maximum.

## Trigger reference

Each rule needs a unique `id`, an `on` event, and at least one action from `animation`, `sound`, `soundPool`, `setState`, and `speechPool`. A rule with only sound, state, or speech can run without changing the current animation. To add a custom move, declare an entry such as `animations.dance` with the atlas ID and frame coordinates, then reference `"animation": "dance"` in a rule. Author the source artwork and audio before referencing them.

| `on` | Event |
| --- | --- |
| `startup` | Character runtime starts, including reimport of the selected package |
| `session.greeting` | The pet opens in a new local time period |
| `pointer.click` / `pointer.doubleClick` | Single or double primary-button click |
| `pointer.down` / `pointer.up` | Primary button down or normal release |
| `pointer.enter` / `pointer.leave` | Pointer enters or leaves the pet |
| `pointer.headpat` | Hovering back and forth inside a hitbox, or the default head area when no hitboxes are declared |
| `drag.start` / `drag.end` | Drag begins or ends |
| `activity.changed` | Task activity changes |
| `movement.changed` | Window movement direction changes |
| `gaze.changed` | Gaze direction changes |
| `edge.changed` | Docked edge changes |
| `exercise.changed` | Exercise action changes |
| `context.greet` | The user selects Say hi in the pet menu |
| `work.saved` | The Mod workspace is saved |
| `work.breakthrough` | First success after repeated task failures |
| `window.returned` | The main window regains focus after an extended break |
| `idle` | No pet interaction for the required `afterMs`, once per idle period |
| `timer` | The required `intervalMs` has elapsed. Missed periods are skipped. |

Use `when` to combine tests with `all`, `any`, and `not`. Nesting depth is at most 8 from a root at depth 0, and a condition has at most 64 nodes. Each leaf has either `field` or `stateVar`, plus `op` and `value`. Operators are `eq`, `ne`, numeric `lt`/`lte`/`gt`/`gte`, and `in`/`notIn` for arrays of up to 32 values.

| `field` | Values |
| --- | --- |
| `activity` | `idle`, `active`, `reviewing`, `waiting_input`, `waiting_permission`, `success`, `failed`, `break_reminder` |
| `movement` | `idle`, `left`, `right`, `moving` |
| `hovered` / `dragging` / `reduceMotion` | Booleans |
| `edgeDock` | `null`, `left`, `right` |
| `exercise` | `idle`, `jumping` |
| `gazeDirection` | `null` or 0–15 |
| `headpatStreak` | Consecutive recent headpats |
| `consecutiveFailed` | Consecutive failed agent runs |
| `idleMs` | Milliseconds since interaction or a task, movement, docking, or exercise change. Gaze changes do not reset it. |
| `hour` / `weekday` | Local hour 0–23 and day of week from Sunday 0 to Saturday 6 |
| `timePeriod` | `morning`, `afternoon`, `evening`, `lateNight` |
| `soulPresetId` | Active built-in persona preset ID, or an empty string |
| `hitbox` | Named region under the pointer for that event, or `null` |

Declare up to 16 `hitboxes` with normalized `x`, `y`, `width`, and `height` relative to the pet canvas. The origin is the upper left. Width and height must be positive and the rectangle must fit inside 0–1 on both axes. When regions overlap, the first matching ID in sorted order wins. If you declare hitboxes, put a region over the area where you expect a pat gesture to work.

Declare up to 16 `stateVars` with number, string, or boolean initial values. The comparison value and every array member must match the declared type. `setState` accepts a replacement of the same type or `{ "delta": 1 }` for a numeric variable. A successful rule updates the values for later events. Values are kept in memory for the current pet runtime.

### Playback controls

- `priority` is an integer from -1000 to 1000 and defaults to 0. The highest eligible priority wins. Ties follow declaration order unless a tied rule uses `weight`, an integer from 1 to 100. Weighted selection avoids repeating the last rule when another eligible choice exists.
- `cooldownMs` is 0–86400000 and defaults to 1000. `durationMs` sets animation time to 40–60000 ms and defaults to one animation cycle, capped at 60 seconds. `interruptible` defaults to `true`. An equal- or higher-priority animation may replace an interruptible animation. Blocked events are discarded.
- `consume` applies to single and double clicks. A matching rule with `consume: true` handles the click without opening the main window. With a double-click rule, a single click waits 350 ms for a second click in the same region. Dragging and cancelled gestures do not count as clicks.
- `intervalMs` and `afterMs` are 250–86400000. Time rules are checked every 250 ms. Hiding the pet cancels the current playback and restarts timing on return. Switching the pet starts a new runtime.
- `sound` references an ID in `audio`. `soundPool` selects one audio ID from a declared pool. Use one of the two fields per rule. `volume` is 0–1 and defaults to 1. Audio is single voice, with a host throttle in addition to rule cooldowns.
- `speechPool` references `speechPools`. `speechChance` is 0–1, `speechDurationMs` is 1200–12000, and `speechBypassQuiet` applies only to speech. Pools have up to 24 short lines per list, with 1–120 characters per line. Use a flat list or a map of up to eight locales such as `zh-CN` and `en-US`. `{user}` inserts the user's nickname. The `restReminder` pool provides custom offline reminder lines.
- Optional `exerciseProfile` fields are `speedMultiplier`, `jumpWeight`, `strollWeight`, `roundTripWeight`, `sideStandWeight`, `pauseMsMin`, and `pauseMsMax`.

A rule animation can temporarily cover task, movement, gaze, or docking poses. Use an `activity` condition if it should only play while the pet is idle.

## Optional persona file

Use a non-empty UTF-8 `soul.md` at the archive root for the character's default persona. Describe elements such as identity, words of address, working habits, and interaction boundaries. Users can override the persona in Desktop Pet settings and restore the package default later. Keep passwords, access tokens, and other secrets out of the file.

```markdown
# Identity

You are Xia, a patient and direct local development assistant.

## Speaking style

- Use concise, natural language.
- Give the outcome before necessary detail.
- Never claim that an operation completed when it did not.

## Working habits

- Inspect the real project structure before changing files.
- Verify uncertain information and explain what still needs checking.
```

## Package limits and import errors

| Item | Limit |
| --- | --- |
| ZIP archive and combined uncompressed entries | 32 MiB each, up to 128 ZIP entries |
| `pet.json` / `soul.md` | 64 KiB / 32 KiB |
| Atlases and preview | PNG or WebP, at most 4096 pixels on each axis |
| Audio | Ogg, MP3, or WAV. Up to 2 MiB per file and 16 MiB total. |
| Manifest collections | 128 atlases or audio IDs, 256 animations, 128 triggers, 64 sound pools or speech pools |
| Sound pool | 1–32 declared audio IDs |

Alongside `pet.json` and optional `soul.md`, the archive accepts the declared preview, atlases, and clips. Store media immediately under `atlases/` or `audio/` with lowercase extensions. A media filename stem is 1–96 ASCII characters, begins with a letter, digit, underscore or hyphen, and may also contain dots thereafter. File names must match the manifest exactly. The importer rejects added wrapper directories, extra files, duplicate names including case-only variants, reserved Windows device names, links, absolute paths, and traversal.

If import fails, open the archive and check the root layout first. Then check the `host` range, exact asset names, real image dimensions and file types, trigger references, and bounds of frames and hitboxes. Merely renaming a file to the expected extension will fail media validation. Export the asset in the actual format.

Imported resources live in app-managed private storage. The app passes local asset references for the declared files to the pet view. Atlases are loaded from those local references and clips are requested when triggered. The package does not receive arbitrary file access or make network requests. Reimporting a custom package with the same ID atomically replaces it if validation and installation succeed. Built-in IDs are reserved. Window scale, always-on-top, click-through, reduced motion, docking, pointer following, and sound settings remain under user control.
