# API 2.0 project tools and Wasm backends

### Convert a project texture and update its sprite

This workbench command converts an existing PNG to DDS and changes the matching texture reference in one reviewed transaction. To try it, use a test project containing `gfx/interface/badge.png`, an existing `gfx/interface/badge.dds`, and `interface/badge.gfx` with exactly one quoted `"gfx/interface/badge.png"` reference. The example replaces only that reference and the DDS. The input PNG stays available as artwork.

Save this as `package/manifest.json`. Give a workbench command a namespaced ID, a `title` or `titleKey`, both labels, and one or both placements. Choose `toolsMenu` for a project-wide tool and `projectTreeContext` for a command that uses the selected entry. The latter receives the authorized entry’s context. Built-in editor commands use their own `builtin.placements` declaration.

```json
{
  "schema": "xia.extension.package.v1",
  "id": "dev.example.badge",
  "name": "Badge texture tools",
  "version": "1.0.0",
  "publisher": "Example Studio",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "3.0.0" },
  "games": ["hoi4"],
  "entrypoints": { "ui": "ui/index.html" },
  "permissions": [
    { "capability": "project.read", "patterns": ["interface/badge.gfx"] },
    { "capability": "project.binary.read", "patterns": ["gfx/interface/badge.png", "gfx/interface/badge.dds"] },
    { "capability": "project.draft.propose", "patterns": ["interface/badge.gfx"] },
    { "capability": "project.binary.draft.propose", "patterns": ["gfx/interface/badge.dds"] }
  ],
  "contributes": {
    "commands": [{
      "id": "dev.example.badge.convert",
      "title": "Convert badge to DDS",
      "labels": { "zh-CN": "转换徽章为 DDS", "en-US": "Convert badge to DDS" },
      "placements": ["toolsMenu"]
    }]
  }
}
```

Use `<!doctype html><html lang="en"><title>Badge tools</title><body></body></html>` for `package/ui/index.html`. Save the following entry as `src/main.js`. Name the example folder `badge-tool`. From the Author Kit root, build it and generate the archive in PowerShell. The builder includes `LICENSE.sdk` when the bundle imports the SDK.

```powershell
node ./build-xiapack.mjs ./badge-tool
if ($LASTEXITCODE -ne 0) { throw "XIAPACK build failed" }
./scripts/build/pack-component.ps1 -Source ./badge-tool/package -Output ./dist/badge-tool.xiapack -Xiapack
```

Install and enable it, open the test project, and select **Convert badge to DDS** from the tools menu.

```js
import { createXiapackRpcClient } from '@xiadev/extension-sdk'

const client = createXiapackRpcClient()
const source = 'gfx/interface/badge.png'
const target = 'gfx/interface/badge.dds'
const definition = 'interface/badge.gfx'

client.commands.register('dev.example.badge.convert', async () => {
  const [gfx, dds] = await Promise.all([
    client.project.readText(definition),
    client.project.readBinary(target, { limit: 1 })
  ])
  const quoted = JSON.stringify(source)
  const from = gfx.content.indexOf(quoted)
  if (from < 0 || from !== gfx.content.lastIndexOf(quoted)) {
    throw Error('Expected exactly one quoted badge PNG path in ' + definition)
  }

  const pixels = await client.media.decodeImage({ source: { kind: 'project', file: source } })
  const encoded = await client.media.encodeImage({
    input: { kind: 'blob', blobHandle: pixels.blobHandle },
    format: 'dds',
    ddsPixelFormat: 'bgra8'
  })
  const receipt = await client.draft.proposeBatch({ files: [
    { file: definition, expectedFingerprint: gfx.fingerprint,
      edits: [{ from, to: from + quoted.length, insert: JSON.stringify(target) }] },
    { file: target, kind: 'binary', expectedFingerprint: dds.fingerprint, blobHandle: encoded.blobHandle }
  ] })
  if (receipt.committed) return { committed: true, files: receipt.files }
  return { committed: false, cancelled: receipt.cancelled === true }
})
```

The host previews the batch and suspends the command deadline during review. On acceptance it uses the shared document transaction and save coordinator. A successful receipt contains `{ committed: true, files }`. A cancelled review returns `committed: false` and `cancelled: true`. A project switch cancels the active command. If a target changes, read fresh baselines and review the new proposal. Host Undo covers the group.

