# Basic Fluent controls

For a sidebar and a main pane, call `installXiapackFluentTheme()` and put `data-xiapack-split` on their common container. Give the sidebar `data-xiapack-sidebar`. It stacks above the main pane in narrow frames. Toggle the sidebar's `hidden` attribute to release its space. Set `--xiapack-sidebar-width` and `--xiapack-sidebar-height` on the container to customize its size. Give the container a height when the panes scroll independently.

Import the optional `@xiadev/extension-sdk/fluent` entry in the panel's bundle. It registers the same button, checkbox, dropdown, option, listbox, text input and textarea components used by the host. The author kit bundles their runtime and dependency notices. Theme tokens follow the host in the iframe.

```js
import { installXiapackFluentTheme } from '@xiadev/extension-sdk/fluent'
const releaseTheme = installXiapackFluentTheme()
window.addEventListener('pagehide', releaseTheme, { once: true })
```

Use `<fluent-button type="button" appearance="primary">…</fluent-button>` for a primary action. Wrap dropdown options in `fluent-listbox`. Use `updateFluentDropdownOptions` and `fluentDropdownValue` for choices loaded asynchronously and give form fields an accessible name in both interface languages.

## Report validator findings

Declare a validator with a namespaced `id`, a `title` or `titleKey`, and scoped `filePatterns`. Provide matching `project.read` permissions. The host displays findings in Project Check and counts them in the top bar. For exact source marks and navigation, send the file and current document ID and revision returned by the host. A range uses UTF-16 offsets into the exact document text. Each request accepts up to 500 findings. Including `file` makes the report replace the validator's findings for that file. Send an empty array to clear those findings.

```js
await client.call('validator.report', {
  validatorId: 'dev.example.editor.validation',
  file: document.file,
  documentId: document.documentId,
  revision: document.revision,
  diagnostics: [{ severity: 'warning', code: 'review-value', message: 'Review this value.', range: { from: 12, to: 17 } }],
})
```

## Open a location in the host workspace

An API 2.0 view can open a standalone editor declared by the same package with `await client.editor.navigate({ editorId: "my.rules" })`. Reopening focuses its existing tab. Use `fileOpenMode: "standalone"` for a launcher that never claims a normal file open. For a visual editor that also opens from the project tree, declare `fileOpenMode: "replace"`, precise `filePatterns`, and a nonempty `launchFrom` list of related editor-section targets. A linked `replace` or `fallback` editor keeps its normal file precedence and also appears in the workspace plus menu. An explicit source request still opens the text editor. Supply translated `labels` and `summaries`. Each `launchFrom` slot requires an `editor-section` implementation in the same package. If that implementation's `augment` editor declares `fileKinds`, it must include the slot’s object kind. On compatible files, open the Extensions menu in the top bar for the related launcher and the project provider choices for that section. File panels in Mod-specific packages without vanilla support start disabled on game files within eligible projects. Users can enable a panel for the selected source layer of that file during the current project session. This leaves permissions and project preferences unchanged. When launched from a permitted source, read the relative path from `context.launchFile`. Subscribe with `client.editor.onLaunch(({ file }) => ...)` to follow subsequent launches of an existing tab. Route the shared UI entry point by `(await client.editor.context()).editorId`.

For a single file editor, set `singleDocument: true`, declare its file patterns, permissions and persistence profile. A direct file open already supplies the bound document. Only the initial unbound launcher chooses its document with `client.editor.openDocument(file)`. The bound tab replaces the chooser and subsequent launches focus it. Use `context.file` to distinguish the two views. Only the unbound visible chooser may bind a file. For an inherited source, keep the chooser read-only. To navigate to a line in a bound document, read its current snapshot and use its navigation handle.

### Built-in workspace editors

A visible editor extension with `project.read` can discover the current solution's editor IDs without opening any views. Check for `host.listWorkspaceEditors` in the host capabilities before using these methods.

```js
const editors = await client.editor.workspaceEditors()
const current = editors.find(editor => editor.active)
const snapshot = await client.project.readText("events/example.txt")
if (snapshot.workspaceHandle) {
  await client.editor.openWorkspace(snapshot.workspaceHandle)
}
```

The list contains only `editorId`, `domain`, and `active`. Request a workspace handle for a writable project text file covered by the extension's read grant. The host selects the built-in editor for the file and acknowledges the request before changing tabs. The handle belongs to the issuing frame and project. Reading the same file again replaces it. An open document must still match the accepted revision. A disk-only handle opens the file's current contents. This API grants no write access or controller references.

### Source and object navigation

A visible extension can use `client.editor.navigate` to open an exact source location or reveal the built-in object supplied by its panel. The host issues a navigation handle for the current project and extension instance.

