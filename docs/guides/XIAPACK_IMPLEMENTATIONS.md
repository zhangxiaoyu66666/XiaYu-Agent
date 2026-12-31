# Provide or replace an implementation with API 2.0

Declare an implementation under `contributes.implementations`. Give it a package-local `id`, a capability `kind`, a stable `target`, the `implementation` ID or module path, and the applicable `filePatterns`. Manifest game and Mod support also apply. A unique applicable implementation is selected automatically. When candidates overlap, the project can select a package version or the built-in implementation in Extensions settings. If a chosen package is disabled or removed, the host returns to the applicable built-in implementation. Choosing Automatic recalculates the result from the current candidates.

| `kind` | `implementation` | `target` |
| --- | --- | --- |
| `editor-section` | ID of an `augment` editor | A section from `manifest.schema.json` → `$defs.editorSectionSlot` |
| `editor` | ID of a `replace` editor | The default editor ID, such as `hoi4.country-history`, or a new namespaced ID for a file with no specific built-in editor |
| `rule` | ID of a validator with `scriptFields` | An existing rule ID, such as `hoi4.state.victory_point_outside_state`, or your own ID for a new rule |
| `scene` | ID of a declared editor UI | `hoi4.preview.<pageId>` for a built-in navigation target, or your own ID for a page in the preview menu |
| `parser` | `parsers/<name>.wasm` | `hoi4.clausewitz` for a HOI4 script format override, or your own format ID with its file scope |
| `script` | `scripts/<name>.txt` | `hoi4.trigger.<name>`, `hoi4.effect.<name>`, or `hoi4.scripted_localisation.<name>` |

### Declare a project parser

Set `kind` to `parser`, include the Wasm module in the package, and give the declaration matching `filePatterns` and `project.read` permission. The host matches the project-relative file path automatically. This works with an existing suffix such as `history/countries/*.txt` or with a new suffix such as `events/*.mydialect`. Use `hoi4.clausewitz` when publishing competing implementations of the same grammar and a namespaced target for a distinct file format. Two distinct selected format targets must have disjoint file scopes. An overlap with two selected targets reports `XIAPACK_PARSER_FORMAT_CONFLICT`.

```json
{
  "id": "dialect-parser",
  "kind": "parser",
  "target": "dev.example.event-dialect",
  "implementation": "parsers/event-dialect.wasm",
  "filePatterns": ["events/*.mydialect"]
}
```

When your package declares `hoi4.clausewitz.ast.query` as well, `await client.project.readText(file)` returns the text and the host-selected `ast`. Use `await client.project.parseDocument(file, content)` for candidate text and pass the original project-relative file. The result contains `ast` and `bytes`. Editor reads, supported HOI4 object projections, source diagnostics, and the project catalog use that file's selected grammar. Plugin writes still use the document draft and review flow. Use exact source ranges in the parser response so the host can locate an object and verify structural edits against the current text. Native localisation, Lua, map tables, and binary resources use their dedicated formats.

When a provider is disabled, an existing HOI4 file falls back to the built-in grammar. A new suffix with no selected provider returns to its normal source view. To supply a custom editor or preview, declare its own `editor` or `scene` contribution with the intended scope.

Game preview uses the selected parser for a focus or decision's condition and effect source. When the preview expands a scripted definition, it selects the parser again by the definition's own project-relative `.txt` path under `common/scripted_triggers`, `common/scripted_effects`, or `common/scripted_localisation`. The host evaluates that AST against the current preview country and resolves the selected localisation keys. In a game preview, a dynamic text call with insufficient history uses its authored default, or keeps the call when no default exists.

For a file editor, declare the same file patterns on the editor and its implementation. Include matching `project.read` and the persistence profile and permission shown below. Bind the returned editable `documentDraft` as part of opening the view. The host uses that binding to finish input before switching tabs, undoing, saving, or opening a preview. Use the built-in target ID to replace the editor chosen by the project tree. Use your own target ID and file extensions or paths to add an editor. Choose Automatic or a specific provider in Extensions settings. When two additional target IDs cover the same file and no built-in editor owns it, the project opens the normal file view. Source remains explicitly accessible for text files.

### Replace the Country History support editor

This manifest fragment mounts the package UI in the existing support editor. It uses the same versioned document binding as a file-based panel. The built-in view continues to display the game's ideology totals and ruling party. The replacement owns the editable support values displayed in its section.