| Author operation | Request and result |
| --- | --- |
| Find effective files | `project.listFiles({ scope: "effective", limit, cursor })` returns `{ items, nextCursor }`. Each item has `file`, `sourceLayer` and `writable`. Omit `cursor` on the first page and stop when `nextCursor` is null. |
| Read the winning source | `project.readText(file, { scope: "effective" })` and `project.readBinary(file, { scope: "effective" })` honor layer order and `replace_path`. With the default `project` scope they read the current project. On binary reads `nextOffset` continues the file and `fingerprint` covers the entire file. Use inherited resources as inputs. If a same-path target exists only in an inherited layer, the batch returns `XIAPACK_DRAFT_INHERITED_PROMOTION_REQUIRED`. Use the host’s source-aware workflow to create the current-project override, then read its fingerprint for the batch. |
| Review several files | A batch takes 1–64 distinct targets. Text supplies either `content` or UTF-16 `edits` with `from`, `to` and `insert`. Binary supplies `kind: "binary"` and either `blobHandle` or `base64`. The total binary payload is limited to 32 MiB. The host checks each target’s write grant and fingerprint. |
| Convert artwork | `media.decodeImage` accepts a `project`, `effective`, or `blob` source and an optional DDS `mip`. `media.encodeImage` accepts a `blob` or `{ kind: "pngBase64", data }` and returns `{ blobHandle, bytes, sha256 }` for `png`, `tga`, or `dds`. DDS accepts `bgra8`, `a8r8g8b8`, `bc1`, `bc3`, `r5g6b5` or `a1r5g5b5` and optional `mipmaps`. Decoded images allow 16384 pixels per axis and 64 MiB. Handles belong to one plugin and project session. |
| Save a preset | `storage.set(key, value)` and `storage.get(key)` write and read JSON scoped to the plugin and project. A missing key returns `null`. `storage.list()` returns sorted keys and `storage.delete(key)` tells whether it removed one. The limits are 128 characters per key, 512 keys, 256 KiB per value, and 4 MiB in total. Store a preset’s parameters so it can be recreated across sessions. |

### Review translations together with scripts

An editor or workbench tool can put one `kind: "localisation"` member in `client.draft.proposeBatch({ files })`. Declare `hoi4.localisation.read` and `hoi4.localisation.propose` with path patterns for the latter, such as `localisation/**/*.yml` and `localisation/**/*.yaml`. The host checks the final destinations against those patterns. Raw scripts in the same batch use their usual permissions.

```js
await client.draft.proposeBatch({ files: [
  { file: script.file, edits: script.edits, expectedFingerprint: script.fingerprint },
  { kind: "localisation", expectedLocale: language.targetLocale, entries: [
    { key: newKey, value: displayName, relatedKey: currentKey, createOnly: true },
  ] },
] })
```

Supply unescaped values. Existing keys follow their exact owner in the project write language. For a missing key, the optional `relatedKey` supplies the source used by the project’s write rules. Without a source, the host uses its normal creation target. `expectedLocale` rejects a proposal if the write language changed, and `createOnly` rejects an existing key. The batch accepts up to 256 distinct entries and 64 output files. One review covers all resolved paths, and one undo covers the accepted group. A manifest declaring the new capability needs a host with semantic batch support.

### Drive a GUI preview from an editor

Declare `project.read` for the project-relative `.gui` file. In the owning editor frame call `client.hoi4.gui.setPreview({ file, window, mode: "plugin-driven", viewModel })`. The result includes `previewId`. Use control names from the actual GUI in `viewModel.controls` and row control maps in `viewModel.dynamicLists`. Each control can set `visible`, `enabled`, `text`, `sprite`, `frame`, `progress` (0–1), or `tooltip`.

`client.hoi4.gui.onInteraction(listener)` delivers `{ previewId, control, event }`, with `listId` and a zero-based `rowIndex` for a list row. `client.hoi4.gui.onContextChanged(listener)` delivers `{ previewId, tag, date }` when the preview opens or the user switches countries inside the preview tab (an empty `tag` means no country is selected). In a layered preview, pass the event's `layerIndex` to `updatePreviewViewModel` with the next model. Authored runtime and its named bindings belong to the first layer when `runtime` is supplied. Release the listeners with their returned unsubscribe functions and clear the preview with `client.hoi4.gui.setPreview(null)`.

### Declare a native backend