```js
const snapshot = await client.project.readText("history/countries/USA - USA.txt")
if (snapshot.navigationHandle) {
  await client.editor.navigate({ handle: snapshot.navigationHandle, line: 12, column: 5 })
}
```

The source handle is available for an open project document with a current accepted version and a matching `project.read` grant. Lines and UTF-16 columns start at 1. A built-in focus or map panel can get a handle from `client.editor.context()` or its `builtin.contextChanged` event. Pass only the handle to reveal the provided object, including the exact occurrence of a focus with a repeated ID.

```js
const context = await client.editor.context()
if (context.navigationHandle) {
  await client.editor.navigate({ handle: context.navigationHandle })
}
```

The host confirms acceptance before switching the workspace. Read the current source or panel context again after its revision, project, or extension instance changes. `editor.openDocument(file)` continues to open the package's own file editor.

## Reference and validation

### Decision categories and Balance of Power

Check the `features` from `host.getCapabilities` before showing these controls. Declare `project.read` for the bound editor file and the decision paths you display. The host returns summaries and navigation handles for readable decisions in the bound document's resource scope.

```js
const { features } = await client.call('host.getCapabilities')
if (features.includes('hoi4.decisions.listCategory')) {
  const page = await client.hoi4.decisions.listCategory('my_bop_category')
  const next = page.nextCursor == null ? null :
    await client.hoi4.decisions.listCategory(page.id, page.nextCursor)
  const selected = page.decisions[0] ?? next?.decisions[0]
  if (selected?.navigationHandle) await client.editor.navigate({ handle: selected.navigationHandle })
}
```

Call `cancelCategory()` when a view closes or no longer needs its pending category query. When `hoi4.decisions.create` is advertised, call `client.hoi4.decisions.create({ categoryDefaults, decisionDefaults, companionEdits })` to open the host decision form. For a new category, supply its `id`, definition `file`, and `registrationFile` in `categoryDefaults`. To add to an existing category, supply its `categoryId` and file in `decisionDefaults`. Grants must cover `project.persistence.propose` with `hoi4.effective-text.v1` for the decision file and any new category registration. Grant `hoi4.localisation.propose` with path patterns for the final YML destinations. If any final target is outside its grant, the entire transaction is rejected.

Flush pending editor input before submitting `companionEdits`. Use the bound document's `documentId`, current `baseVersion`, and UTF-16 edits shaped as `{ from, to, insert }`. The document must grant `project.persistence.propose` for the editor's persistence profile. The host validates the version and stages the decision, category, localisation, and companion edits in one undoable draft. A cancelled form resolves with `{ created: false }`.

Set `editorSlot` on a `contributes.imageTemplates` entry to offer it in the built-in editor. The slot takes one output sized for a leader (`leader`, 156 × 210), advisor (`advisor`, 65 × 67), radio station (`radio`, 152 × 120 per frame), or flag (`flag`, 82 × 52). Radio accepts an optional second frame for the selected state. Each frame can use its own mask, decorations, and adjustments. Flag templates feed the built-in 82 × 52, 41 × 26, and 10 × 7 TGA outputs. `tools/compile-image-style.py` exports layers and masks from a PSD using `psd-tools`.

### Shared image picker and template editor

From a visible extension view, use `sdk.media.editImage({mode:"select"})` to let the user pick an image. It resolves to `{ selectionId, name, dataUrl, width, height }` or `null` on cancel. The returned identifier belongs to the same view instance and identifies its latest selection.

```js
const pick = await sdk.media.editImage({mode:"select"})
if (pick) {
  const image = await sdk.media.editImage({
    mode:"crop",
    selectionId: pick.selectionId,
    target: "flag",
    layers: { mask: { file: "assets/flag-mask.png" } },
  })
  if (image) document.querySelector("#preview").src = image.dataUrl
}
```

You can call `editImage({mode:"crop"})` directly and choose the photo inside the editor, or supply `{ file, source }` to start with a packaged or project image. Package assets use `source: "package"` by default. Each project source image or layer requires a matching `project.binary.read` grant. `layers` accepts optional `background`, `mask`, and `overlay` references of the same shape. Users can replace or clear individual layers in the editor. The editor uses the alpha channel of the mask and fits each layer to its destination. The background and overlay fill the canvas. The mask fits the photo slot.

For a custom canvas, use `target: "image"` with integer `width` and `height` from 1 to 2048. The defaults are 512 × 512. Named targets use their fixed dimensions and also accept an optional `styleId` using the calling package's local template ID or the full reference of a template active in the project. A radio result is one frame. The editor returns `{ name, dataUrl, width, height }` with PNG pixels, or `null` on cancel. The result can be previewed or submitted to `draft.proposeBinary` for a scoped review. Built-in editors handle game-format export through their existing save actions.

