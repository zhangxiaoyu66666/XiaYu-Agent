# XIAPACK Extension SDK 2.0

The XIAPACK Author Kit distributes this MIT-licensed JavaScript RPC client and its schemas with a standalone builder and examples. The builder bundles the SDK into the sandbox UI. Use the kit's `README.md` for setup, build, packaging, installation, and updates.

For a first plugin, build the [CSV workbench](../../examples/xiapack-api-2-workbench/README.md). For an editor with Save and Undo, follow the complete comment-editor example in the [English author guide](../../docs/guides/CUSTOMIZATION_SDK.md) or [中文作者指南](../../docs/guides/CUSTOMIZATION_SDK.zh-CN.md).

| Component | Package entry and version | Author guides |
| --- | --- | --- |
| Ordinary Skill | `SKILL.md` with YAML `name` and `description` | [中文](../../docs/guides/agent-skill-system.zh-CN.md) · [English](../../docs/guides/agent-skill-system.md) |
| Template Skill | `SKILL.md` plus `template.json` with `schema: "xia.agent.template_skill.v2"`, `name`, `applicability`, and `contract` | [中文](../../docs/guides/agent-skill-system.zh-CN.md#template-skill) · [English](../../docs/guides/agent-skill-system.md#template-skill) |
| Desktop pet | `.xiadevpet` containing a root `pet.json` with `schema: "xia-agent.pet-pack.v3"` | [中文](../../docs/guides/xiadevpet-package-format.zh-CN.md) · [English](../../docs/guides/xiadevpet-package-format.md) |
| Theme | `.xiadev-theme` containing a root `manifest.json` with `schema: "xia-agent.theme-pack.v1"` | [中文](../../docs/guides/xiadev-theme-pack.zh-CN.md) · [English](../../docs/guides/xiadev-theme-pack.md) |

The [public repository](https://github.com/zhangxiaoyu66666/XiaYu-Agent) includes the standalone Author Kit. Download the [ZIP](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip), extract it, and run `npm ci` in the directory containing `build-xiapack.mjs`. Keep the entire [schema directory](./schemas/) together so the manifest's relative references resolve.

`@xiadev/extension-sdk` 2.0.2 includes JavaScript entry points, TypeScript declarations, and package schemas. The MIT license applies to this SDK. XiaYu Agent is a separate closed-source application, and this repository does not require a public npm release to use the Author Kit. Set a new plugin's `apiVersion` to `"2.0"` in `manifest.json`. Use `version` for your own plugin release. Specify `host.minVersion` and add `host.maxVersionExclusive` only when you need an upper bound. The schema accepts 2.x API versions. A host refuses newer minor versions until it supports that API.

## API 2.0 authoring

Register an explicit `@` command in `contributes.inlineTools` to open a widget, a native form or a picker. See [Inline tools](./docs/inline-tools.md) for the manifest fields, safe templates, Wasm formatter and companion drafts.

Use the optional `contributes.tutorials` array to add bilingual, read-only Markdown chapters to the software guide. See the [English example](../../docs/guides/XIAPACK_PLUGIN_SYSTEM.md#software-guide-chapters) or [中文示例](../../docs/guides/XIAPACK_CONTRIBUTIONS.zh-CN.md#软件教程).

The host accepts only API `2.0`. In a 2.0 view, built-in object panel, workbench command, widget, or background frame, `await client.host.capabilities()` returns the available 2.0 method names in `features` alongside the service limits. For example, the CSV command declares the manifest permission `host.localFile.import` and checks for the method `host.pickLocalFile` before showing the file chooser. Providers register in their own frame. Sidecar execution is deferred to 2.1 or later.

From the extracted Author Kit directory, build a plugin whose `src/main.js` imports the SDK and whose `package/manifest.json` lists the packaged UI entry. The build validates the package and writes `extension.js` alongside the HTML entry, with license notices for bundled code. Then archive `package/` separately and install the `.xiapack` through Settings.

```powershell
node ./build-xiapack.mjs ./my-plugin
if ($LASTEXITCODE -ne 0) { throw "XIAPACK build failed" }
./scripts/build/pack-component.ps1 -Source ./my-plugin/package -Output ./dist/my-plugin.xiapack -Xiapack
```

Test permissions, edits, cancellation and a project change before distributing the archive.

For virtual lists and trees, paged tables, lazy thumbnails, shared reads and incremental source updates, see the [English examples](../../docs/guides/XIAPACK_PLUGIN_SYSTEM.md#82-keep-large-views-responsive) and [中文示例](../../docs/guides/XIAPACK_CONTRIBUTIONS.zh-CN.md#82-大列表与后台读取).

### Read-only agent tools

Start with the [buildable scripted effect search](../../examples/xiapack-agent-tools/README.md). It uses a single manifest with a scoped read grant. The Wasm fragment below illustrates the alternative for a plugin that supplies its own module.

Declare `contributes.agentTools` in the manifest. Each entry has a unique ID prefixed by the package ID, a title, a summary, one or both conversation modes, `readOnly: true`, a JSON Schema 2020-12 object input and a runtime. Omitting `games` inherits all package games. An explicit list must be a nonempty subset. The host checks the active package, game, mode, project and input on each call. Use local JSON Pointer references in schemas up to 16 KiB.

```json
{
  "backend": {"module": "backend/tools.wasm", "exports": ["agentTool"]},
  "contributes": {
    "agentTools": [{
      "id": "dev.example.laws.find",
      "title": "Find a law",
      "summary": "Find a law by name",
      "conversationModes": ["casual", "workbench"],
      "readOnly": true,
      "inputSchema": {
        "type": "object",
        "properties": {"query": {"type": "string"}},
        "required": ["query"],
        "additionalProperties": false
      },
      "runtime": {"type": "wasm"}
    }]
  }
}
```

For this example the package ID is `dev.example.laws`. Export `xia_alloc`, `memory` and `xia_agent_tool(i32, i32) -> i64` using the standard JSON ABI. The request is `{toolId, input}`. Return a JSON value. Pure modules with no imports, project grant or Mod restriction can run without a project. With a bound HOI4 project and scoped `project.read`, the module may import `xia_host_read_effective_text` and `xia_host_list_files` from `xia`.

For a declarative HOI4 search, bind `runtime` to `{"type":"objectProvider","providerId":"dev.example.laws.definitions"}`. Declare that provider in the same package with `source: "hoi4-ast-jsonpath"` and grant `project.read` for the relevant files. The search accepts optional `query`, `limit` (1–100) and `cursor`. The host intersects provider patterns with the grant and searches the effective source. Continue with `nextCursor` until it is null, including when a page has no matches. A nonzero `failedFiles` count signals incomplete results.

Inputs are limited to 64 KiB. Calls have a 10-second deadline and the Wasm sandbox also enforces its 2-second limit and fuel budget. The final JSON result fits within 100 KiB (102400 UTF-8 bytes), including truncation metadata. A truncated Wasm result contains `truncated: true`, `originalBytes` and a text `preview`. A truncated search may include a continuation cursor.

### Game-independent services

| Task | SDK entry | Manifest and lifecycle |
| --- | --- | --- |
| Ask for a color | `host.pickColor({ format, initial, signal })` | Visible frame. Formats are `rgb`, `hsv`, and `hex`. Dismissal returns `null`. |
| Import or export a local file | `host.pickLocalFile`, `host.exportFile` | Declare `host.localFile.import` or `host.localFile.export`. Native selection supplies the path and the response contains only the authorized result. |
| Open a workbench wizard | `contributes.commands` with `placements: ["toolsMenu"]` and `ui.presentation: "modal"` | Register the command handler. Send proposed changes via `draft.proposeBatch` for host review. |
| Report audit findings | `auditor.reportProblems({ auditorId, runToken, problems })` | A modal workbench command or background task receives the run token. Declare `contributes.auditors`, `workspace.audit.report`, and `project.read` for the reported paths. Offering a fix also requires `project.draft.propose` for its target. |
| Query a package dependency | `extensions.queryProvider({ extensionId, providerId, params })` | Consumer declares `dependsOn` and `extensions.query`. Provider declares `contributes.providers`. Call `extensions.registerProvider(providerId, handler)` only when `client.role === 'provider'`. |
| Required permissions | Manifest | Declare `storage.kv` for storage, `media.image` for image codecs, and `media.audio` for audio probes and transcoding. File access still requires its own grant. Across projects storage is capped at 16 MiB per plugin and 128 MiB overall. |
| Convert assets | `media.decodeImage`, `media.encodeImage`, `media.probeAudio`, `media.transcodeAudio` | Audio accepts OGG/WAV and returns probe facts or an owner-bound BlobRef. Transcode to OGG or WAV at 44,100 or 48,000 Hz, mono or stereo. BMP supports `rgb24`, `gray8`, and `indexed8`. Pass the original palette and `indicesBlobHandle` to preserve repeated colors and index values. |

### HOI4 services

Declare `games: ["hoi4"]` and the individual capabilities your plugin needs. Paths and effective source layers are checked by the host.

| Task | SDK or Wasm entry | Authority and result |
| --- | --- | --- |
| Find effects and explain script | `hoi4.knowledge.query`, `hoi4.script.explainFragment` | `hoi4.knowledge.read`. Use returned examples and semantic effects in your widget. |
| Page through project symbols | `hoi4.catalog.query` | `hoi4.catalog.query` and `project.read` for project-backed rows. Continue with `nextCursor`. |
| Pick an entity or map feature | `hoi4.pickEntity`, `hoi4.map.pickState`, `hoi4.map.pickProvince` | `project.read`. Pass `mode: "box"` for states or `mode: "path"` for provinces. Draw project-scoped overlays with `hoi4.map.setOverlay` and `hoi4.map.clearOverlay` with `hoi4.map.overlay` and scoped `project.read`. Visible built-in object panels can also use these methods when advertised. Their layers expire on selection change, hide or disposal. |
| Extend the script editor | `scriptEditorToolbar`, `widget.submit`, Wasm `xia_inlay_hints` | Choose block or caret scope explicitly. A reviewed `companionDraft` joins the edit and other permitted files in one transaction. Inlays use UTF-16 offsets and add presentation without editing source. |
| Drive a layered game preview | `hoi4.gui.setPreview({ mode: "plugin-driven", layers })`, `hoi4.gui.updatePreviewViewModel` | Every `.gui` layer needs `project.read`. Updates and interactions use the registration's `previewId` and layer index. Retire it with `setPreview(null)` or let the host release it when its project closes. |
| Edit preview text in place | `editableText`, `editableTooltip`, `hoi4.gui.onInteraction` | Opt in beside the control's own `text` or `tooltip`. A five-second hover pins the tooltip. Handle `text_edit` with `field` and `value`, then publish the updated layer. Draft permissions are unchanged. |
| Inspect a run | `hoi4.debug.readLogs`, `hoi4.debug.inspectSave` | Declare `hoi4.debug.logs.read` or `hoi4.debug.save.read`. Use the exported log list and page save results by handle. |

### Sessions, resource limits and batch requests

Set `apiVersion` to `"2.0"`. The package version and the host application version are independent. Register commands by ID with `commands.register(id, handler)`. A panel can subscribe to `host.onCapabilitiesChanged`, refresh `host.capabilities()` while active, and use `extensions.onDependencyChanged` for its declared dependencies. A revoked frame can be destroyed immediately. Always handle a stale request and read fresh context on mount. `host.onRuntimeDiagnostic` reports a failed semantic or dynamic-field backend by file, method and code. A null code clears that failure. The workspace also lists these failures in project checks.

- **Providers.** Declare `dependsOn` and `extensions.query`. Register a handler only in the provider frame. Sequential requests can reuse a sandbox for 60 seconds. Keep durable data in storage. The host checks the grant before delivering each result. A handler can read its own storage and authorized project text, catalogue, knowledge, history and references. Project data must fit every caller's grants. For aggregate queries use matching read patterns. Writes and interactive dialogs are denied. Pass `signal` and optionally `timeoutMs` (100–30000, default 3000). Bound concurrent calls and handle busy responses.
- **Media.** Import and export accept `signal`. Cancellation cannot undo a completed export. Use `media.editImage({mode:"select"})`, `mode:"crop"` or `mode:"template"` with `templateId`. Long audio jobs have separate admission. A plugin can hold 256 blobs up to 128 MiB in total, subject to process limits. Use `media.renewBlob(handle)` before the ten-minute idle expiry and `media.releaseBlob(handle)` after staging or export. Check the boolean result. Quota exhaustion rejects the new allocation.
- **Project checks.** Commands and tasks use their host-issued run token. Live editor and built-in panels use their authenticated frame. Supply `file` to replace only that file's findings, including an empty list to clear them. Add `documentId` and `revision` from its current document for inline highlighting. Lines and columns start at 1. The optional end is exclusive. Use `fixFiles: [{file,expectedFingerprint,edits}]` for linked text changes. Offsets count UTF-16 units. Capture every fingerprint from the exact source used to plan the edit. The fix stages one undoable group for review and explicit save. A stale or unauthorized target disables the entire fix.
- **Overrides.** `project.createOverride({file,kind})` and `project.createOverrides({files:[{file,kind}]})` copy inherited sources to the current Mod as drafts. Use `text` (default) with project read and draft grants or `binary` with `project.binary.read` and `project.binary.draft.propose`. A batch accepts up to 64 distinct targets and asks once. Existing writable files stay unchanged.
- **Debugging.** Each workspace queues its own pickers. The host parses one save per plugin and up to two across the process. Queue time after selection counts toward the deadline. `XIAPACK_DEBUG_LOGS` lists error, game, setup, system, exceptions and debug logs. `inspectSave` accepts a plaintext save up to 512 MiB, a signal, an optional progress listener and `timeoutMs` (1000–300000, default 90000). Reuse the returned handle for further pages.
- **Map.** Wait for the map to be ready before setting overlays. Republish after a map revision and suspend work while the mode is hidden. Request `hoi4.map.overlay` and scoped `project.read`. Use IDs from the current map. Higher `zIndex` wins, with package and layer IDs breaking ties. `setOverlay` reports conflicts. The workspace admits 32 layers, 16384 tints and 2048 markers, in addition to per-package limits. Four recent modes can stay mounted. Pause on `onModeVisibilityChanged` and refresh on `onModeChanged`. For a full palette use `publishColors({revision,updateId,sequence:0,complete:true,packedProvinces:packMapColors(rows),legend})`. The helper packs ID and RGBA word pairs plus optional tooltips. Transfer consumes the array buffer. The same representation works for `packedStates`.
- **Queries.** `hoi4.history.projectBatch({date,targets:[{tag:"AAA"},{stateId:1}]})` preserves order and returns null for unavailable targets. Pass `includeOperations:true` for source operations. Continue with `offset:nextOffset` until null. A request accepts 4096 targets and a page up to 1024. Reference queries also accept focus, idea, sprite, character and enabled object type IDs. For these kinds read means a typed use and write means a definition. Declare custom operands with `scriptFields.referenceKind`. Document-relative paths carry `pathBase:"document"`. Dynamic expressions are outside this literal search. Knowledge queries include applicable effect and trigger completions with package attribution. Use category `scriptCompletion` to restrict results.
- **Storage.** Keep project contents, credentials and media handles out of global preferences. Project scope is the default. Pass `{scope:"global"}` as the last argument for preferences shared across projects by the same plugin. Both scopes require a live project session. `getMany(keys, options)` returns an object with null for missing keys. `setMany(entries, options)` commits the whole record in one transaction. Each scope allows 512 keys, 256 KiB per value and 4 MiB total.


For manifest, installation, and reviewer details, see the [English plugin guide](../../docs/guides/XIAPACK_PLUGIN_SYSTEM.md) or [简体中文插件指南](../../docs/guides/XIAPACK_PLUGIN_SYSTEM.zh-CN.md).

### Submit a script edit with a translation

A 2.0 widget can change a script and create its localisation key in one review. Declare a widget inline tool with matching `filePatterns`. Grant `project.read` and `project.draft.propose` for the primary script, `hoi4.localisation.read` for resolving keys, and `hoi4.localisation.propose` for the YML paths the host can write. Read the locale from the widget context. The host chooses the YML using its localisation ownership rules.

```ts
import { createXiapackRpcClient } from '@xiadev/extension-sdk'

const client = createXiapackRpcClient()
window.addEventListener('pagehide', () => client.dispose(), { once: true })

// Call from the widget's Apply action with an author-selected key and translation.
async function submitTooltip(key: string, value: string) {
  if (client.role !== 'widget') throw new Error('Open this tool from the script editor')
  const { projectLanguage } = await client.widget.context()
  await client.widget.submit({
    insertText: `custom_effect_tooltip = ${key}`,
    companionDraft: [{
      kind: 'localisation', expectedLocale: projectLanguage.targetLocale,
      entries: [{ key, value, createOnly: true }],
    }],
  })
}
```

The host supplies the primary edit from the active writable document. List only its companions in `companionDraft`. The limit is eight entries and 1 MiB including referenced blobs. After localisation routing, the review can cover up to eight companion files plus the primary script. The editor checks the captured document and version again before committing. Accepting the review saves the files together and creates one undo step. Cancelling discards the proposal. For a toolbar tool that rewrites a whole block, declare `editScope: "block"`, check `editorContext.editScope` from `widget.context()`, and submit `replaceScope: "block"` when the host supplies that range.

### Keep an audit finding bound to its source

Read a writable target with `client.project.readText(file)`. Use that snapshot's `content` to compute non-overlapping UTF-16 `fixEdits`, and pass its `fingerprint` as `expectedFingerprint` on the problem. Report one-based line numbers using the `runToken` from the active command or task. The host checks the project path and fingerprint when it admits the fix and again at review. Re-read and recompute after the source changes. [Audit and source navigation](../../docs/guides/XIAPACK_PLUGIN_SYSTEM.md#project-checks-and-source-identity)

An effective read (`{ scope: 'effective' }`) also returns the winning `sourceLayer` and `writable`. Keep that identity with the result. Use the snapshot's `navigationHandle` for navigation when provided. Changes to an inherited file go through the host's reviewed current-project override. Read the resulting project copy before proposing edits to it.

## Target a Mod and its submods

Merge these fields into the top level of an API 2.0 plugin manifest.

```json
{
  "games": ["hoi4"],
  "modSupport": {
    "mods": [{ "workshopId": "2777392649", "version": "2.0.3" }]
  }
}
```

This covers Millennium Dawn 2.0.3 and projects that load it as a parent, including Red Dream 0.10. The host follows resolved dependencies through selected layers. To target only Red Dream and its descendants, replace the entry with `{ "workshopId": "2793633114", "version": "0.10" }`. Listing both entries also admits Millennium Dawn itself.

Each entry uses the first supplied identity in the order `workshopId`, `modId`, `name`. A declared ID must match. The optional version must match the same layer's Mod version label. Quote both ID and version. Any matching entry suffices. Omit `modSupport` for unrestricted Mod support or use `{ "vanilla": true }` as its value for the game root alone.

Ordinary and Template Skills use the same [schema](schemas/mod-support.schema.json) in `SKILL.md` frontmatter. Template selectors remain in `template.json`. Inheritance leaves enablement, permissions and draft destinations unchanged. Parent files remain read-only.

The Author Kit includes [中文示例](../../docs/guides/CUSTOMIZATION_SDK.zh-CN.md#声明支持哪个-mod) and [English examples](../../docs/guides/CUSTOMIZATION_SDK.md#declare-mod-support) for all three formats.

## Package contents

| Path | Purpose |
| --- | --- |
| `src/index.js` | `createXiapackRpcClient` and public client helpers |
| `types/` | TypeScript declarations for the client and public entry points |
| `schemas/xiapack/manifest.schema.json` | Plugin Manifest and permission declarations |
| `schemas/mod-support.schema.json` | Shared plugin and Skill Mod support declarations |
| `LICENSE` | MIT license for this SDK |

## Client lifecycle

1. Create the client inside a host-created plugin sandbox. The host injects its instance identity and generation.
2. Call `editor.context()` for the bound editor's accepted text and native versions. Use `project.readText(file)` for a one-time read of another authorized current-project text file.
3. Bind `context.documentDraft` with `editor.bindDocument` and declare the displayed keys with `binding.declareKeys`. Publish edits through `update({edits, coordinateSystem: "utf16"})` or `updateSource(before, after)`, and render its canonical scope and pending state. The host owns document history and save baselines.
4. Apply `document.changed` native ranges and DTOs through `onChanged`. If more presentation data needs an async read, first use the callback context's `publishSource(() => { … })` to synchronously apply the source model and its editable controls. This advances the displayed edit revision so user input can continue while the read runs. Without `publishSource`, the revision advances when the callback completes. Use `isCurrent()` before applying delayed updates to editable controls. `applySourceChanges` skips already displayed own source edits. With `change.identitiesOnly`, migrate `previousObjectKey` to `objectKey` while preserving later local input. Open other matching files with `editor.openDocument`.
5. Save through the host topbar, or request shared saving through `persistence.requestSave`, and check receipts.
6. Dispose the document binding, remove subscriptions and dispose the client during teardown.

Canvas editors can pass a `viewHistory` adapter to `bindDocument`. Its `capture()` returns the current stable object key, selection and viewport coordinates. Its `matches(current, expected)` compares those values. Its `navigationRevision()` returns a counter that advances when the user selects, pans or zooms. Submit edits while the current selection and viewport are still available. The SDK associates those coordinates with the accepted deletion transaction in the originating binding.

Inside `onChanged(change, { publishSource, historyView })`, call `historyView()` inside the synchronous `publishSource` callback. Apply the native effects, then use the returned location to select the restored object and position the existing canvas. An absent location means the current navigation stays in effect. The bundled BOP editor uses this contract for its object selection and scrollable panes.

`bindDocument` requires `onFlush` and `onReset`. Before Save or Undo, the host waits for current requests and calls `onFlush`. A `false` result during Save retains invalid input and rejects that save. Undo and reset may call `onReset` to recover the currently accepted native controls, including `acceptedDocument` after a rejected request. Submit valid input through the same binding. The SDK sends only request ID, document ID and result. The host authenticates the iframe instance/generation and enforces a deadline of at most 500 ms, included in command latency. Unload, timeout or failure rejects the command; late acknowledgements cannot resume it. These callbacks never decide whether to undo and never upload a history snapshot.

Explicit text proposals for an existing document must include its native `revision` and may include `documentId`. The host accepts the source intent with the declared extension profile, then reviews and saves its native owner scope. A cancelled review leaves the native draft available.

Package version, Manifest schema, plugin version, host application range, and `apiVersion` are separate. Current file-editor persistence uses API `2.0` and a declared persistence profile covered by matching permissions.

An editable `documentDraft` includes `file`, `content`, `documentId`, `revision`, `contentVersion`, `savedRevision`, `dirty`, `scope`, and the host-issued `ownerScope`. It represents one accepted version. A launcher or augmentation without a document receives `null`. A read-only preview has text and no editable document identity.

Declare exact native keys with the current binding before editing. For a structured object, use the native key returned by the host projection, including its kind and occurrence. For a generic script object, use `script_object` and the JSON-encoded native AST path of `{ key, occurrence }` steps. For example:

```js
await binding.declareKeys([
  { documentId: documentDraft.documentId, objectKind: 'script_object',
    objectKey: JSON.stringify([{ key: 'settings', occurrence: 0 }]) },
  { file: 'localisation/english/settings_l_english.yml', locale: 'l_english', key: 'example_name' },
])
```

For a source editor, declare `{ documentId: documentDraft.documentId }` explicitly. The `updateSource` convenience method also requests a complete document binding before applying its first source intent. A declaration adds keys to that view's system-owned scope. Send at most 256 bindings per request. It requires an editable current document, the declared persistence grant, and localisation reads and proposals on any named supporting file. The host resolves canonical documents and refuses mismatched document IDs or stale revisions. A localisation write submits the exact key through `hoi4.localisation.stageBatch`; the host stages it in the same scope and performs subsequent saving and undo.

`scope.dirty`, `scope.canUndo` and `scope.canRedo` describe the bound view. Each `scope.documents` member has `dirty`, `documentDirty`, `fileDirty`, `boundKeys` (omitted for complete document bindings), and `dirtyKeys`. They come from accepted host receipts. `onState` receives scope updates even when the primary document's content revision does not change. The host saves or discards the bound changes, and Save All includes the project-wide changes.

`editor.onChanged` and `editor.bindDocument` use the same `document.changed` event. The host sends it to views bound to that specific document in the current project session. An undo or redo that changes only an authorized supporting file can keep the primary `documentId` and `revision` unchanged and carry `supportingOnly`, precise object effects or localisation entries, and an empty `changedRanges` array. Saving publishes `savedRevision` in a `metadataOnly` notification. The document binding passes saved revision and dirty state to `onState` and skips the content callback for that notification. Re-read `editor.context()` if your view needs to resynchronize. Rendering the accepted change never submits an edit.

For a derived view, call `editor.onChanged(listener, { objectKeys, localisationKeys })` with the keys your view displays. It receives only matching effects and localisation entries. Both old and new native object keys match a rename. The unfiltered `bindDocument` callback continues to consume the complete source delta so the editor can track its accepted revision.

`project.readText(file)` requires `project.read` access to the requested path. The reply includes `file`, `content`, `bytes`, `fingerprint`, and `format`. For an open current-project file, its optional `document` metadata (`documentId`, `revision`, `contentVersion`, `savedRevision`, `dirty`) identifies the same native working version as `content`, including after undo or redo. An unopened file is read through the shared codec and omits `document`. With `hoi4.clausewitz.ast.query`, the reply includes `ast` for Clausewitz source text. Reuse that result when reading the current file. This method creates no editor or subscription.

Use `client.call('project.listFiles', { cursor, limit, requestId })` to discover files inside your declared `project.read` scopes. Results contain `items` with relative `file` paths and a `nextCursor`. Start with `cursor: ''`, keep the same `requestId` for that scan, and call `project.cancelList` with that ID if you abandon the list. A file editor launched from the tree can start with `editor.context()` and skip this discovery step.

The host waits for its shared project index when the first page is requested. Show a loading state while the call is pending. `project.cancelList` releases your pending page or cancels its native scan. Other readers can continue using the shared index.

`client.call('hoi4.clausewitz.parse', { content })` requires `hoi4.clausewitz.ast.query` and returns `{ ast, bytes }`. The AST contains ordered fields, including repeated keys. Use the DSL structure to build the view and submit changes against the current source text. Keep comments, unknown blocks, and original order by changing only the affected range. The BOP reference demonstrates loading the host AST, handling exact source changes, and then reparsing for the refreshed view.

For `allowed_module_categories = { ship_engine ship_battery }`, the sandbox receives this reply in XiaYu 0.2.0:

```json
{
  "bytes": 56,
  "ast": [{
    "key": "allowed_module_categories",
    "operator": "None",
    "value": { "Array": ["ship_engine", "ship_battery"] }
  }]
}
```

`value.Array` is the ordered list of string values in this example. Use the original document text to locate a unique edit range. The AST reply supplies semantic fields, while the document binding accepts UTF-16 source ranges.

`client.hoi4.localisation.readDisplay({ locale, keys })` requires `hoi4.localisation.read` and reads up to 256 keys. The host tries the requested language first. Use `resolvedValue` for labels, `value` for the literal and `dependencyKeys` for changes. To edit, call `client.hoi4.localisation.planWrite({ locale, keys })`. Each target has a project-relative destination and an optional exact-language source. A missing source and an empty value are distinct.

The reply is `{ locale, values: [{ key, locale, value, path, line, resolvedValue?, dependencyKeys?, referenceKey? }] }`. Missing keys are omitted. For an edit in one language, verify `path` identifies that language's source, since a display query can return a fallback.

Pass `watch: true` to replace the keys watched by this frame. Use `client.hoi4.localisation.onChanged(listener)` to receive only the watched keys affected by accepted edits, undo or redo, including changes to a referenced key. Re-read the returned `keys` for the same locale and scope. A targeted read updates the dependencies of those watched keys. An empty watched read removes the watch.

API 2.0 display reads (`readDisplay`, `readDisplayBatch` and WASM `xia_host_read_localisation_display`) accept an optional boolean `exact`. Editors default to fallback in this order: target, English, the best-covered Mod languages including parents, then remaining languages. The result's `locale` is the requested language. Each returned row's `locale` identifies its actual YML header. An absent row means the key is missing for this query. Show the ID for missing titles and leave optional descriptions empty.

Game scenes and bookmarks must request `exact: true`, including for references. Keep those reads separate from editor labels. Use `planWrite` for the target literal and leave an absent translation blank. Never seed a draft with a fallback value. Physical YML entries and translation comparisons retain their file semantics.

For editor labels or fields, pass `includePresentation: true` to a single or batch SDK display read. The host returns `presentations` for requested keys including misses, with `status`, the actual and requested languages, a badge and a translated tooltip. Use `applyLocalisationPresentation(element, presentation, { fieldHost, optional })` from `@xiadev/extension-sdk/localisation-inline`. For labels omit `fieldHost`. For inputs supply the positioned field wrapper. Pass `null` to clear the decoration. Keep physical YML views and exact game scenes undecorated. Use `host.editLocalisation` to open the host editor for a key.

Set the field value before applying the presentation, including after undo or a language change. Reverting an uncommitted edit restores the indicator. Read-only fields can use the same wrapper. Indicators have an accessible label and a native title in the sandbox. A host may supply `bindTooltip(indicator)` to display its own overlay and return a cleanup function. Changing the decoration never writes a translation.

### Check YML ID conflicts

Add this fragment inside `contributes` for an API 2.x HOI4 package with ID `dev.example.rules`. Declare `project.read` with matching paths, `hoi4.localisation.read` and `workspace.audit.report`. A declarative package can use `entrypoints: {}`.

```json
{
  "localisationConflicts": [{
    "id": "dev.example.rules.policy-title",
    "labels": { "zh-CN": "政策标题不一致", "en-US": "Policy title mismatch" },
    "filePatterns": ["localisation/**"],
    "keyPattern": "policy_{id}",
    "conflictsWith": "{id}_title",
    "when": "differentText",
    "severity": "warning"
  }]
}
```

**Check → YML ID conflicts** compares the effective entries for each language in the current Mod, including open drafts. Both files must match the rule and the granted paths. Ordinary overrides, inherited entries and language fallback never serve as pairs. This read-only check sends no project text to the plugin and requires no RPC or Wasm code.

Each unique, package-prefixed rule ID has two distinct, case-sensitive key templates. Each template has one nonempty `{id}` capture with literal letters, digits, dots, underscores, hyphens or colons around it. For example, `policy_trade` generates `trade_title`. Choose `coexist`, `sameText` or `differentText` for the two unexpanded strings and `warning` or `error` for severity. Up to 32 rules per package. Both the capture and generated key are limited to 256 UTF-8 bytes.

### Source-derived YML references for game display

An API 2.0 package can register `contributes.localisationReferences` and the Wasm backend export `resolveLocalisation` together. Grant `hoi4.localisation.read` and declare `project.read` for the specific source files it needs. This lets the package determine the existing localisation key to display from Mod-specific source rules, such as an assignment in an on-action script.

For an exact display key matching an enabled contribution, the host invokes `xia_resolve_localisation` with the declared ID, locale and applicable query keys. The plugin may read authorized effective text through the invocation's sole host import, `xia_host_read_effective_text`, and return references to different YML keys. The host resolves each target in the same language through its regular YML reader. An existing target, including an empty value, takes priority over the original YML entry. The host performs one reference hop and retains the original result if no target is available or proposals disagree. When it uses a target, the result row retains the requested `key`, reports the target's `referenceKey`, `value`, `path` and `line`, and includes the target in `dependencyKeys`.

This contribution applies to exact reads used by game previews, openings and SDK clients. Ordinary display reads with language fallback, localisation editors and `planWrite` retain the original key and its ownership. See [source-derived references and the Wasm ABI](../../docs/guides/XIAPACK_BACKENDS.md#resolve-game-display-keys-from-source).

### Localisation authoring and GFX sprites

For inline labels, call `client.hoi4.localisation.readDisplay({ locale, keys, includeColors: true })`.
API 2.0 returns the effective project's display palette as optional `colors` (code to hex RGB).
Older hosts can omit it. Use the theme foreground when a code is unavailable.
Import `localisationInlineParts` from `@xiadev/extension-sdk` and pass each entry's `resolvedValue ?? value`.
The ordered parts contain either `{ text, code? }` or `{ sprite, token }`. Render text as text nodes.
Request distinct sprite names through the preview API below. Keep the original localisation for editing,
including dynamic expressions and frame suffixes. Inline parts are for display only.


Use these APIs in an editor bound to a visible project file. Check the capability flags from `client.editor.context()` before displaying the corresponding controls.

```js
const context = await client.editor.context()
const controller = new AbortController()
const signal = controller.signal

if (context.supportsLocalisationEditor) {
  await client.hoi4.localisation.edit({ key: "my_balance_desc", signal })
}

if (context.supportsGfxSpritePicker) {
  const chosen = await client.hoi4.gfx.pickSprite({ value: "GFX_my_balance", signal })
  if (chosen) await applySpriteToBoundDraft(chosen.name)
}

if (context.supportsGfxSpritePreviews) {
  const result = await client.hoi4.gfx.previewSprites({ names: ["GFX_my_balance"], signal })
  iconPreview.src = result?.sprites[0]?.dataUrl || ""
}
```

- `localisation.edit` requires `hoi4.localisation.read` and the editor's usual scoped draft proposal permission. The host opens its rich editor using the configured project write language. Apply stages the YML entry in the bound document's save group and returns `{ applied }`. Cancel returns `null`. Use the existing localisation watcher to refresh displayed keys.
- `gfx.pickSprite` requires `project.read` for the bound file. The host's chooser returns `{ name }` for a registered sprite or `null` on cancel. Apply the returned name through the plugin's existing document draft binding.
- In a visible editor with `host.previewCountries` in the host capability receipt, `await client.hoi4.countries.preview({ tags: ["AAA", "BBB"], signal })` returns `{ items: [{ id, title, dataUrl? }] }`. Request up to 16 visible three-character country tags at a time. The host uses the same opening scenario, display language, working sources and inherited flag lookup as the country picker. A missing image leaves the name available. Keep the original tag for missing entries. This API 2.0 operation requires `hoi4.catalog.query` and `project.read` covering the country definition files. Only thumbnail pixels and display labels cross the frame boundary.
- `gfx.previewSprites` requires `project.read` for the bound file. Send up to 16 literal sprite names per request. Pass a 1-based `frame` to select a frame. The host resolves the registered sprites in the bound file's dependency scope and returns small PNG previews. Animated sprites include `noOfFrames` and `frame`. Missing or undecodable frames are omitted.

Abort requests when the selected object or field changes. Normal editor save and undo controls govern accepted edits.

Use `client.call('hoi4.source.inspect', { file, offset })` for an authorized source location. Use `client.hoi4.script.explainFragment(...)` to explain a script fragment with the project knowledge catalog.

## Project environment, maps, and grouped authoring

Use `client.host.capabilities()` to check the methods available to your current frame. Declare the corresponding grants in the manifest.

- `hoi4.environment.info()` takes `hoi4.environment.read`. It returns the game version, launcher-enabled DLC names, effective bookmarks, and the priority-ordered resource layers with their declared `replacePaths`. A `null` DLC list means the launcher state could not be determined. Layer identifiers are opaque and paths are project-relative.
- `hoi4.catalog.query` supports `building`, `resource`, `state_category`, `dynamic_modifier`, `balance_of_power`, `mio`, `on_action`, `decision_category`, `equipment_module`, and `subunit`. Equipment modules expose `categories` and `definitionCount`. Both catalog and reference queries filter file-level `project.read` grants before returning a page.
- `hoi4.history.project({ tag, date })` or `{ stateId, date }` returns effective direct history and its ordered base and dated operations. Use `facts.unresolved` and the returned operations to distinguish unsupported or runtime-dependent behavior from resolved facts. `hoi4.references.query({ kind, id, access })` returns paged indexed locations, with `access` set to `read` or `write`. Follow `nextCursor` and check `complete` before treating an empty result as conclusive.
### Map GUI and temporary scripted previews (Author Kit r28)

A map mode can own a GUI while its mode is active. Grant `hoi4.map.overlay` and scope `project.read` to every layer and required resource. Declare one to eight layers under `contributes.mapModes[].guiPreview`. The same windows, bindings and view models work with visible controls or a hidden driver.

```json
{
  "id": "org.example.metrics.regions",
  "labels": { "en-US": "Regions", "zh-CN": "地区" },
  "guiPreview": {
    "layers": [{ "file": "interface/statistics.gui", "window": "details" }]
  }
}
```

The host mounts the declared layers on entry. The map canvas retains empty space for pan, zoom and selection. A click can include `stateId` and `countryTag` when the selected state's source is readable. Query only permitted data. Treat missing values as unknown.

```js
const { map, gui } = client.hoi4
let current = await map.context()
const release = [
  map.onModeChanged(context => { current = context }),
  map.onModeClicked(async event => {
    const { revision, previewId } = current
    if (event.revision !== revision || !previewId) return
    await gui.updatePreviewViewModel({
      targetId: previewId, layerIndex: 0,
      viewModel: { controls: { title: { text: event.countryTag ?? '—' } } },
    })
  }),
  gui.onInteraction(event => {
    if (event.previewId === current.previewId) handleControl(event)
  }),
]
// Unsubscribe on teardown.
function dispose() { for (const off of release) off() }
```

To change the stack, call `gui.setPreview({ mode: 'plugin-driven', layers }, { revision })` with declared file/window pairs and use the returned `previewId` for later updates. `gui.setPreview(null, { revision })` releases it. Map drivers must supply the active revision when setting a preview and `targetId` when updating. An update replaces one layer's model. It keeps the other layers, sandbox and camera. A data change, replacement, layer switch, map close or project switch retires the registration. Discard responses belonging to old revisions and IDs.

#### One gesture in an opening editor section

Use `hoi4.gui.setPreviewOverlay({ gestureId, state?, historyInput? })` from a visible attached editor section with read access to the current document. The receiver is the same activation's live scripted opening GUI on the same project, opening owner and effective document. The host selects it. A missing receiver yields `{ accepted: false }`. A stale document, invalid payload, unauthorized caller or competing gesture is rejected. Check the two `hoi4.gui.*PreviewOverlay` capabilities before using this feature.

- Supply a unique 1–96 character ASCII gesture ID (letters, digits, dot, underscore, hyphen). Send the entire temporary change for each input. The latest change replaces the previous one relative to the effective draft and declared seed. Use `state.flags`, `state.variables` and `state.arrays` for direct script values. Named arrays replace their prior contents.
- `historyInput.history` and `historyInput.scalars` can patch inputs declared in the package's `runtimeEvaluators[].readHistory` and `.scalars`. Each evaluator sees only its own selected facts. Nested fact objects merge by key. Arrays and scalar values replace. Preserve unknowns with `null`. The host evaluates the opening history snapshot without editing it. Scripts reading variables directly should receive those variables or arrays in `state`.
- The merged seed is limited to 64 KiB, 128 keys per state collection, and 2,048 total array elements. History uses a depth limit of six and at most 2,048 fact nodes. See [the request schema](schemas/xiapack/preview-overlay.schema.json).
- A frame consumes the latest input. The host cancels superseded runtime reads and reduces the rate when a frame runs long. Preview changes never write a document. Commit once with `binding.update({ edits, coordinateSystem: 'utf16' })` or the existing draft transaction. The host clears the matching overlay on acceptance. A failed submission retains normal draft error handling.
- Call `gui.clearPreviewOverlay(gestureId)` on explicit cancellation. Escape, pointer cancellation, loss of focus, hiding or disposing the view and 2.5 seconds without input roll back the overlay. Ignore a false `cleared` result for an expired ID. No cross-frame messaging or target selection is exposed.

### Map mode queries

- Declare localized map modes in `contributes.mapModes` with `hoi4.map.overlay` and scoped `project.read`. `hoi4.map.context()` identifies the native map revision. Page states, provinces, and countries with `hoi4.map.query`, using the same revision on each page. A map mode can publish state or province color and tooltip rows with `hoi4.map.publishColors`. For JSON updates send up to 1,024 rows per chunk, with one `updateId` and a zero-based sequence. Set `complete` and supply the legend on the final chunk. Rebuild on `onModeChanged` and handle selection via `onModeClicked`. Use `openMode` to enter your declared mode or `focusState` within the current mode.
- `project.createOverride({ file })` asks the host to confirm copying an effective inherited text document into the current project. It requires `project.read` and `project.draft.propose` for the file. For a binary copy use `kind: "binary"` and grant both `project.binary.read` and `project.binary.draft.propose`. Pass up to 64 entries to `project.createOverrides({files})` for one confirmation and one draft transaction. `draft.stageBatch({ files })` creates one unsaved edit group in the host history. It uses the same fingerprints, destination grants, and file limits as `draft.proposeBatch`. Review, save, undo, and redo through the host.
- `hoi4.objects.create({ kind, file, defaults, companionEdits })` uses the built-in authoring flow for events, ideas, dynamic modifiers, characters, scripted effects, and scripted triggers. `companionEdits` use the current bound document's ID, revision, and UTF-16 source ranges. Choose a permitted target under the corresponding HOI4 directory and grant access to any localisation the creation requires. Editor sections and launchers use the [published slot IDs](types/editorSectionSlots.d.ts).
- `hoi4.localisation.readDisplayBatch({ locales, keys })` reads up to 512 locale/key combinations across up to eight locales. `hoi4.localisation.stageBatch({ entries })` groups explicit `file`, `locale`, `key`, and `value` entries for one host save and undo. `hoi4.gfx.importSprite` opens the host's file picker and stages the texture and GFX registration together.
- A GUI preview can mount one window or several layers with `parentWindowToken` or the exact `parentWindowName`. The host resolves the effective window from the project, parent Mods, DLC, or game and retains the nested anchor's position. Named anchors can include the Clausewitz `_instance` suffix. The studio also accepts `research_tab` for the research screen and `tech_tree` for the technology tree. Use the game's documented tokens in authored HOI4 scripts. With `decisionCategory: { file, id }`, the host places the preview in that category's decision layout. Supply `runtime.scriptedGui` to run authored effects on the first layer. Additional layers use their own plugin-driven view models.

### Image handoff, animated strips and map editing

The Motion Atlas example in `examples/xiapack-motion-atlas` uses a standalone editor, an inspector and two native map tools.

* Declare `mediaReceiver: true` on a standalone editor or an augment editor with a `builtin` object placement and request `host.localFile.import`. Subscribe to `media.onHandoff`, then call `media.takeHandoff()` at startup and on notification. Only the selected visible editor can consume the ordered, approved images once. Each result includes a session-scoped blob handle, name, byte count, digest, MIME type, dimensions and order. Release unused handles.
* A visible view with `ai.image.generate` can call `client.ai.generateImage({prompt, n: 2, aspect: "3:4", transparent: true, signal})`. Handle `notConfigured`, `cancelled` and `approved`. The host asks before sending the prompt and again before releasing the selected results. Only approved replies contain `images`. Request one to four images. Generation is limited to one active call and four starts per minute per generator.
* In template mode pass ordered `selectedFiles` from the picker or handoff. The limit is 128 inputs and 32 MiB combined. A single animated GIF, WebP, APNG, MP4 or WebM can supply a timed sequence. Add `animation: {frameCount: 90, fps: 15, overlayStep: [0,7]}` to a 156 × 210 output. Optional `startMs` and `endMs` bound sampling. Source frames and frame styles cycle independently. `pan`, `zoom`, `flipX` and `flipY` adjust the common crop. The result supplies `width`, `height`, `noOfFrames`, a blob and animation preview. Each dimension is at most 16384 and decoded pixels must fit 64 MiB. PNG, TGA, BMP and DDS use the host codecs. `media.transcodeAudio` can convert MP3, FLAC, M4A, WAV, Ogg or a local video audio track to 44100 Hz Vorbis or PCM WAV.
* Use `client.role === 'builtin'` for an object panel. Only its visible, current instance can receive a handoff in place or use `ai.generateImage`. Changing the selection or project invalidates the delivery.
* `overlayStep` uses exact signed pixels per frame. For a seamless loop each step times the frame count must be divisible by its frame dimension. A vertical step of 7 across 90 frames covers exactly three cycles at 210 pixels high. A step of 1 jumps at the seam.
* Use a GFX batch member with `frameAnimatedSpriteType`, `maskedShieldType` or `corneredTileSpriteType`. Specify `onExisting: "replace"` for an unambiguous update. The default rejects an existing name. Stage the asset, registration, script and localisation in one `draft.stageBatch` call. Review and save through the workspace.
* Set `mapModes[].editTool` to `click`, `brush` or `rectangle`. Subscribe to `hoi4.map.onEdit` and discard stale revisions. The completed gesture includes `provinceIds`, `stateIds` and `modifierKeys`. Submit non-overlapping `groups` with an id, label, color and member IDs in the final `publishColors` packet. Use the `province` object kind for an inspector. Access to state, region and victory point facts depends on read grants. Additional native object kinds include `trait`, `ideology`, `dynamic-modifier`, `mio`, `unit-naming` and `gfx`.

### Image templates and mixed drafts

Declare `contributes.imageTemplates` and request `host.localFile.import`. Each output sets its frame size and DDS or TGA encoding. The host arranges frames in declaration order from left to right. Each frame can use a background, alpha mask, overlay, brightness, contrast, desaturation, and a wear texture with opacity. The optional `photoRect` gives the artwork slot as `[x, y, width, height]` in frame pixels. A mask matches the slot size. Background, overlay, and wear textures match the full frame size. DDS strips use one mip level.

Call `client.media.editImage({ mode:"template", templateId })` to open the host crop editor. Supply `selectedFile` with the name and blob handle returned by `host.pickLocalFile` to start with an existing selection. The editor also accepts file drops. Each frame keeps its own crop, including when frames in the same output use different photo rectangles. The user previews every frame before exporting. PNG, JPEG, WebP, DDS, and TGA are supported imports. The result contains an owner-scoped blob handle, frame count, and size for each output. All three modes require `host.localFile.import`. Use `mode: "crop"` with a size or built-in editor slot to get a composed PNG from the same renderer.

Use the returned handles in `draft.stageBatch` binary members. Add a `kind: 'gfx'` member with new `spriteType` or `progressBarType` registrations. Supply the frame count for a strip, or paired textures, size, shader path, and direction for a progress bar. Include text source edits and a localisation intent in the same batch as needed. The transaction checks the granted paths and working versions before publishing. The host owns saving and history for the whole group.

## Host appearance

Every host-created UI or augmentation sandbox receives the current application theme before extension scripts run. Theme changes update CSS properties in place; they do not reload the frame or reset its document binding. Do not select an independent palette from `prefers-color-scheme`.

Use the shared Fluent foundation for native semantic controls and use host properties for domain layouts: `--panel`, `--panel-strong`, `--control-bg-soft`, `--field-bg`, `--ink`, `--control-ink`, `--muted`, `--line`, `--line-strong`, `--accent`, `--accent-ink`, `--danger`, and `--overlay-shadow`. The application supplies resolved accessible colours, including external theme packs. Example:

```css
.inspector { color: var(--ink); background: var(--panel); border: 1px solid var(--line); }
.selected { border-color: var(--accent); background: var(--accent-soft); }
```

Canvas renderers can listen on `document.documentElement` for `xiapack-theme-change`, then read computed styles. The root exposes `data-theme` and `data-color-scheme`. The host authenticates theme delivery to each frame's instance and generation and removes its subscription when the runtime stops. Extension code must dispose its own event subscriptions with the document binding.

## Built-in editor commands and panels

### Workspace ribbon groups (API 2.0)

An editor command or a built-in command placed on `topbar` can set `ribbonGroup` to `home`, `text`, `code` or `editor` (default). To register a separate tab, use an object. Provide bilingual labels for both the group and the command.

```json
{
  "id": "dev.example.tools.review",
  "title": "Review",
  "labels": { "en-US": "Review", "zh-CN": "审查" },
  "ribbonGroup": { "id": "checks", "labels": { "en-US": "Checks", "zh-CN": "检查" } },
  "builtin": { "objectKind": "focus", "filePatterns": ["**"], "placements": ["topbar"] }
}
```

Use the same local ID (1–64 ASCII letters, digits, underscores or hyphens) and identical labels across commands to share a tab within a package. Other packages have their own namespace. The tab appears while at least one command matches. Group membership grants no access, adds no RPC and does not change the command's context or persistence. Standalone workbench placements and context-menu-only commands cannot declare a ribbon group.

API `2.0` can add commands to the toolbar and object menu of a built-in editor. In the `command` role, register the declared command ID during startup. The host waits for registration, supplies a snapshot of the target object, and receives the handler's result. Use `context.language` for a localized result. Commands that perform asynchronous work can check `signal.aborted` before returning. The command instance has no editor-document or project-file RPC.

```js
const client = createXiapackRpcClient()
if (client.role === 'command') {
  client.commands.register('dev.example.focus-completion-flag.check-prerequisites', (context, { signal }) => {
    if (signal.aborted) return
    const count = context.facts.prerequisiteIds.length
    return { message: context.language === 'zh-CN' ? `有 ${count} 个前置条目` : `${count} prerequisite entries` }
  })
}
```

Register each command with `client.commands.register(commandId, (context, {signal}) => result)` in its command frame.

An editor-bound action can listen for `client.on('command.result', ({ commandId, result }) => { … })` in the editor view. The host delivers this receipt only when the original matching editor view is still active. If the view needs to update a document in response, submit that edit through its existing document binding. Command results must be JSON values that encode to at most 16,384 UTF-16 code units.

## Declare a built-in editor extension

Start with `apiVersion: "2.0"`, `games: ["hoi4"]`, and a `project.read` permission scoped to the files your extension supports. Pick an `objectKind` from the manifest Schema's `builtinObjectKind` definition. Every built-in contribution supplies both `labels.en-US` and `labels.zh-CN`. Use a UI entry point if you contribute commands or panels.

| Contribution | Manifest fields |
| --- | --- |
| Toolbar or object menu command | `contributes.commands[]` with your command `id`, `title`, `labels`, and `builtin` containing `objectKind`, `filePatterns`, and `placements` (`topbar`, `contextMenu` or both). Register the same ID with `client.commands.register`. |
| Panel | `contributes.editors[]` with `id`, `fileOpenMode: "augment"`, `filePatterns`, `labels`, and `builtin` containing `objectKind` and `placement` (`workspace.aside` or `inspector`). Branch on `client.role === 'builtin'` in the UI entry point. |
| Field | `contributes.editorFields[]` with a namespaced `id`, `objectKind`, `blockPath`, `binding`, `labels`, and `filePatterns`. Declare `hoi4.clausewitz.ast.query` and `project.writeBuiltinEditorFields` for this field's scope. |

`blockPath` lists direct blocks relative to the selected object. Use an empty array to bind a direct assignment on that object. `flagToggle` takes `setKey`, `clearKey`, and `flag`. `prefixedFlagEnum` takes both keys, a `prefix`, and an `enum` of full values. `blockValueKey` identifies the value within an alternate block form and `inspectNested` makes matching assignments in nested blocks read-only. `scalar` takes a `key` and a `type` of `bool`, `number`, `string`, or `enum`. For `enum`, provide its choices. Supply `validatorId` and zero-based `ruleIndex` together if the field depends on a selected `scriptFields` rule. The matching rule must address the same assignment and agree with the declared flag or enum values.

The inspector renders the same controls and uses the same document proof for manifest bindings and WASM `editorFields` with `planFieldEdit`. Ambiguous targets and overlapping writable fields are read-only. Edits enter the host draft for undo, review, and save. The focus and state reference packages demonstrate plugin-defined bindings. Commands and panels receive the public object summary.

API 2.0 manifest fields can use `binding: { kind: 'value', key, widget }`. The widget selects a sprite, translation key, script block, entity reference, color, image, or structured list. Use `scriptKind` for effect, trigger, or modifier editing, `entityKind` for the appropriate reference picker, and `format` for RGB, HSV, or hex. An image widget declares its destination and crop size, and can name a single-output image template. It needs `host.localFile.import` and `project.binary.draft.propose` for that destination. The texture and assignment edit share the host transaction.

Structured lists use `itemType` for scalar arrays or `columns` for object rows. Cell edits use the original assignment spans, preserving unedited columns, comments, and duplicate unknown fields. Object panels also support scoped project reads, image tools, staged proposals, and GUI previews while their object is selected. Use `host.capabilities()` to check available stable methods.

Package using the SDK and repository packer demonstrated in the reference packages below. Install and enable the resulting `.xiapack` in **Settings → Extensions**, then open a matching project and object. Check the toolbar, object menu, and panel on first use. Change its field, undo, redo, review, save, and reopen the source. Disable the extension to verify that its contributions disappear. Rebuild and bump your version before installing an update. Review the active project's file scope, Mod matching, and field diagnostics if an expected contribution is missing.

## Add a panel beside an existing file editor

Set `contributes.editors[].fileOpenMode` to `augment` and provide the supported `filePatterns` and `project.read` scope. A file-based panel without a `builtin` declaration uses the workspace aside slot. The host keeps the existing editor active. `client.editor.context()` supplies `file`, the interface `language`, and `projectLanguage`. File panels default to `documentDraft: null`. Read the current-project file through `client.project.readText(file)`. Use a `type="button"` control and a click handler for an RPC action. The sandbox blocks native form submissions, including their `submit` events.

An API 2.0 panel can attach to the text document selected in the host editor by declaring `persistence: { "profile": "hoi4.effective-text.v1" }` and granting `project.persistence.propose` with that profile for the file pattern. Use `fileKinds: ["country-history"]` to scope a panel to Country History. Bind the returned `documentDraft` using `client.editor.bindDocument()` and submit exact UTF-16 source edits. When the selected source is inherited, the panel reads that layer even if another open layer has the same relative path. The first accepted edit stages a project override. All bound panels follow the accepted document on edit, undo and redo. The user reviews and saves the override at the same relative path in the current project. [Country history example](../../examples/xiapack-md-country-history-politics/README.md)

A file-based panel can propose scoped changes with `project.draft.propose` and `draft.proposeText`. For a known file, use the exact file and fingerprint from the read. Include `documentId` and `revision` from `document` when present. The host presents its review and returns the outcome as `changed`, `committed`, and, when applicable, `cancelled`.

```js
const snapshot = await client.project.readText(file)
const { document } = snapshot
const result = await client.call('draft.proposeText', {
  file: snapshot.file,
  content: updatedContent,
  expectedFingerprint: snapshot.fingerprint,
  ...(document && { documentId: document.documentId, revision: document.revision }),
})
```

Use `profile: 'project.new-file.v1'` with scoped `project.persistence.propose` if the proposal must create a new file. For `.yml` writes, read the host's `targetLocale` using `client.projectLanguage.current()` and subscribe to `client.projectLanguage.onDidChange`. Prepare the name, path, and YAML header for that locale. Pass decoded text starting at the header. The host supplies the UTF-8 BOM and routes localisation writes to the configured write language. Distinct, exactly scoped filenames per locale make a concurrent language change fail authorization.

Changing the write language keeps a matching, mounted aside active in the same editor tab. Store unsubmitted inputs by `targetLocale` and localisation key in the panel, and restore them when the author returns to that language. Clear the submitted draft once the host reports `committed`.

## More author guides

- [Project tools, Wasm backends and preview evaluators](../../docs/guides/XIAPACK_BACKENDS.md)
- [Parsers and alternative editor implementations](../../docs/guides/XIAPACK_IMPLEMENTATIONS.md)
- [Controls, navigation and validation](../../docs/guides/XIAPACK_CONTROLS.md)
- [Saved worlds and bounded projections](./docs/saved-worlds.md)