An API 2.0 manifest may declare `"backend": {"module": "backend/tool.wasm", "exports": ["parse", "explain", "complete", "diagnose", "editorFields"]}`. Declare only the capabilities your module implements. Export `memory`, `xia_alloc(length: i32) -> i32` and the corresponding functions `xia_parse`, `xia_explain`, `xia_complete`, `xia_diagnose`, or both `xia_editor_fields` and `xia_plan_field_edit`. Each receives a pointer and byte length for UTF-8 JSON and returns a packed `i64` with the result pointer in the high 32 bits. Allocate disjoint live ranges for request data and host replies.

Optional imports in module `xia` are `xia_host_read_effective_text`, `xia_host_list_files` and `xia_host_read_localisation_display`. They use the same pointer/length ABI and return JSON `{"ok": ...}` or `{"error": "CODE"}`. Copy a reply before the next import reuses its space. The host enforces file grants, 64 import calls, a combined 4 MiB reply budget, 32 MiB guest memory and a two-second execution limit. Source editor offsets are UTF-16. A field plan returns `{edits: [{from, to, insert}], offsetEncoding: "utf16"}` or explicitly requests `"utf8"`. Supply Strict parse ranges for the fields being changed. The host checks the admitted field spans, source version and parser identity before staging a write.

The `editorFields` export returns `{ fields: [...] }`. A descriptor supplies `id`, `kind`, `label`, and `value`. API 2.0 rich descriptors use the same `widget` declaration as manifest fields. A `structured-list` supports scalar, enum, sprite, entity, color, localisation, image, and script columns. For a structured list, `planFieldEdit` receives an `XiapackEditorFieldRowEdit` in `value`. An edit adds one row, removes one row, or sets one cell at a zero-based index. A `list` of scalars still sends the updated array. An image field's template must supply one output that matches the target file extension. Multiple providers can contribute fields to the same file. To allow writes, bind the descriptor’s `indices` to a field in the selected object using the active Strict parser’s AST indices and declare `project.writeBuiltinEditorFields` for the path. The built-in Clausewitz parser can supply these spans. Overlapping write spans and fields without a grant or span are read-only. Field handles expire when the source version or provider changes.