```json
{
  "apiVersion": "2.0",
  "games": ["hoi4"],
  "entrypoints": { "ui": "ui/index.html" },
  "permissions": [
    { "capability": "project.read", "patterns": ["history/countries/*.txt"] },
    { "capability": "project.persistence.propose", "patterns": ["history/countries/*.txt"], "profiles": ["hoi4.effective-text.v1"] }
  ],
  "contributes": {
    "editors": [{
      "id": "dev.example.politics.support",
      "label": "Party support",
      "fileOpenMode": "augment",
      "filePatterns": ["history/countries/*.txt"],
      "fileKinds": ["country-history"],
      "persistence": { "profile": "hoi4.effective-text.v1" }
    }],
    "implementations": [{
      "id": "support-rates",
      "kind": "editor-section",
      "target": "hoi4.country-history.support-rates",
      "implementation": "dev.example.politics.support",
      "filePatterns": ["history/countries/*.txt"]
    }]
  }
}
```

Add the regular package identity, host range, and optional `modSupport`. In the UI bundle, use `createXiapackRpcClient()`, `client.editor.context()`, and `client.editor.bindDocument()`. Submit localized source edits with precise `from`, `to`, and `insert` ranges, preserving source outside each edit. For both project and inherited documents, project each accepted receipt, including `sourceActivation` when the document ID changes. Use the host toolbar for Undo, Redo, and Save. Closing or changing providers releases the view. Accepted changes remain in the project draft until saved or discarded.

### Provide a preview page

Point the `scene` implementation at a UI editor contribution. Open the existing navigation target you declared or select a new page from the top bar's **Extension preview pages** menu. Guided mode also offers launcher entries for new pages. Use `await client.editor.previewContext()` to get the page ID, country tag, scenario date, and available DLC names. Render or simulate inside the package sandbox. Any project reads or draft proposals use the normal SDK calls and package permissions.

### Preview an authored HOI4 GUI in the host

Declare `project.read` for the exact `.gui` path and for the workspace editor's file if it is file-bound. From a visible workspace editor, register that GUI and the authored window's exact `name`. The host adds its existing **Game preview** action to the editor topbar. Clicking it opens the shared game-scene renderer, with the project's effective GUI source, assets, localisation and supported scripted interactions.

```js
import { createXiapackRpcClient } from "@xiadev/extension-sdk"

const client = createXiapackRpcClient()
const context = await client.editor.context()
if (context.supportsGameGuiPreview) {
  await client.hoi4.gui.setPreview({
    file: "interface/powerbalanceview.gui",
    window: "powerbalanceview",
  })
}
window.addEventListener("pagehide", () => client.dispose(), { once: true })
```

Use the exact project-relative path under `interface/`. The native source resolver selects the working document or the effective Mod, dependency, DLC or game source. Each named window must resolve to one source branch. The authored node identity, textures, fonts and input handling belong to the host.

Optional `context: { tag, date }` selects the initial country and scenario date for the preview context. The preview tab also provides an optional country picker so users can switch or clear countries in place without leaving the preview; source-backed previews automatically reload with the newly selected country, and `plugin-driven` or layered previews receive `client.hoi4.gui.onContextChanged(({ previewId, tag, date }) => ...)` so they can push an updated view model via `updatePreviewViewModel`. Optional `bindings` seed text and registered sprites for named controls in the selected window. For example, `[{ control: "power_balance_name", text: title }, { control: "left_power_icon", sprite: "GFX_my_balance_left" }]`. Use exact, unique control names within that window. Provide a stable `objectKey` when one editor tab previews multiple different objects in the same window. Use `label` to name the preview tab. Send `null` to remove the active editor's registration. A successful `{ registered: true }` means the action is available. The preview reads its source when the user opens it.

### Preview a Scripted GUI with its country state

Check `context.supportsScriptedGuiPreview` and pass `runtime: {}` to opt into source-backed evaluation. A Country History panel mounted with `fileOpenMode: "augment"` can register the same way. Its action appears in the workspace topbar with the supplied `label`. The host's own preview action remains available.

```js
const context = await client.editor.context()
if (context.supportsScriptedGuiPreview) {
  await client.hoi4.gui.setPreview({
    file: "interface/example_politics.gui",
    window: "example_politics",
    label: "Politics preview",
    context: { tag: "ABC", date: "1936.1.1" },
    runtime: {
      scriptedGui: { id: "example_politics_gui", file: "common/scripted_guis/example.txt" },
      start: { control: "open_details", event: "click" },
      state: { flags: { details_open: false }, variables: { sort_mode: 1 }, arrays: { category_order: [0, 1] } },
    },
  })
}
```