Extension views can call `sdk.media.openImageViewer(file)` for packaged assets, or pass `{ source: "project" }` with `project.binary.read` for a project file. `sdk.ui.showContextMenu(event, items)` opens the host menu from a visible extension view. Handle `sdk.ui.onContextMenuAction` or supply a declared extension `commandId` on an item. [Packable image style and SDK example](../../examples/xiapack-image-styles/README.md)

### Shared HOI4 script editor

Use `sdk.ui.mountScriptEditor(container, options)` to edit inline in a connected element of a file editor. Check `supportsEmbeddedScriptEditor` in `await sdk.editor.context()`. The SDK loads the host's CodeMirror control into the extension frame once. The same host services supply context-aware completions, hover explanations, diagnostics, block explanations and the Fluent editing menu.

```js
const context = await sdk.editor.context()
if (context.supportsEmbeddedScriptEditor) {
  const control = await sdk.ui.mountScriptEditor(container, {
    value: rule.condition,
    field: "available",
    label: fieldLabel,
    kind: "trigger",
    objectKind: "decision",
    objectId: rule.id,
    expand: context.supportsScriptEditor === true,
    fieldAi: context.supportsScriptFieldAi === true,
    onChange(value) { updateRuleDraft(value) },
  })
  // Use setValue when the draft is restored or changed outside the field.
  const unwatch = onRuleDraftRestored(value => control.setValue(value))
  onViewDisposed(() => { unwatch(); control.dispose() })
}
```

The control accepts `readOnly`, an optional `AbortSignal` to retire a pending or mounted control, and `onBlur` and `onError` callbacks. It exposes `getValue`, `setValue`, `focus`, `setReadOnly`, `setInvalid`, `isComposing` and `dispose`. `setValue` is silent. Apply `onChange` to the existing draft binding and use its normal input boundary when the host requests a save, undo or tab close. Use the field's original parent for layout and set `--xia-script-editor-height` there if it needs a fixed viewport. Both script editor interfaces require the same grants.

Set `expand: true` to include the Fluent expand button on an editable control. It opens the same host dialog as `sdk.ui.editScript`, passing the current text and selection. Apply updates the inline document and calls `onChange(value, { source: "dialog" })`. Typing reports `source: "input"`. The control checks its draft identity before accepting a dialog result and closes its dialog on disposal. `onError(error, { action })` identifies the failed action for local feedback.

#### Standalone script dialog

Check `context.supportsScriptEditor` on the result of `sdk.editor.context()`. From a visible file editor, call the host editor with the current script and its field context. The host uses the bound file and supplies the same syntax highlighting, context-aware completion, hover information, effect explanations for typed blocks, and editing menu as its built-in editors.

```js
const original = rule.condition
const edit = await sdk.ui.editScript({
  value: original,
  field: "available",
  label: "Availability",
  kind: "trigger",
  objectKind: "decision",
  objectId: rule.id,
  fieldAi: context.supportsScriptFieldAi === true,
})
if (edit && rule.condition === original) updateRuleDraft(edit.value)
```

The method requires `project.read` for the bound file and the `hoi4.script.completion`, `hoi4.source.inspect` and `hoi4.source.diagnostics` grants. Pass `field: "source", kind: "syntax"` for a full file, or use the appropriate `effect`, `trigger`, `modifier`, `ai_weight` or `scripted_localisation` kind for a field. Optional `startLine` and UTF-16 `selection` offsets refer to the supplied draft. The host accepts at most 2 MiB of UTF-8 text. Apply returns `{ value }` and cancel returns `null`. You can also close the dialog with an optional `AbortSignal`. Check that the draft and selected field are still current before applying the result through the editor's existing draft binding.

Set `fieldAi: true` only when `supportsScriptFieldAi` is available. This enables the host's field AI in the dialog for a writable file. It requires the editor's existing text-draft permission for the bound file and profile. The user runs and accepts AI edits in the host dialog. The SDK receives the replacement text when the user applies the dialog. The host's ordinary review and save flow applies to project writes.

For a read-only preview, import `highlightHoi4Script` from `@xiadev/extension-sdk/script` and use its markup inside a `.hoi4-script-preview` element. The host theme supplies the same token colors in the sandbox. [Packable BOP example](../../examples/xiapack-bop-editor/README.md)

The complete reference plugin is under `examples/xiapack-bop-editor/`. Its packaging script builds the UI, regenerates integrity hashes, and produces the local package.