API 2.0 parser modules under `parsers/` use `xia_parse(ptr, len, mode)` with raw UTF-8 input. API 2.0 backend exports under `backend/` take two arguments and read a UTF-8 JSON request. [API 2.0 parser ABI](XIAPACK_IMPLEMENTATIONS.md#declare-a-project-parser)

### Resolve game-display keys from source

An API 2.0 extension can supply references to existing game localisation when source rules determine the key. For example, a Mod might select its initial headline variant in an on-action. The extension implements the Mod's interpretation of that source. The host owns effective-source access and YML lookup.

This package declares two independently resolved game-display keys in one contribution. It includes a single specific source file in its read grant.

```json
{
  "schema": "xia.extension.package.v1",
  "id": "dev.example.opening-text",
  "name": "Opening text references",
  "version": "1.0.0",
  "publisher": "Example Studio",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "3.0.0" },
  "games": ["hoi4"],
  "entrypoints": {},
  "permissions": [
    { "capability": "hoi4.localisation.read" },
    { "capability": "project.read", "patterns": ["common/on_actions/example_opening.txt"] }
  ],
  "backend": { "module": "backend/text.wasm", "exports": ["resolveLocalisation"] },
  "contributes": {
    "localisationReferences": [{
      "id": "dev.example.opening-text.headlines",
      "keys": ["EXAMPLE_HEADLINE", "EXAMPLE_HEADLINE_TOOLTIP"]
    }]
  }
}
```

Set the host version range to versions supporting this contribution. Declare both the contribution and the export. The contribution list has 1–64 entries, with IDs in the package namespace and unique within the list, ignoring ASCII case. Each entry declares 1–128 distinct keys. Keys are exact and case-sensitive, with 1–256 characters each, excluding whitespace, control characters and `$`, `[`, `]`. The active contribution budget is 256 across packages.

Export `xia_resolve_localisation(ptr: i32, len: i32) -> i64` with the existing backend JSON ABI, memory and allocator. The request is an `XiapackLocalisationReferenceInput`. Its `keys` contain the intersection of the contribution's keys and the exact-language query keys, including keys that already have a physical YML entry.

```json
{
  "schema": "xia.localisation.references.v1",
  "id": "dev.example.opening-text.headlines",
  "locale": "l_english",
  "keys": ["EXAMPLE_HEADLINE", "EXAMPLE_HEADLINE_TOOLTIP"]
}
```

The only host import available during this invocation is `xia.xia_host_read_effective_text`. Pass `{"file":"common/on_actions/example_opening.txt"}` as UTF-8 JSON and read `ok.content` from the response. It observes the project's effective source, including inherited files and current open-document drafts, within the package's granted path patterns. Do not execute arbitrary game scripts. Author deterministic rules that extract the required information, and omit any key for which the source is ambiguous or a read fails. Localisation, file-list and catalog host imports are unavailable during resolution. The normal Wasm resource limits apply.

Suppose the package determines from its source that the opening uses the council variant. Its actual YML contains these English entries:

```yaml
l_english:
 EXAMPLE_HEADLINE:0 "Opening day"
 EXAMPLE_HEADLINE_COUNCIL:0 "The council convenes"
 EXAMPLE_HEADLINE_COUNCIL_TOOLTIP:0 "The new council is in session."
```

Return an `XiapackLocalisationReferenceOutput`, with only mappings for the keys in the input:

```json
{
  "references": [
    {"key": "EXAMPLE_HEADLINE", "targetKey": "EXAMPLE_HEADLINE_COUNCIL"},
    {"key": "EXAMPLE_HEADLINE_TOOLTIP", "targetKey": "EXAMPLE_HEADLINE_COUNCIL_TOOLTIP"}
  ]
}
```

Return `{"references":[]}` when nothing is established. Return only mappings to different YML keys, without translated text or file paths. The host reads each target using its normal exact-language YML resolver. An existing target entry takes precedence over the original key, including empty text. An absent target in the requested language, an omitted mapping or conflicting mappings to different targets preserve the original result. References are single-hop, including across packages. Ordinary resolution of content within a physical YML entry still follows the host's YML rules.

Test your package against an SDK exact read or game preview in both English and another language. In an exact display read, a successful returned row has `key` equal to the request and `referenceKey` equal to the existing target. In this example, the English headline reads "The council convenes" even when the YML has its original "Opening day" entry. In a language with a translation for the original headline but no council variant, the headline retains that language's original entry. A tooltip with neither entry remains missing. Use `hoi4.localisation.readDisplay({ locale, keys, exact: true })` or `readDisplayBatch` for preview reads. The ordinary localisation editor and `planWrite` continue to use the actual requested YML key, including when it is missing. Resolving a reference grants no write authority.

## API 2.0 inline tools

Declare inline tools, widget frames, map picker RPCs and Wasm source actions in the API 2.0 manifest.

### Register an inline tool

This example registers a shared province picker and a widget that adjusts an effect's amount.

```json
{
  "schema": "xia.extension.package.v1",
  "id": "com.example.script-tools",
  "name": "Script Tools",
  "version": "1.0.0",
  "publisher": "Example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "3.0.0" },
  "games": ["hoi4"],
  "entrypoints": { "ui": "ui/index.html" },
  "permissions": [{ "capability": "project.read", "patterns": ["events/**/*.txt"] }],
  "contributes": {
    "inlineTools": [{
      "id": "com.example.script-tools.pick-target",
      "labels": { "zh-CN": "选择目标省份", "en-US": "Choose target province" },
      "trigger": { "kind": "valuePicker", "assignmentKeys": ["custom_province_target"] },
      "target": "host:map.province",
      "scopes": ["effect"],
      "filePatterns": ["events/**/*.txt"]
    }, {
      "id": "com.example.script-tools.set-amount",
      "labels": { "zh-CN": "调整数值", "en-US": "Adjust amount" },
      "trigger": { "kind": "valuePicker", "assignmentKeys": ["add_political_power"] },
      "target": "widget",
      "widget": { "presentation": "popover" },
      "scopes": ["effect", "syntax"],
      "filePatterns": ["events/**/*.txt"]
    }]
  }
}
```

Tools are visible to matching script editors when the package is enabled and active for the current project. Both `filePatterns` and `project.read` must match the project-relative file. A package can declare up to 256 tools within the 256 KiB manifest limit. Active packages can contribute up to 10,000 tools in total. Each ID must begin with the package ID followed by a dot and be unique within the package, ignoring case. Use both `en-US` and `zh-CN` labels.

| Trigger | Use |
| --- | --- |
| `mention` | Use `mention` or translated `mentions` with up to 8 aliases. See the [trigger rules](../../packages/xiapack-sdk/docs/inline-tools.md#trigger-rules). |
| `valuePicker` | Offer a picker at a matching assignment value. Supply at least one entry in `assignmentKeys` (up to 64) or `valueKinds` (up to 16). |
| `codeAction` | Open the tool by its ID from a Wasm hover or diagnostic action. |

Value positions require matching `assignmentKeys` or `valueKinds`. Limit the tool to its script scopes and opt into `localisation` explicitly. The shared picker targets accept an `insertTemplate`. Use `form` for native fields and either a template or the pure Wasm formatter. Use `widget` and `entrypoints.ui` for a popover, modal or drawer. See [inline tools](../../packages/xiapack-sdk/docs/inline-tools.md) for sizes and examples.

### Read context and submit text

`client.widget` exists in the tool's sandbox frame. In your UI entry point, use the tool ID to choose which UI to mount. The context includes `extensionId`, `version`, `toolId`, `language`, `projectLanguage`, and `editorContext`. Available editor fields are `file`, `objectKind`, `objectId`, `field`, `expectedKind`, `assignmentKey`, `blockKeys`, `initialText`, `initialArgs`, `countryTag`, `scopePath`, `indentation`, `selectedText`, and `editScope`. Handle omitted fields because placement determines which values are available.

```js
import { createXiapackRpcClient } from "@xiadev/extension-sdk"

const client = createXiapackRpcClient()
if (client.role === "widget") {
  const { toolId, editorContext } = await client.widget.context()
  if (toolId === "com.example.script-tools.set-amount") {
    const amount = document.querySelector("[data-amount]")
    const initial = editorContext.initialArgs?.amount
    amount.value = typeof initial === "number" ? String(initial) : editorContext.initialText?.trim() || "10"
    document.querySelector("[data-apply]").addEventListener("click", async () => {
      const value = Number(amount.value)
      if (Number.isInteger(value) && value >= -50 && value <= 50) {
        await client.widget.submit({ insertText: String(value) })
      }
    })
    document.querySelector("[data-cancel]").addEventListener("click", () => client.widget.cancel())
  }
}
```

For a deliberate close use `client.widget.cancel(reason?)` or let Escape close the tool. Use the optional UTF-16 `cursorOffset` within `insertText` to place the caret and the optional `replaceRange: { from, to }` within the captured editor buffer to replace a specific permitted range. By default the host replaces the range that opened the tool and places the caret after the insertion. The insertion limit is 32 KiB of UTF-8 text and the complete proposal limit is 64 KiB. The host applies an accepted proposal as a normal undoable editor change. The editor's regular Save action persists the result.

### Open a shared map picker from a frame

Call the following methods from a current, visible API 2.0 editor or widget with `project.read` for the host-bound file. The host binds the active project. Pass an `AbortSignal` to cancel when your view closes.

| Method | Options | Result on confirmation |
| --- | --- | --- |
| `client.hoi4.map.pickState(options?)` | `value?`, `initialTag?`, `multiple?`, `mode?: "box"`, `signal?` | `{ stateId, stateIds, name? }` |
| `client.hoi4.map.pickProvince(options?)` | `value?`, `stateId?`, `multiple?`, `mode?: "path"`, `signal?` | `{ provinceId, provinceIds, stateId? }` |

Cancel, Escape, and retiring the current project dismiss the picker. A dismissed picker returns `null` while its calling frame is still present. For a single assignment value, the manifest target lets the editor insert the chosen ID directly. In a widget, use the selected ID to build the text you submit.

### Reopen a tool or propose edits from Wasm

Add `actions` to a `xia_explain` response or to individual findings returned by `xia_diagnose`. The latter allows up to four actions across all findings. A `xia_explain` result also allows up to four. Each action label is the text shown to the user. Use zero-based UTF-16 offsets in the current source buffer without splitting surrogate pairs. Within an edit proposal, ranges must be non-overlapping.

```json
{
  "kind": "openInlineTool",
  "toolId": "com.example.script-tools.set-amount",
  "label": "Adjust amount",
  "range": { "from": 22, "to": 24 },
  "initialArgs": { "amount": 10 }
}
```

The range above selects `10` in `add_political_power = 10`. The target tool must be from the same package and applicable to the file and scope. Optional `initialArgs` must be a JSON object no larger than 16 KiB when serialized. For a direct edit, return `{ "kind": "applyEdits", "id": "adjust-amount", "label": "Set amount to 25", "edits": [{ "from": 22, "to": 24, "insert": "25" }] }`. An edit action accepts 1–128 edits and at most 256 KiB of combined UTF-8 insertion text. The host attaches plugin identity, document version, and source fingerprint and validates them again when the user runs the action. Editing the source or retiring the provider invalidates stale actions.

Completion uses the scope at the caret. A Wasm action for a full source document checks the `syntax` scope. An embedded effect or trigger checks its corresponding scope. To open one tool from effect completion and from a full-document hover or diagnostic, use `"scopes": ["effect", "syntax"]` as shown above, or omit `scopes` to allow all scopes.

## Evaluate an unknown preview instruction

Declare the generic backend export and one entry per instruction. State may combine information from multiple project files, so the host requires project-wide read access. The host passes a snapshot to a fresh Wasm instance and binds no host imports.

```json
{
  "backend": {"module": "backend/preview.wasm", "exports": ["evaluateRuntime"]},
  "permissions": [{"capability": "project.read", "patterns": ["**/*"]}],
  "contributes": {
    "runtimeEvaluators": [
      {"id":"dev.example.rules.vote", "name":"motion_passes", "scope":["assembly"], "variables":["votes"]},
      {"id":"dev.example.rules.award", "name":"award_points", "writeVariable":"bonus"}
    ]
  }
}
```

Export `xia_evaluate_runtime` using the standard backend JSON ABI. The host matches an exact outer-to-inner scope path and a command name, ignoring ASCII case. Omit scope at the root. Each input contains kind, name, operator, value, scope, tag, variables, flags and scalars. Only requested identifiers are visible. Missing facts are null.

Return a boolean for a condition or the string "unknown" to decline. An effect may return a setVariable object with the declared name and a finite numeric value of magnitude at most 1e12. Only transient preview state changes. A conflicting, invalid or interrupted answer leaves the fact unknown. The interpreter limits each call to 64 KiB of input, 4 KiB of output, 32 MiB of linear memory, one million fuel units and the host deadline.

## Supply preview arrays and numeric variables

A history projection uses the same Wasm export, permissions and limits. In a
`contributes.runtimeEvaluators` entry, declare up to 32 `writeVariables` and
8 `writeArrays`. Omit `scope` and `writeVariable` on that entry.

```json
{
  "id": "dev.example.rules.economy",
  "name": "economy",
  "readHistory": ["ruling_party", "ideas", "ownedStates"],
  "writeVariables": ["gdp", "national_debt"],
  "writeArrays": ["party_pop_array"]
}
```

When a view asks for a declared output the host sends `kind: "history"`,
the handler name, the country tag, `history`, named input variables, flags,
scalars and the output lists. Only requested history fields are exposed.
Available fields are `popularities`, `ruling_party`, `ideas`, `flags` and
`ownedStates`. Uncertain facts may be null. Return all declared outputs
using the lowercase names supplied by the host. For example

```json
{"variables":{"gdp":307,"national_debt":514},"arrays":{"party_pop_array":[4,"party_b"]}}
```

Numbers must be finite with magnitude at most 1e12. Arrays may contain up
to 1,024 elements in total. Each element is a number or a nonempty token
of at most 128 UTF-8 bytes without control characters. The entire response
must still fit in 4 KiB. Missing or extra keys invalidate the response.
A disputed output remains unknown. Preview values expire when their
provider is disabled or removed.

## Select a preview focus tree

A history evaluator may own the active tree with `"loadedFocusTree": true`
and up to 64 country flags with `writeFlags`. Declare the history inputs
you need. A dated `load_focus_tree` has priority over a plugin selection.
Otherwise the plugin can name one effective tree. Without a selection the
host evaluates the public country weights. The host never runs startup
events to infer flags.

```json
{"id":"dev.example.rules.branches","name":"branches","readHistory":["flags"],"loadedFocusTree":true,"writeFlags":["join","exit"]}
```

Return a tree ID of 1 to 128 ASCII letters, digits, underscores, dots or
hyphens, or `null` to abstain. Include every declared flag by its lowercase
name, with a Boolean value or `null` for unknown. For example

```json
{"loadedFocusTree":"alternate_tree","flags":{"join":true,"exit":false}}
```

An invalid output rejects the entire response. Conflicts leave the disputed
field unknown. These outputs affect only the view for the current country.