The host selects the project-effective Scripted GUI, follows its authored parent tokens, evaluates the selected country at the scenario date, and renders the appropriate dynamic row templates. It uses the project's display language, game localisation and Scripted Localisation. `client.projectLanguage.current()` and `client.projectLanguage.onDidChange()` expose that language to the plugin UI. The workspace's localisation configuration owns language mounting.

- `scriptedGui` is optional. With it, the selected window must be bound to that exact effective definition. Include its file in the package's `project.read` patterns. Names and files come from the Mod, including any required definition's exact case.
- `start` is optional and identifies a unique control in the selected window. It runs the authored callback once when that preview opens. `event` defaults to `click`. The same host evaluator handles subsequent clicks and restores the starting scenario on reset.
- `state` supplies optional country-scope inputs on top of captured history. Flags are Boolean. Variables and ordered array values are finite numbers or tokens. Keep the total to 2048 array entries and the state below 64 KiB. Omit fields you want the host to derive from the scenario and source initialization.
- The evaluator projects bounded source-driven state for display. Runtime-only or unsupported operands are reported as unresolved. The preview acts on its own temporary state and never publishes a draft or saves a game file.

### Add or replace a scripted definition

Declare one implementation per definition. Trigger and effect assets contain one UTF-8 `name = { ... }` assignment. Scripted localisation assets contain one `defined_text = { name = ... text = { ... } }` assignment. Use a lowercase HOI4 script identifier in the target, with the same name as the asset's declaration. To replace an existing definition only in a particular source file, add its project's relative path under `filePatterns`. For a new definition, omit `filePatterns`.

```json
{
  "id": "alignment-scope",
  "kind": "script",
  "target": "hoi4.trigger.is_chinese_tag",
  "implementation": "scripts/is_chinese_tag.txt",
  "filePatterns": ["common/scripted_triggers/_renaming_scripted_triggers.txt"]
}
```

The host uses the selected definition in its HOI4 definition queries and previews. The original game or Mod file remains available as a source, and the package script is read-only. To change how the shipped Mod plays in HOI4 itself, use the project's normal editing, review and save workflow to include the corresponding change in its game files.

### Provide a native document parser

Package a WebAssembly module with no imports or start function. Export its `memory`, `xia_alloc(length: i32) -> i32`, and `xia_parse(pointer: i32, length: i32, purpose: i32) -> i64`. The host supplies the original UTF-8 document bytes. Purpose values are `0` for strict validation, `1` for editing and completion diagnostics, and `2` for index reads. Return the UTF-8 JSON result pointer in the high 32 bits and its byte length in the low 32 bits. Signal rejection with a zero result or a trap. The host bounds module size, memory, execution, input and output.

Return ordered `fields` in the existing SDK AST shape, plus `ranges` containing `{ indices, from, to }` for each field, with zero-based child indices and original UTF-8 byte offsets. Nested fields are inside their parent ranges. Preserve duplicate keys and unknown fields. You can also include sorted, non-overlapping `tokens` with `{ from, to, kind }` for source highlighting. Token kinds are `property`, `keyword`, `string`, `number`, `comment`, and `operator`. The host keeps the original text and never serializes the AST as a document rewrite. To query the selected parser from a UI attached to that file, use `client.call('hoi4.clausewitz.parse', { content, projectGrammar: true })` with scoped `project.read` and `hoi4.clausewitz.ast.query`. Existing calls without `projectGrammar` use the default Clausewitz parser.

### Declare incompatible packages

Add a top-level `conflicts` array to an API 2.0 package manifest. Each entry names the other package ID and explains the incompatibility in both interface languages. An optional Rust SemVer requirement limits the versions affected. Omit `versions` to cover every version, including prereleases.

```json
{
  "conflicts": [
    {
      "id": "dev.example.alternate-editor",
      "versions": ">=1.2.0, <2.0.0",
      "reason": {
        "zh-CN": "两个插件都会转换同一份装备格式，请选择一个使用。",
        "en-US": "Both packages convert the same equipment format. Choose one."
      }
    }
  ]
}
```

One declaration is enough to prevent both packages from being enabled together, whichever is enabled first. The user can install both and switch after disabling the active package. Settings shows the blocking package and its installed version, followed by the author's reason. An update that would introduce a conflict with an enabled package leaves the current active version in place. Reserve declarations for packages that cannot coexist. Ordinary competition for the same editor or rule uses the project provider picker.