The built-in editor examples contain complete command, panel, and field declarations. [Focus completion flag](../../examples/xiapack-focus-completion-flag/README.md), [TNO state GDP](../../examples/xiapack-tno-state-gdp-rules/README.md).

To add trigger, effect or modifier templates to the existing HOI4 completion list, declare `contributes.scriptCompletions` in the manifest. Each entry contains `id`, `kind`, `insertText`, and `aliases` keyed by HOI4 localisation locale. This declaration needs only `entrypoints: {}` and requests no permissions. See the [packable manifest-only example](../../examples/xiapack-script-completions/).

The [completion dictionary](../../examples/xiapack-completion-dictionary/) uses `replace: true` to change an existing host candidate by kind and case-insensitive ID. Default additions stay separate. Replacements preserve scope and search aliases. An absent target stays absent. If dictionaries compete, the lexicographically smallest package ID wins. Disabling the winner restores the next rule or base. Variable explanation recipes cannot replace candidates. An explicit `cursorOffset` counts UTF-16 code units in LF text and enables relative tab indentation. Without it the original literal is inserted with the caret at the end. Array expansion does not accept a fixed cursor offset.

An effect entry can add an `explanation` with a script command in `effect`, locale-keyed `text`, and one selector. Use `variable` for a literal variable reference, `variableArray: { name, start, end, labels? }` for a contiguous inclusive range, or `temporaryVariable` for a resolved scripted effect called with `yes` after a numeric temporary assignment. With a range, use `name^{index}` in `insertText` and optional `{index}` and `{label}` in aliases and explanations. Locale-keyed `labels` are optional arrays starting at `start`. Missing labels fall back to English and then to the script reference. Each expanded slot counts toward the existing 512-entry budget. Explanation text can interpolate `{value}`, `{signedValue}` and `{percentagePoints}` (numeric operand × 100). The editor uses the active draft. The AI definition lookup returns applicable author templates as `extensionRecipes`, with their required effect definitions. [Complete Red Dream example](../../examples/xiapack-mdard-script-language/README.md)

From the extracted Author Kit root, check the SDK and build the example with its locked dependencies.

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
node ./packages/xiapack-sdk/tools/verify-sdk-release.mjs --installed --author-kit .
if ($LASTEXITCODE -ne 0) { throw 'SDK verification failed.' }
node ./build-xiapack.mjs ./examples/xiapack-bop-editor
```


API 2.0 document bindings include `documentId`, `revision`, `ownerScope` and permissions. Input requests carry a unique `requestId` and exact source edits. `ownerScope` is supplied and checked by the host; a plugin cannot redirect a writable target. `document.changed` delivers only changed source ranges and affected object DTOs. Rendering a notification never sends another edit. Undo and redo share the native session history. Saving advances the baseline and preserves that history. No plugin model, preview acknowledgement, content checkpoint or private undo stack is uploaded or retained.

### Read-only text templates

Use `contributes.textTemplates` with the `hoi4.world.laws` slot to offer a selectable world-law preset. Package assets use UTF-8 with no NUL characters and may be up to 1 MiB. [Author guide](../../docs/guides/CUSTOMIZATION_SDK.zh-CN.md#只读文本模板)

The author validator checks individual declarations against `schemas/xiapack/runtime-limits.json`. The desktop checks the combined enabled set, including every contribution array, 2,048 expanded script completions and 64 validators. Existing excess packages are suspended individually in installation order. A private heartbeat and native CPU, memory and available graphics counters monitor isolated renderers. See the API 2.0 guide for activation, paging and recovery.

## Shared primitives

Use the package exports in both the host and an extension. The root exports
`findSourceNode`, `readSourceBlock` and `applyBlockSchemaEdits` for host-provided
Block Schema ranges. These functions do not read files or grant write authority.
Pass the edited text to the bound document through the normal review transaction.

| Public subpath under @xiadev/extension-sdk | Module |
| --- | --- |
| /document-binding | DocumentBinding |
| /document-edits | DocumentSourceEdits |
| /dropdown | FluentDropdownValue |
| /native-controls | FluentNativeControlBridge |
| /basic-controls | FluentBasicControls |
| /variable-list | VariableHeightList |
| /localisation-inline | LocalisationInline |
| /theme | ThemeBridge |
| /ui-controls | UiControlPrimitives |
| /command | CommandBridge |
| /automation | UiAutomationTarget |
| /rpc-policy | RpcPolicy |
| /image-template | ImageTemplateContract |
| /provider | ProviderBridge |

Import /basic-controls only in a DOM entry point. /dropdown and /native-controls are separate so pure value operations do not register components. Each export has a matching TypeScript declaration.
