# XiaYu Agent Custom Components and SDK Guide

## Installation and recovery

Each of the four package stores admits up to 256 installations and 1 GiB of files. A replacement in the same directory is charged once. A theme import uses a fresh asset key and needs room for both versions until publication. The host rejects excess work and leaves other packages in place. Settings reads 16 entries per page plus active owners or pinned selections needed by the current view.

On Windows, hold **F8** when launching or press it at the startup prompt. You can also pass `--safe-mode`. A manual session restores your selections after a clean exit. A previous interrupted session or recorded WebView2 failure keeps external extensions paused until you resolve it. Pressing F8 preserves that isolation.

The main window and Settings offer the same controls.

- **Review failures and logs** shows the failure, error code, window, active frames and recent actions. Choose **Open log folder** to inspect local records. Scan the QR code in QQ or choose **Copy group ID** and search for the group. Contact the Xia team there for help. The group details update automatically. The last saved version stays available offline.
- **Disable all external extensions and restart** disables installed plugins and external skills, restores the built-in theme and language, and turns off the pet. Installed files remain available. Mount external languages again from their original files.
- **Restart normally** loads your current selections. Address any known faulty package first. Both restart paths use the main window save review. Cancelling or failing to save leaves the switch uncommitted.

The default diagnostic directory is `%LOCALAPPDATA%\XiaAgent\diagnostics`. A custom storage root uses `local\XiaAgent\diagnostics` beneath that root. The process ID and start time link `shell-lifecycle.jsonl` to reports in `crash-reports`. Opening the directory does not upload logs.

For XIAPACK API 2.0. [Download the Author Kit from GitHub](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip).

This guide helps users and authors choose, build, install, update, and troubleshoot plugins, pets, Skills, themes, and language packs. Each component has its own entry files and permissions. Changing an archive extension does not convert one format into another.

For Mod-specific components, see [parent and submod declarations](#declare-mod-support). The Millennium Dawn and Red Dream examples cover plugins, ordinary Skills and Template Skills.

## 1 Choose a customization method

| Goal | Method | Available capabilities | Main limits |
| --- | --- | --- | --- |
| Add editors, file recognition, commands, diagnostics, or exports | XIAPACK plugin | Provide sandboxed UI and use authorized project services | No direct host-page, filesystem, Tauri, or arbitrary network access |
| Give the Agent professional knowledge and procedures | Ordinary Skill | Supply workflows, references, and data | Installation rejects scripts and executables |
| Guide generated text structure and style | Template Skill | Apply writing contracts by editor, field, language, and profile | Does not add editor functionality or change save permissions |
| Replace a desktop pet's character, animation, and default persona | Pet package | Provide atlases, animations, blinking, and declarative action rules | No executable scripts, system commands, or new project tools |
| Customize colors, backgrounds, icons, and presentations | Theme package | Use visual tokens, restricted stylesheets, and sandboxed scenes | Scene scripts cannot read projects or execute editor commands |
| Add a UI language | Language pack | Translate existing keys and declare direction and default HOI4 mapping | No new business logic or replacement of built-in language identities |

A release may provide separate packages for several purposes. For example, a character can have a pet package, theme, and ordinary Skill. Install and update each independently. A theme cannot obtain plugin permissions through a pet or Skill.

For personal colors and backgrounds, start with custom-theme saving and export in Appearance settings. Build the relevant distributable package when you need animation, scenes, or editor functionality.

## 2 Package formats and versions

| Type | Distribution | Entry and current format | Stable identity |
| --- | --- | --- | --- |
| XIAPACK | ZIP container with `.xiapack` extension | `manifest.json`, schema `xia.extension.package.v1` | `id`, plus a separate plugin SemVer `version` |
| Ordinary Skill | Folder or `.zip` | Root `SKILL.md` with YAML frontmatter | Frontmatter `name` |
| Template Skill | Skill folder or `.zip` | `SKILL.md` and `template.json`, schema `xia.agent.template_skill.v2` | Skill `name`, with a template name as well |
| Pet | ZIP container with `.xiadevpet` extension | `pet.json` with `schema` set to `xia-agent.pet-pack.v3` | `pet.json` `id` |
| Theme | ZIP container with `.xiadev-theme` extension | `manifest.json`, schema `xia-agent.theme-pack.v1` | `theme.id` and SemVer `theme.version` |
| Language | ZIP container with `.xiadev-language-pack` extension | `manifest.json` and `translations.json`, schema `xia-agent.language-pack.v1` | `language.id` |

The schema accepts 2.x. Use `apiVersion: "2.0"` for the current host. See the [plugin guide](XIAPACK_PLUGIN_SYSTEM.md) for grants, drafts, batch queries and lifecycle events.

| Component | What to declare | Format and examples |
| --- | --- | --- |
| Ordinary Skill | Match the directory to `name` in `SKILL.md`. `version` is optional and `host` may specify either bound. | [Installation, applicability, and enablement](agent-skill-system.md) |
| Template Skill | Place `template.json` beside `SKILL.md`. V2 requires `schema`, `name`, `applicability`, and `contract`. | [Template example](agent-skill-system.md#template-skill) · [v2 schema](../../packages/agent-contracts/schemas/template-skill.schema.json) |
| Desktop pet | V3 `pet.json` requires an author, package version, and both host bounds. Each animation names an atlas. Define at least `idle`. | [Atlases, hitboxes, and sounds](xiadevpet-package-format.md) · [v3 schema](../../apps/xia-agent-ui/src/pet/pet-behavior.schema.json) |
| Theme | V1 requires `theme.version` and five base color tokens. Optional `theme.host` takes both bounds. | [Tokens, fonts, and scenes](xiadev-theme-pack.md) · [Packable starter](../../examples/xiadev-theme/minimal/) |

`@xiadev/extension-sdk` is at version `2.0.2` with bundled TypeScript declarations. The SDK is MIT-licensed. The XiaYu Agent application remains closed source. Build with your local Author Kit. Public npm publication and sidecar execution are outside API 2.0. Sidecar is planned for 2.1 or later.

## 3 A common authoring workflow

1. Choose the component type and only the capabilities needed. A color change does not require project permissions.
2. Install a minimal version before adding assets, rules, and features. Keep package IDs or Skill names stable.
3. Prepare the correct root files. Plugins, pets, themes, and language packs put their entries at the ZIP root. Skill ZIPs may also contain one top-level directory matching `name`.
4. Include required resources and check case, paths, and actual formats. Exclude build caches, credentials, and personal projects.
5. Install through the matching Settings entry and enable or select the component. Installation alone does not always activate it, especially for new plugins.
6. Exercise the core operation, then test same-identity updates, switching or disabling, and removal. Failures should be understandable and should not alter unrelated content.
7. Document purpose, supported application versions, installation, permissions, asset sources, and tested scope. A valid archive is not functional acceptance.

### Environment for the complete examples

The examples below are independent and include every required source file. Use Windows PowerShell 5.1 or PowerShell 7 and save text as UTF-8 without BOM. Do not copy Markdown fence markers into files.

Select UTF-8 when saving in an editor. Windows PowerShell 5.1 defaults Out-File to UTF-16, while Set-Content -Encoding UTF8 adds a BOM. For generated text use [IO.File]::WriteAllText($path, $content, [Text.UTF8Encoding]::new($false)) instead.

Example paths are relative to the `xia-sdk-starter` working directory created below.

UI plugins require Node.js 24 and npm. Extract the complete XIAPACK Author Kit with its SDK client, schemas and packer.

Pet artwork generation uses an installed FFmpeg. The script uses Windows drawing APIs to create PNG and FFmpeg to encode WebP.

### Shared packer Pack-Component.ps1

Use the [packer](../../scripts/build/pack-component.ps1) bundled with the Author Kit. Open PowerShell in the extracted folder containing `build-xiapack.mjs`. These commands create a sibling directory for your work. Pick another name if it already exists.

```powershell
$xiapackKit = (Get-Location).Path
$packer = Join-Path $xiapackKit 'scripts\build\pack-component.ps1'
if (-not (Test-Path -LiteralPath $packer -PathType Leaf)) { throw 'Open the Author Kit root first.' }
$starter = New-Item -ItemType Directory -Path ..\xia-sdk-starter -ErrorAction Stop
Set-Location -LiteralPath $starter.FullName
```

Continue in the same PowerShell session. Static resources only need `$packer`. To validate manifests or bundle a UI, run this once.

```powershell
npm --prefix $xiapackKit ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
```

With `-Xiapack`, the packer writes `integrity.json` into `package/`. Keep the kit layout intact so it can check text templates against the SDK schema. Write the archive outside the package and use a fresh filename each time. The packer refuses to overwrite an existing file.

## 4 XIAPACK plugins

### Clausewitz Block Schema

- Declare `blockProjection: true` and `scriptFields` in `contributes.validators`. The same declarations can drive diagnostics, completion, hover, forms and source edits. Use `supportedScopes` and the optional `scopeContext` to check fields in their effective scope at save time.
- Call `project.projectBlocks({ file, content, validatorId, edits })` to plan UTF-16 edits on the current source. Address a key with its zero-based occurrence when it repeats. The planner supports scalar replacement, block editing, deletion and insertion. A block insertion can use `relativeTo` to specify a sibling anchor. Submit the returned edits through the bound document or draft transaction.
- A `scriptBlocks[].requires` rule can require a `field` or forbid one with `forbids`. Use arrays of keys to address nested members in either constraint or in `when`. Match a condition's value with `equals` and invert the condition with `not: true`. The host validates the full candidate text and rejects changes that introduce new diagnostics.
- For large files, use `readText(file, { sourceOnly: true })` for the source and version. Then use `selection` on `projectBlocks` to project blocks by their top-level key and a direct scalar field. Selected roots retain their original occurrence.
- Index declarative objects with `objectProviders[].indexDirectories`. Use `idScope: "file"` when IDs are unique only within one file. A custom indexed object with `scriptFields[].editor` declarations opens a full-page host form from global search. Grant `project.writeBuiltinEditorFields` to allow form edits.

### API 2.0 performance and troubleshooting

Keep `apiVersion: "2.0"`. Host scheduling applies to installed plugins. Rebuild with the updated author kit to use the client helpers in the [plugin guide](XIAPACK_PLUGIN_SYSTEM.md).

- Use `mountXiapackVirtualList` and `mountXiapackVirtualTree` for long views, `createXiapackPagedTable` for cursor pages and `createXiapackThumbnailObserver` for visible images.
- Bound work with `createXiapackTaskQueue`. Include the project, source revision and query in the key. Cancel obsolete reads on navigation. Refresh only affected objects and reuse an AST only when the receipt provides one.
- Current workspace limits are 4 running and 24 waiting ordinary calls per plugin ID and version, with 12 running and 96 waiting across the workspace. Native source work also has a shared limit of 6 and a per-plugin limit of 2. Individual services may impose lower limits. Retained hidden panes defer reads. Waiting expires after 25 seconds. Matching built-in parses can share work. Cancellation reaches the producer when the last reader leaves. Synchronous work keeps its slot until it exits.
- Ordinary calls replenish at 120 requests and roughly 32 MiB per second per plugin, with bursts of 240 requests and 64 MiB. Large image encoding has a separate allowance. Eight overloads at most one second apart trigger five seconds of cooldown. These are current scheduling settings. On `XIAPACK_RPC_BUSY` or `XIAPACK_RPC_COOLDOWN`, stop producing work and retry only reads still needed later. Split `XIAPACK_RPC_TOO_LARGE` requests. Never automatically replay writes.
- Open **Settings → Extensions → Plugin performance** for workspace request rates, queues, average duration, merges and rejections. Pause cancels eligible reads and suspends background tasks for that version in that workspace. Wait for resume after `XIAPACK_RPC_PAUSED`. Editing, saving and cleanup have reserved capacity. The host can still save accepted drafts.

### CPU, memory and automatic stops

On Windows, every plugin starts with automatic protection. **Settings → Extensions → Plugin performance** shows status, CPU and private memory. Native monitoring continues with Settings closed and evaluates each plugin version in each workspace separately.

- CPU is a share of total machine capacity. One saturated logical processor out of 16 accounts for about 6.25%. A dash indicates an unavailable reading, including the first CPU sample.
- Private memory measures Windows private committed bytes in MiB. It can differ from resident memory in Task Manager. Shared host services and GPU allocations are outside these counters.
- The host samples about once per second. The normal CPU limit is the greater of 25% of the machine and 95% of one logical processor. The private memory limit is one sixteenth of physical RAM, bounded to 512–4096 MiB. Either reading must stay above its limit for 15 seconds to stop the plugin.
- When system CPU or memory usage reaches 90%, a separate five-second rule applies to that resource. The CPU threshold is the greater of 10% of the machine and 75% of one logical processor. The memory threshold is half the normal limit. The plugin itself must also stay over the threshold. Recovery or missing samples reset the corresponding timer. Peaks and allocation failures can occur between samples.
- For exceptions, open **Details → Customize limits**. Blank or zero keeps that resource automatic. Custom limits default to three seconds. A duration of zero acts on the first excessive reading. Overrides are local to the machine and follow the plugin ID across upgrades. You can restore automatic protection at any time.

Keep heavy computation off the UI thread, process data in batches and dispose tasks and observers with the view. Plugins need no new permissions and cannot change the host's limits.

### Stopping and restarting a plugin

**Stop plugin** in Plugin performance closes all sandbox views for that plugin version in the selected workspace and cancels eligible requests and background tasks. Other workspaces, installation and grants are unchanged. Accepted drafts remain available. Input held only by the plugin can be lost.

On Windows, each plugin version gets its own site in each workspace. WebView2 can assign one or more renderers to that plugin. The host checks every frame in the selected process before delivering plugin code. If it cannot verify exclusive ownership, it blocks startup. Check the WebView2 runtime in that case. API 2.0 manifests and permissions stay unchanged.

The host stops a plugin on its third overload cooldown within one minute. Desktop monitoring starts before code delivery. The host probes every five seconds and stops the plugin after three consecutive missed replies. Hidden workspaces, retained inactive views and long host suspensions reset the count. Background tasks, commands and cross-plugin providers remain monitored in visible workspaces. Manual stop can run immediately.

Stop revokes access, checks process ownership again and uses native handles to end private renderers even during a synchronous loop. If ownership is unclear or shared, the host disconnects the plugin and reports an unconfirmed exit. Browser previews only detach views. Submit edits promptly since shutdown callbacks may never run.

Choose **Restart** to load mounted views with fresh instance identities and schedule that plugin's project tasks again. Completed commands are never replayed automatically.

An unresponsive plugin, repeated overload or a resource limit triggers a **Plugin error** dialog in the affected workspace. It identifies the plugin and the reason. Dismissing the dialog keeps the plugin temporarily disabled. Restart there or inspect the last readings and adjust limits in Plugin performance first. Installation and grants stay unchanged.

### Suitable uses

Plugins provide functional editors, commands, diagnostics, and exports. Reuse host file discovery, encoding, parsing, localisation, completion, drafts, and persistence rather than maintaining parallel implementations.

### Complete minimal example

This plugin handles only common/scripted_effects/minimal_sdk_demo.txt. It previews the file and contributes an Append demo comment command to the host topbar. The command adds a comment to the draft; the user saves through the host. Undo, redo, and restore update the preview. No project scanning or other file edits occur.

Create these files. The build generates extension.js and packaging generates integrity.json, so no placeholder hashes are required.

```text
comment-editor/
├─ src/
│  ├─ main.js
│  └─ i18n.js
└─ package/
   ├─ manifest.json
   ├─ integrity.json
   └─ ui/
      ├─ index.html
      ├─ extension.css
      └─ extension.js
```
#### comment-editor/package/manifest.json

```json
{
  "schema": "xia.extension.package.v1",
  "id": "dev.example.minimal-comment",
  "name": "Minimal Comment Editor",
  "version": "1.0.0",
  "publisher": "example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": { "minVersion": "0.2.0", "maxVersionExclusive": "0.3.0" },
  "games": ["hoi4"],
  "entrypoints": { "ui": "ui/index.html" },
  "permissions": [
    { "capability": "project.read", "patterns": ["common/scripted_effects/minimal_sdk_demo.txt"] },
    {
      "capability": "project.persistence.propose",
      "patterns": ["common/scripted_effects/minimal_sdk_demo.txt"],
      "profiles": ["hoi4.effective-text.v1"]
    }
  ],
  "contributes": {
    "editors": [{
      "id": "dev.example.minimal-comment.editor",
      "title": "Minimal Comment Editor",
      "filePatterns": ["common/scripted_effects/minimal_sdk_demo.txt"],
      "fileOpenMode": "replace",
      "priority": 100,
      "ui": "ui/index.html",
      "persistence": { "profile": "hoi4.effective-text.v1" }
    }],
    "commands": [{
      "id": "dev.example.minimal-comment.append",
      "title": "Append demo comment",
      "editor": "dev.example.minimal-comment.editor"
    }]
  }
}
```

The host range declares this example for 0.2.x only. Verify interfaces before expanding it. Permissions, editor matching, and persistence target the same isolated test file.

#### comment-editor/package/ui/index.html

```html
<main>
  <h1 data-title></h1>
  <p data-file></p>
  <p data-status role="status" aria-live="polite"></p>
  <pre data-content tabindex="0"></pre>
</main>
```

The host injects extension.css and extension.js from the entry directory. No remote scripts or extra script tags are required. Editor actions belong to the host topbar; this content area only previews the file.

#### comment-editor/package/ui/extension.css

```css
:root { color-scheme: light dark; font: 14px/1.5 "Segoe UI", sans-serif; }
body { margin: 0; background: Canvas; color: CanvasText; }
main { padding: 20px; }
h1 { margin: 0 0 12px; font-size: 20px; }
[data-file] { overflow-wrap: anywhere; }
[data-status] { min-height: 1.5em; }
[data-status][data-error="true"] { color: #c42b1c; }
pre { padding: 12px; border: 1px solid GrayText; border-radius: 6px; white-space: pre-wrap; overflow-wrap: anywhere; }
pre:focus-visible { outline: 2px solid Highlight; outline-offset: 3px; }
```
#### comment-editor/src/i18n.js

```js
const resources = {
  "zh-CN": {
    title: "最小注释编辑器", content: "当前文件内容",
    clean: "内容与已保存版本一致", dirty: "草稿已修改，请使用宿主顶栏保存",
    pending: "等待宿主确认草稿", failed: "操作失败："
  },
  "en-US": {
    title: "Minimal Comment Editor", content: "Current file content",
    clean: "Content matches the saved version", dirty: "Draft changed; save from the host topbar",
    pending: "Waiting for host draft confirmation", failed: "Operation failed: "
  }
};
export function translator(locale) {
  const values = resources[locale] || resources["en-US"];
  return key => values[key] || key;
}
```
#### comment-editor/src/main.js

```js
import { createXiapackRpcClient } from "@xiadev/extension-sdk";
import { translator } from "./i18n.js";

const client = createXiapackRpcClient();
const title = document.querySelector("[data-title]");
const fileLabel = document.querySelector("[data-file]");
const status = document.querySelector("[data-status]");
const content = document.querySelector("[data-content]");
const expectedFile = "common/scripted_effects/minimal_sdk_demo.txt";
let t = translator("en-US"), text = "", binding, documentState;
let disposed = false, busy = false;
const releases = [];

function show(value) {
  text = value;
  content.textContent = value;
}
function showState(state) {
  documentState = state;
  if (state.viewFault || state.projectionFault) return;
  status.dataset.error = "false";
  status.textContent = t(state.pending || state.unpublished ? "pending" : state.dirty ? "dirty" : "clean");
}
function fail(error) {
  if (disposed) return;
  status.dataset.error = "true";
  status.textContent = t("failed") + String(error?.message || error);
}
async function refresh() {
  const context = await client.editor.context();
  if (disposed) return;
  if (context.file !== expectedFile || context.documentDraft?.documentId == null) {
    throw Error("XIAPACK_DOCUMENT_CONTEXT_MISMATCH");
  }
  t = translator(context.language);
  title.textContent = t("title");
  content.setAttribute("aria-label", t("content"));
  fileLabel.textContent = context.file;
  if (binding) {
    showState(documentState);
    return;
  }
  show(context.documentDraft.content);
  binding = client.editor.bindDocument({
    document: context.documentDraft,
    onState: showState,
    onFlush: () => true,
    onReset: () => show(text),
    onChanged(change, { publishSource }) {
      publishSource(() => show(binding.applySourceChanges(text, change)));
    },
    onError: fail,
  });
}
async function appendComment() {
  if (busy || disposed) return;
  busy = true;
  try {
    if (!binding) await refresh();
    if (disposed) return;
    const eol = text.includes("\r\n") ? "\r\n" : "\n";
    const separator = !text || /[\r\n]$/.test(text) ? "" : eol;
    const next = text + separator + "# minimal-sdk-marker" + eol;
    const before = text;
    show(next);
    try {
      await binding.updateSource(before, next);
    } catch (error) {
      binding.dispose();
      binding = undefined;
      if (!disposed) await refresh();
      throw error;
    }
  } finally {
    busy = false;
  }
}
const commandId = "dev.example.minimal-comment.append";
if (client.role === "command") {
  client.commands.register(commandId, () => ({ appendComment: true }));
} else {
  releases.push(client.on("command.result", ({ commandId: completed, result }) => {
    if (completed === commandId && result?.appendComment) void appendComment().catch(fail);
  }));
  releases.push(client.projectLanguage.onDidChange(() => { void refresh().catch(fail); }));
  void refresh().catch(fail);
}
window.addEventListener("pagehide", () => {
  disposed = true;
  binding?.dispose();
  releases.forEach(release => release());
  client.dispose();
}, { once: true });
```

The append command delivers its result to the editor for the open file. The editor submits the change through `updateSource` and the binding displays the accepted revision. This example has a read-only source preview and submits each action immediately, so `onFlush` returns `true`. An editor with buffered fields should submit valid input there or return `false` and restore the accepted value in `onReset`. A topbar save delivers the new saved state to `onState`. Use Undo and Redo on the topbar to check the preview.

### Author and package

1. Save the five handwritten files at their specified paths. Keep source and build tools outside `package/`.
2. Run the commands below from the working directory. The first command validates the manifest and writes `extension.js` and dependency notices into `package/`. The second command archives `package/` as `.xiapack`.

```powershell
node (Join-Path $xiapackKit 'build-xiapack.mjs') .\comment-editor
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
powershell -NoProfile -File $packer -Source .\comment-editor\package -Output .\dist\minimal-comment-1.0.0.xiapack -Xiapack
if ($LASTEXITCODE -ne 0) { throw 'Plugin packaging failed.' }
```

### Install and verify

1. Install dist\minimal-comment-1.0.0.xiapack in Settings → Extensions, inspect permissions, and enable it. Unsigned is expected for this example.
2. Open an isolated test Mod and create common/scripted_effects/minimal_sdk_demo.txt containing one line: # Minimal SDK test. Do not use a production Mod for the first exercise.
3. Open that file from the tree. Check the title and initial text, run Append demo comment from the host topbar, and check the added # minimal-sdk-marker and dirty status.
4. Undo and redo from the host, then save, inspect the diff, and confirm. Close and reopen; the marker should remain.
5. Canceling a save should retain the draft. External changes must be handled by the host conflict flow rather than silently overwritten.

### Update and troubleshoot

Keep package, editor, and command IDs unchanged. Set version to 1.0.1 and optionally change the marker to # minimal-sdk-marker-v2. Rebuild and package with output dist\minimal-comment-1.0.1.xiapack, then use Update on the existing extension. Unchanged permissions retain enablement; changed permissions or scope require confirmation.

```powershell
node (Join-Path $xiapackKit 'build-xiapack.mjs') .\comment-editor
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
powershell -NoProfile -File $packer -Source .\comment-editor\package -Output .\dist\minimal-comment-1.0.1.xiapack -Xiapack
if ($LASTEXITCODE -ne 0) { throw 'Plugin update packaging failed.' }
```

- If the SDK or esbuild is missing, check that `$xiapackKit` points to the extracted Author Kit and run `npm --prefix $xiapackKit ci`.
- Integrity error: repackage after every release-file change; do not reuse old hashes.
- File not claimed: check enablement, game and host version, exact relative path, and other higher-priority plugins.
- Blank page: check index.html, extension.js, iife output, and host loading errors.
- Command missing: activate the matching file tab and compare the command's editor reference with its editor ID.
- Draft not confirmed: stop appending and reopen to inspect the host draft and diagnostics. A timeout is not a successful save.

### SDK lifecycle and boundaries

Create the client only in a host-created sandbox, where instance identity is injected. Use editor.context for the current canonical draft and editor.bindDocument for publication, dirty state and guarded restoration. Use editor.openDocument to open another matching file through the host. Read persistence.onReceipt for save results. Use persistence.requestSave only when deliberately requesting the same host save flow. Dispose listeners and the client on teardown.

Background tasks additionally declare entrypoints.worker, contributes.backgroundTasks, and activation events. They run in scheduled hidden sandboxes, not independent system processes or computation threads. Use host Rust Providers and paged services for bulk parsing.

Install and enable each dependency in Extensions. API 2.0 uses `dependsOn` to declare package IDs and version ranges. The host checks installed versions and enablement. Resolve unsaved work before disabling or removing a plugin, then check that its contributions, tasks, and subscriptions exit. Distribute a local archive and its provenance so users can verify integrity and any optional signature.

### Ribbon groups

API 2.0 editor commands can set `contributes.commands[].ribbonGroup` to `home`, `text`, `code` or `editor` (default). Built-in object commands must include `topbar` in `builtin.placements`. Plugin editor commands retain their editor binding. Workbench placements and context-menu-only commands cannot set this field. The same editor, object, file and permission checks apply.

To register a separate group use `"ribbonGroup": {"id": "checks", "labels": {"zh-CN": "审查", "en-US": "Review"}}`. Provide bilingual `labels` on the command as well. Group IDs use 1–64 ASCII letters, digits, hyphens or underscores. Within one package, reuse the same ID and labels to group commands. IDs are isolated between packages. The host removes the group when its last matching command leaves.

### Ribbon symbols

Declare symbols under `contributes.textSymbols` to add entries to **More symbols**. Replace `dev.example.punctuation` with your package ID and give each entry a unique ID. A symbols-only package requires no entry point or permissions. The host edits the draft and records undo history without sending the selection to the plugin.

Use `localisation`, `script` or both in `scopes`. A single literal replaces the selection. With `closingText`, the two literals surround the selection or put the caret between them. Each literal must be 1 to 128 characters of single-line text with at least one non-whitespace character. Limits are 32 symbols per package and 128 across all active packages.

```json
{
  "contributes": {
    "textSymbols": [
      {
        "id": "dev.example.punctuation.arrow",
        "labels": { "zh-CN": "箭头", "en-US": "Arrow" },
        "scopes": ["localisation", "script"],
        "insertText": "→"
      },
      {
        "id": "dev.example.punctuation.quote",
        "labels": { "zh-CN": "引号", "en-US": "Quotes" },
        "scopes": ["localisation"],
        "insertText": "«",
        "closingText": "»"
      }
    ]
  }
}
```

### Script-completion-only plugin

A manifest-only plugin can contribute custom trigger and effect templates to the existing HOI4 script search. This example requires PowerShell for packaging. Set `entrypoints` to `{}` and leave permissions absent.

Create `script-completions/package/manifest.json` and save the following complete file as UTF-8.

```json
{
  "schema": "xia.extension.package.v1",
  "id": "dev.example.hoi4-script-completions",
  "name": "HOI4 Script Completion Examples",
  "version": "1.0.0",
  "publisher": "example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": {
    "minVersion": "0.2.0",
    "maxVersionExclusive": "1.0.0"
  },
  "games": ["hoi4"],
  "entrypoints": {},
  "contributes": {
    "scriptCompletions": [
      {
        "id": "dev.example.hoi4-script-completions.date-range",
        "kind": "trigger",
        "insertText": "AND = {\n    date > 1937.1.1\n    date < 1939.1.1\n}",
        "aliases": {
          "l_english": ["date_range", "between_dates"],
          "l_simp_chinese": ["日期范围", "在两个日期之间"]
        }
      },
      {
        "id": "dev.example.hoi4-script-completions.extra-research-slot",
        "kind": "effect",
        "insertText": "add_research_slot = 1",
        "aliases": {
          "l_english": ["extra_research_slot", "grant_research_slot"],
          "l_simp_chinese": ["额外科研槽", "增加研究槽"]
        }
      }
    ]
  }
}
```

Package it from the working directory. The shared packer computes the SHA-256 for `manifest.json` and writes `integrity.json` into the package source.

```powershell
powershell -NoProfile -File $packer -Source .\script-completions\package -Output .\dist\hoi4-script-completions-1.0.0.xiapack -Xiapack
```

1. In **Settings → Extensions**, install the local package and enable **HOI4 Script Completion Examples**.
2. In a HOI4 test project, open a focus. Place the caret on an empty line in its `available` condition editor. In the existing code search, select English and search for `date_range`. Select Simplified Chinese and search for `日期范围` to find the same template. Choosing the result inserts the complete `AND` block. The two comparisons check strictly after 1 January 1937 and strictly before 1 January 1939.
3. Repeat in the `completion_reward` effect editor with `extra_research_slot` or `额外科研槽` in the corresponding language. Choosing the result inserts `add_research_slot = 1`. When using completion while typing, use an alias for the current project display language.
4. Disable the plugin and repeat the query to check that its templates disappear.

Each `id` is unique within its plugin. Use `trigger` in condition positions and `effect` in effect positions. Supply complete Clausewitz text in `insertText`, with `\n` for each line break in JSON. Use HOI4 localisation codes for `aliases`. Completion uses aliases for the chosen search language.

Use `modifier` for ordinary modifiers. Additions remain distinct by default. Set `"replace": true` with the same kind and ID to change an existing host candidate while retaining its scope and original search terms. A missing target stays absent. The first localized alias supplies the description. The smallest package ID in lexical order wins a conflict. Disabling it restores the next rule or original. An explicit `cursorOffset` counts UTF-16 units from zero in LF text and enables relative tab indentation. Omit it for literal insertion with the caret at the end. Variable explanation recipes cannot replace candidates. Array expansion does not accept a fixed offset. See the [packable dictionary](../../examples/xiapack-completion-dictionary/).

To update, keep the package `id`, bump `version` to `1.0.1`, edit an alias or snippet, and rerun the command with a new output filename. Use **Update** on the installed extension, then check the new completion. If installation fails, check the archive root for both JSON files and repack after editing the manifest. If a suggestion is missing, check that the extension is enabled, the search language matches its alias, and the caret is at the start of a statement in a corresponding script field.

### Add explanations and configurable array ranges

An `effect` completion can declare `explanation` with an effect command and locale-keyed `text`. Choose one selector. `variable` matches an exact reference. `variableArray` covers an inclusive range, for example `{ "name": "party_pop_array", "start": 4, "end": 9 }`. Use `party_pop_array^{index}` in `insertText` and put `{index}` and `{label}` where needed in aliases and explanation text. Optional locale-keyed `labels` list names in index order, with the first name at `start`. Missing names fall back to English and then to the script reference. The 512-entry package budget counts each expanded slot. `temporaryVariable` reads a known temporary value written earlier in the draft for a resolved scripted effect called with `yes`.

The editor substitutes `{value}`, `{signedValue}`, and `{percentagePoints}` using the draft operand. The same package supplies completions, code explanations and `extensionRecipes` in `xia_hoi4_lookup_script_definitions`. See the [complete Red Dream example and packaging instructions](../../examples/xiapack-mdard-script-language/README.md).

## 5 Ordinary Skills

### Complete minimal example

This read-only README review Skill needs no scripts or supporting files.

```text
skills/
└─ demo-readme-review/
   └─ SKILL.md
```
#### skills/demo-readme-review/SKILL.md

```md
---
name: demo-readme-review
description: Use when reviewing a README for clarity and completeness without changing files.
version: "1.0.0"
host:
  minVersion: "0.2.2"
---

# README review

1. Prefer the README text supplied by the user. If none was supplied, read the current project's README.
2. Check whether it explains the purpose, prerequisites, installation, and first successful action.
3. Report exactly three actionable findings, ordered by their effect on a new reader.
4. For each finding, identify the unclear part and suggest a concrete replacement or addition.
5. Do not edit files, run builds, install software, or claim to have tested instructions.
```

Match the directory to `name`. Use lowercase letters and digits in segments separated by single hyphens, up to 64 characters. `description` is required and allows up to 1024 characters. The example supplies an optional Skill version and an inclusive host minimum. A host range can also supply only `maxVersionExclusive` or both bounds. Bounds follow SemVer ordering.

### Author and package

1. Create the directory and save `SKILL.md`. Add supporting Markdown, JSON, PDF, or images under `references/` or `assets/` as needed.
2. Install the folder directly, or create the distributable ZIP from the working directory:

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-readme-review -Output .\dist\demo-readme-review-1.zip
if ($LASTEXITCODE -ne 0) { throw 'Skill packaging failed.' }
```

SKILL.md appears directly at the ZIP root. This packer does not add skills/ or another outer directory.

### Install and verify

1. Install the folder or dist\demo-readme-review-1.zip under Settings → Skills and check the installed name.
2. In an open project's AI workspace, send this request and README text:

```text
Use $demo-readme-review to review the following README. Report three improvements without changing files:
Demo project
This project processes files.
Run it to start.
```

3. Check for exactly three actionable findings addressing purpose, installation, or first use and confirm no file changes. Model requests use the reader's own configured provider.

### Update and troubleshoot

Keep the directory and `name`, revise the instructions, increment the example’s `version` to `1.0.1`, and use Update on the installed Skill to import the new ZIP. A project can inherit the global enablement setting or explicitly enable or disable the Skill. Host compatibility, `games`, and `modSupport` also determine availability.

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-readme-review -Output .\dist\demo-readme-review-2.zip
if ($LASTEXITCODE -ne 0) { throw 'Skill update packaging failed.' }
```

- Missing entry: check exact SKILL.md case, both frontmatter delimiters, UTF-8, matching name, and ZIP root.
- Name already installed: use Update rather than duplicating or renaming the update.
- Workflow not selected: explicitly name $demo-readme-review and check task matching and installed state.
- No new button: expected; Skills provide Agent procedures, not UI commands.

Installed Skills live under `%LOCALAPPDATA%\XiaAgent\agent-skills\<name>`. Folder and ZIP installation both return `SKILL_FILE_TYPE_DENIED` for files such as `.ps1`, `.py`, `.sh`, `.js`, or `.exe`. Document project-supplied commands in the instructions. If an installed package becomes invalid, use its Settings entry to update it with a valid package of the same name. [Installation and troubleshooting](agent-skill-system.md)

## 6 Template Skills

Templates share ordinary Skill file admission, game and Mod applicability, and enablement. `locales` and the plugin, editor, field, and profile selectors under `applicability` must match together. Use an editor ID such as `hoi4.spirit` with a field path such as `/desc` to narrow the scope. `contract.variants` supplies field-specific guidance and examples. `template.json` allows 64 KiB. The whole package allows 32 files totaling 256 KiB. [Full example and field limits](agent-skill-system.md#template-skill)

A Template Skill requires both SKILL.md and template.json. This example creates a short description with Background and Effect sections. Wildcard applicability prevents the first test from being excluded by field filters.

```text
skills/
└─ demo-description/
   ├─ SKILL.md
   └─ template.json
```

### Complete files

#### skills/demo-description/SKILL.md

```md
---
name: demo-description
description: Use when drafting a short description under an explicitly selected writing template.
---

# Short description

Use the supplied facts only. Follow the active template's sections and length.
Do not invent dates, characters, effects, or gameplay outcomes.
Return the requested draft text for review; do not save project files.
```
#### skills/demo-description/template.json

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "demo-description",
  "priority": 10,
  "locales": [
    "*"
  ],
  "applicability": {
    "editors": [
      "*"
    ],
    "fields": [
      "*"
    ],
    "profiles": [
      "*"
    ]
  },
  "contract": {
    "tone": [
      "concise",
      "restrained"
    ],
    "perspective": "third_person",
    "maxChars": 200,
    "requiredSections": [
      "Background",
      "Effect"
    ],
    "forbiddenTerms": [
      "invincible"
    ]
  }
}
```

### Author and package

Save both files and run:

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-description -Output .\dist\demo-description-1.zip
if ($LASTEXITCODE -ne 0) { throw 'Template Skill packaging failed.' }
```

Both files must appear at the ZIP root. template.json alone is insufficient.

### Install and verify

1. Install the ZIP under Settings → Skills, confirm valid template recognition, and select or bind it in an isolated project.
2. Open an object with description generation and request a description using only these facts: The factory completed equipment maintenance and resumed production. Do not add facts.
3. Check Background and Effect sections, the 200-character limit, absence of the forbidden term, and factual accuracy. Review the draft without requiring automatic Mod writes.
4. Narrow editor, field, language, and profile applicability before production use so other generation tasks are unaffected.

### Update and troubleshoot

Keep directory, Skill name, and template name aligned. Change maxChars to 120, package as demo-description-2.zip, update the original, and check the new limit. Confirm any binding retains the same name.

```powershell
powershell -NoProfile -File $packer -Source .\skills\demo-description -Output .\dist\demo-description-2.zip
if ($LASTEXITCODE -ne 0) { throw 'Template update packaging failed.' }
```

- Recognized as ordinary: check for missing sibling template.json.
- Invalid template: check v2 schema, valid JSON, nonempty name, object contract, and the 64 KiB limit.
- Valid but unselected: inspect binding, language, editor, field, profile, and Mod declaration without creating duplicate names.
- Selected but noncompliant output: confirm the actual generation used the template, refine or regenerate, and review manually. Model compliance is not a hard guarantee.

Bindings do not write templates into Mods or bypass Mod mismatches. Unbind and remove the entry when no longer needed.

## 7 Pet packages

Each animation selects its `atlas`, `row`, and `frames`. Use `triggers` to connect a click, timer, or work event to an animation, speech, sound, or state change. Declare regions in `hitboxes`, state in `stateVars`, and sound IDs in `audio` and `soundPools`. Package the referenced artwork and audio with the manifest and optional `soul.md`. Users control character sound and reduced motion. [Complete pet with two atlases, hitboxes, and audio](xiadevpet-package-format.md)

### Complete minimal example

This example generates a round test character to exercise atlases, playback, and installation. Replace the artwork later for a finished character. No image downloads are needed.

```text
pet/
├─ Make-Atlas.ps1
├─ atlas-source.png
└─ package/
   ├─ pet.json
   ├─ atlases/
   │  └─ spritesheet.webp
   └─ soul.md
```

The script produces a working PNG and the distributable atlas `atlases/spritesheet.webp`. Package the contents of `package/`. This example draws sixteen gaze directions on its main atlas.

#### pet/package/pet.json

```json
{
  "schema": "xia-agent.pet-pack.v3",
  "id": "demo-blue-dot",
  "version": "1.0.0",
  "author": "Demo Studio",
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "1.0.0" },
  "displayName": "Demo Blue Dot",
  "description": "A generated starter pet for package verification.",
  "renderer": "spritesheet",
  "atlases": {
    "main": { "path": "atlases/spritesheet.webp", "cellWidth": 192, "cellHeight": 208, "columns": 8, "rows": 11 }
  },
  "lookDirections": { "atlas": "main", "startRow": 9 },
  "animations": {
    "idle": { "atlas": "main", "row": 0, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "runningRight": { "atlas": "main", "row": 1, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "runningLeft": { "atlas": "main", "row": 2, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "waving": { "atlas": "main", "row": 3, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "jumping": { "atlas": "main", "row": 4, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "failed": { "atlas": "main", "row": 5, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "waiting": { "atlas": "main", "row": 6, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "running": { "atlas": "main", "row": 7, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] },
    "reviewing": { "atlas": "main", "row": 8, "frames": [0,1,2,3,4,5,6,7], "durations": [120,120,120,120,120,120,120,120] }
  }
}
```
#### pet/package/soul.md

```md
# Demo Blue Dot

Be friendly and concise. Describe only work that actually happened.
This persona does not grant tools or permission to modify files.
```
#### pet/Make-Atlas.ps1

```powershell
param([Parameter(Mandatory = $true)][string]$Ffmpeg)
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Drawing
$encoder = (Resolve-Path -LiteralPath $Ffmpeg).Path
$package = Join-Path $PSScriptRoot 'package'
[IO.Directory]::CreateDirectory($package) | Out-Null
$png = Join-Path $PSScriptRoot 'atlas-source.png'
$atlasDir = Join-Path $package 'atlases'
[IO.Directory]::CreateDirectory($atlasDir) | Out-Null
$webp = Join-Path $atlasDir 'spritesheet.webp'
$bitmap = [Drawing.Bitmap]::new(1536, 2288, [Drawing.Imaging.PixelFormat]::Format32bppArgb)
$graphics = [Drawing.Graphics]::FromImage($bitmap)
$white = [Drawing.SolidBrush]::new([Drawing.Color]::White)
$dark = [Drawing.SolidBrush]::new([Drawing.Color]::FromArgb(255, 30, 41, 59))
$pen = [Drawing.Pen]::new([Drawing.Color]::FromArgb(255, 30, 41, 59), 3)
$colors = @('#5AA9FF','#43B5E5','#6F9FFF','#8DABFF','#51C4D3','#A5AFC0','#7DAED9','#4DAFBD','#879AE8','#5AA9FF','#5AA9FF')
try {
  $graphics.Clear([Drawing.Color]::Transparent)
  $graphics.SmoothingMode = [Drawing.Drawing2D.SmoothingMode]::AntiAlias
  for ($row = 0; $row -lt 11; $row++) {
    $body = [Drawing.SolidBrush]::new([Drawing.ColorTranslator]::FromHtml($colors[$row]))
    try {
      for ($column = 0; $column -lt 8; $column++) {
        $x = $column * 192
        $bob = if ($row -ge 9) { 0 } else { [Math]::Sin($column * [Math]::PI / 4) * 4 }
        $y = $row * 208 + $bob
        $angle = (($row - 9) * 8 + $column) * [Math]::PI / 8
        $dx = if ($row -ge 9) { [Math]::Cos($angle) * 3 } else { 0 }
        $dy = if ($row -ge 9) { [Math]::Sin($angle) * 3 } else { 0 }
        $graphics.FillEllipse($body, [single]($x+38), [single]($y+42), 116, 116)
        foreach ($eyeX in @(69, 111)) {
          $graphics.FillEllipse($white, [single]($x+$eyeX-9), [single]($y+77), 18, 24)
          $graphics.FillEllipse($dark, [single]($x+$eyeX-4+$dx), [single]($y+85+$dy), 8, 12)
        }
        $graphics.DrawArc($pen, [single]($x+77), [single]($y+103), 38, 25, 15, 150)
      }
    } finally { $body.Dispose() }
  }
  $bitmap.Save($png, [Drawing.Imaging.ImageFormat]::Png)
} finally {
  $pen.Dispose(); $dark.Dispose(); $white.Dispose(); $graphics.Dispose(); $bitmap.Dispose()
}
& $encoder -v error -nostdin -y -i $png -c:v libwebp -lossless 1 -compression_level 6 $webp
if ($LASTEXITCODE -ne 0 -or -not (Test-Path -LiteralPath $webp)) { throw 'WebP encoding failed.' }
Get-Item -LiteralPath $webp | Select-Object FullName, Length
```

### Author and package

1. Save the three handwritten files. It is expected that WebP does not exist before generation.
2. Supply the real FFmpeg path, generate the atlas, and package:

```powershell
$ffmpeg = (Get-Command ffmpeg -CommandType Application -ErrorAction Stop).Source
powershell -NoProfile -ExecutionPolicy Bypass -File .\pet\Make-Atlas.ps1 -Ffmpeg $ffmpeg
if ($LASTEXITCODE -ne 0) { throw 'Pet image generation failed.' }
powershell -NoProfile -File $packer -Source .\pet\package -Output .\dist\demo-blue-dot-1.xiadevpet
if ($LASTEXITCODE -ne 0) { throw 'Pet packaging failed.' }
```

This example uses a transparent 1536 × 2288 WebP with 192 × 208 cells. Its first nine rows hold animations and the last two hold sixteen gaze directions. For your own artwork, declare the path and grid for each PNG or WebP atlas. Only `idle` is required.

### Install and verify

1. Import dist\demo-blue-dot-1.xiadevpet under Settings → Desktop pet → Import pet package and select Demo Blue Dot.
2. Check the character and frame motion, left and right movement, activity states, and gaze. There is no independent blink animation.
3. Switch to a built-in pet and back. Reduced motion remains a user preference rather than missing package data.

### Update and troubleshoot

Keep `id` and update `version` to `1.0.1`. Change the generator colors and regenerate the atlas. Package as `demo-blue-dot-2.xiadevpet` and import it again. Settings shows the new version and the pet uses the replacement artwork.

```powershell
$ffmpeg = (Get-Command ffmpeg -CommandType Application -ErrorAction Stop).Source
powershell -NoProfile -ExecutionPolicy Bypass -File .\pet\Make-Atlas.ps1 -Ffmpeg $ffmpeg
if ($LASTEXITCODE -ne 0) { throw 'Pet image generation failed.' }
powershell -NoProfile -File $packer -Source .\pet\package -Output .\dist\demo-blue-dot-2.xiadevpet
if ($LASTEXITCODE -ne 0) { throw 'Pet update packaging failed.' }
```

- FFmpeg missing: provide the executable path, not its directory. For encoding failures, inspect whether libwebp is available.
- System.Drawing unavailable: this generator targets Windows PowerShell or PowerShell 7 on Windows with that drawing library.
- For a grid error, compare image width with columns × cell width and image height with rows × cell height. Each axis allows up to 4096 pixels.
- For an undeclared file, check the contents of `pet/package`. Put declared atlas files in `atlases/` and declared audio in `audio/`.
- For decoding errors, check that the file encoding matches its PNG or WebP extension. Both the ZIP and its expanded contents are limited to 32 MiB, with up to 128 entries and a 64 KiB limit for `pet.json`.
- Persona unchanged: check user persona overrides and restore the preset when the package persona should apply.

Failed same-ID imports preserve the old pet. Built-in identities cannot be replaced. Switch away before removing a custom pet. Topmost, click-through, and follow behavior remain user settings.

## 8 Theme packages

### Complete minimal theme

This example changes colors using tokens only. It needs no images, stylesheet, or scene script.

```text
theme/
└─ package/
   └─ manifest.json
```
#### theme/package/manifest.json

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "midnight-blue",
    "version": "1.0.0",
    "label": "Midnight Blue",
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

All five colors are required. `theme.id` uses 2–48 lowercase letters, digits, or hyphens and starts with a letter or digit. `theme.version` is required SemVer. `theme.author` is optional. When setting `theme.host`, provide both `minVersion` (inclusive) and `maxVersionExclusive` (exclusive).

### Author and package

1. Save the complete JSON. Do not create empty assets, stylesheet, or scene files.
2. Run:

```powershell
powershell -NoProfile -File $packer -Source .\theme\package -Output .\dist\midnight-blue-1.xiadev-theme
if ($LASTEXITCODE -ne 0) { throw 'Theme packaging failed.' }
```

### Install and verify

1. Import dist\midnight-blue-1.xiadev-theme under Settings → Appearance → External themes and select Midnight Blue.
2. Inspect backgrounds, panels, text, and accent color, then main and settings windows, contrast, hover, focus, disabled, and error states.
3. Switch to a built-in theme and back. This example has no startup animation; missing animation is not a failed installation.

### Update and troubleshoot

Keep `theme.id`, set `theme.version` to `1.0.1`, and change `accent` to `#ff8a3d`. Import the new package through Appearance and verify the version and orange accent. Switch away before removing the custom entry.

```powershell
powershell -NoProfile -File $packer -Source .\theme\package -Output .\dist\midnight-blue-2.xiadev-theme
if ($LASTEXITCODE -ne 0) { throw 'Theme update packaging failed.' }
```

- Manifest missing: the ZIP root must contain manifest.json directly, without theme/ or package/ nesting.
- Missing colors: check all five required tokens and valid values; unknown keys do not replace tokens.
- No visible change: check selected theme and ID, not only successful import.
- Poor readability: adjust backgrounds, text, accent, and overlays and recheck states.
- Added scenes fail: check slot, runtime paths, bundling, and reduced motion. Check startup content when the next startup page appears.

### Add optional assets and scenes

Put PNG, JPEG, or WebP under `assets/`. Icons also accept restricted static SVG. Declare up to four WOFF2 fonts under `assets/fonts/` in `theme.fonts`. Reference them by family name from `theme.stylesheet` under `runtime/`. Use `data-xia-theme-surface` to select published host surfaces. Declare scene HTML and optional CSS and bundled JavaScript under `theme.scenes`. Interactive widgets use `sidebarWidget` or `agentWidget` with an integer `height` of 72–240 CSS pixels (default 112). [Slots, fonts, and complete vocabulary](xiadev-theme-pack.md)

An interactive startup scene declares interactive: true and sends xia-theme:startup-complete on completion. Users can skip it and the host ends it after 120 seconds. xiaTheme supplies declared assets, slot, locale, color scheme, and reduced motion. Scenes have no project, host DOM, Tauri, plugin RPC, or arbitrary network access.

Ordinary archives are limited to 8 MiB; advanced media and scene archives allow 64 MiB while retaining per-item limits. Optional extensions are not required to build the complete minimal theme above.

## 9 Language packs

This example adds a Japanese test language translating the settings title and two common actions; other keys fall back to English. Its ja-x-sdk identity does not replace built-ins.

```text
language/
└─ package/
   ├─ manifest.json
   └─ translations.json
```

### Complete files

#### language/package/manifest.json

```json
{
  "schema": "xia-agent.language-pack.v1",
  "language": {
    "id": "ja-x-sdk",
    "label": "日本語 SDK Demo",
    "direction": "ltr",
    "fallback": "en-US"
  },
  "hoi4": {
    "localisation": { "locale": "l_english", "folder": "english" }
  }
}
```
#### language/package/translations.json

```json
{
  "settings": { "title": "設定" },
  "common": { "cancel": "キャンセル", "save": "保存" }
}
```

### Author and package

1. Save both complete JSON files. The HOI4 mapping is required and explicitly uses English YML; the package does not invent a Japanese game language.
2. Run:

```powershell
powershell -NoProfile -File $packer -Source .\language\package -Output .\dist\ja-sdk-1.xiadev-language-pack
if ($LASTEXITCODE -ne 0) { throw 'Language packaging failed.' }
```

### Install and verify

1. Import dist\ja-sdk-1.xiadev-language-pack through language-pack settings, then select 日本語 SDK Demo.
2. Check the settings title 設定 and common Cancel and Save text キャンセル and 保存 where those keys are used. Untranslated content should fall back to English.
3. Inspect main and settings windows and default HOI4 display/write mapping. The package does not translate Mod files.

### Update and troubleshoot

Keep language.id and change the settings title to 設定 改訂版. Package as ja-sdk-2.xiadev-language-pack, reimport, and inspect the title. Removing the active pack returns to the default. Built-in zh-CN and en-US cannot be replaced or removed.

```powershell
powershell -NoProfile -File $packer -Source .\language\package -Output .\dist\ja-sdk-2.xiadev-language-pack
if ($LASTEXITCODE -ne 0) { throw 'Language update packaging failed.' }
```

- File cannot be selected: check the full .xiadev-language-pack extension, including hidden .zip suffixes.
- Missing fields: check both root files, schema, ID, and HOI4 mapping; translations alone are not a Manifest.
- English remains: this example translates only three keys. Continue translating existing keys for broader coverage.
- New key does not appear: check spelling and hierarchy rather than inventing replacement keys; preserve interpolation variable names.
- Unsafe key error: remove __proto__, prototype, constructor, and similar prohibited fields instead of bypassing validation.

UI, HOI4 display, and write languages are separate. Mapping supplies defaults rather than translating a Mod. window.xiaI18n is a host-page integration interface, not a public sandbox RPC; package installation is sufficient for authors.

## 10 Support declarations and shared boundaries

### Declare supported games

Use `"games": ["hoi4"]` in a XIAPACK `manifest.json` and `games: [hoi4]` in the YAML frontmatter of a Skill's `SKILL.md`. The list can contain multiple game IDs and matches the current project's game ID exactly. Xia Agent currently provides the `hoi4` (Hearts of Iron IV) workspace.

Plugins require at least one game ID. General-purpose Skills can omit `games`. A component with a game declaration is available when a matching project is open. If `modSupport` is also declared, both declarations must match. Settings shows the declared games for installed components.

### Declare Mod support

Ordinary Skills, Template Skills and XIAPACK plugins share `modSupport`. **Declare the Mod that supplies the features you need.** For a tool that works in Millennium Dawn itself, declare Millennium Dawn. For a tool that relies on scripts unique to Red Dream, declare only Red Dream.

The host checks the current Mod and follows dependencies to parent layers selected by the project, including loaded transitive dependencies. An installed but unselected Mod, an unresolved dependency or a similarly named directory cannot establish a match. The table assumes the component is enabled and other filters pass.

| Open project | Millennium Dawn 2.0.3 declaration | Red Dream 0.10 declaration | Vanilla only |
| --- | --- | --- | --- |
| Millennium Dawn 2.0.3 | Yes | No | No |
| Red Dream 0.10 with Millennium Dawn 2.0.3 loaded | Yes | Yes | No |
| Another submod depending only on Millennium Dawn 2.0.3 | Yes | No | No |
| HOI4 game root | No | No | Yes |

#### Plugins use manifest.json

Merge these top-level fields into an existing API 2.0 manifest. Keep your own package version, permissions and contributions. This example covers Millennium Dawn and submods that load the declared version.

```json
{
  "games": ["hoi4"],
  "modSupport": {
    "mods": [{ "workshopId": "2777392649", "version": "2.0.3" }]
  }
}
```

#### Ordinary Skills use SKILL.md

Save the following file as `red-dream-events/SKILL.md` to target Red Dream and its descendants. Quote the Workshop ID and version so YAML preserves strings such as `"0.10"`.

```markdown
---
name: red-dream-events
description: Write Red Dream events using party names from the selected start date.
games: [hoi4]
modSupport:
  mods:
    - workshopId: "2793633114"
      version: "0.10"
---

Check the ruling party and its name on the event date. Flag missing evidence.
```

#### Template Skills keep the same SKILL.md

Add `template.json` beside that file to use the Skill as an event writing template. Keep the Mod declaration in `SKILL.md`. The template's `applicability` narrows the editing context. Automatic selection, explicit requests and project bindings all respect these filters.

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "red-dream-events",
  "applicability": { "editors": ["hoi4.event"] },
  "contract": {
    "tone": ["documentary"],
    "perspective": "third_person",
    "maxChars": 220
  }
}
```

To target Millennium Dawn and its submods with either Skill, use the Workshop ID and version from the plugin example in `SKILL.md` and adapt the content. An existing parent declaration already covers eligible descendants.

#### Identity, versions and multiple entries

- Each entry uses the first supplied identifier in this order — `workshopId` for `remote_file_id`, `modId` for `mod_id`, then `name` for the display name. A missing or different selected ID fails the entry. Add a separate entry if you also want independent name matching.
- Up to 64 `mods` entries are allowed. Any one match is sufficient. Listing both Millennium Dawn and Red Dream makes the component available in Millennium Dawn itself. List only Red Dream for a Red Dream-specific component.
- Identity and `version` must match the same layer. The Millennium Dawn ID above pairs with its version `2.0.3`. Pairing that ID with the child's `0.10` fails. Omit `version` to accept any Mod version. Otherwise the host compares the descriptor's version label exactly after trimming and ignoring case. Version ranges, the game's `supported_version` and the component release version do not participate.
- Omit `modSupport` to leave Mods unrestricted. Use `"modSupport": { "vanilla": true }` for the game root alone. Combine `vanilla: true` with `mods` to support both vanilla and selected Mods. An empty object is invalid.

#### Verify a submod

1. In a host build with parent matching, open the parent, child and an unrelated project. Compare availability with the table. For missing entries, check the selected parent layers, descriptor versions and enablement. Settings still lists installed components outside the current scope.
2. For templates, check editor, field, language and project bindings. For plugins, check contributions, file patterns and the selected implementation.
3. A child may override parent scripts. Read effective resources with `scope: "effective"` and inspect `sourceLayer` and `writable`. Parent files stay read-only. Follow the override and draft workflow below for edits. A match grants no extra permissions.

See the [shared schema](../../packages/xiapack-sdk/schemas/mod-support.schema.json), [plugin availability](XIAPACK_PLUGIN_SYSTEM.md#declaring-mod-support) and [Skill selection](agent-skill-system.md#declaring-mod-support).

### Project writes and resource origins

`project.readText`, `project.readBinary`, and `project.listFiles` default to the current project. In API 2.0, select `scope: "effective"` to apply layer precedence and `replace_path`. Read `sourceLayer` and `writable` on the returned snapshot or each member of the page’s `items`. If the target exists only in an inherited layer, use the host’s source-aware override workflow first. Then read the project copy and pass its fingerprint as `expectedFingerprint` in the batch. Localisation follows language and key ownership.

Persistence declarations, file scope, draft versions, and permissions must agree. Host receipts establish confirmed save results; changing a local Saved label is not evidence of a disk write.

### State and cleanup

Update plugin controls locally and handle restore, language, and file-change events. Release listeners and tasks when leaving editors, changing projects, or disabling. Theme scenes and pet rules also follow their hide, switch, and unload lifecycles.

MCP servers, model providers, and account connections are service integrations in Settings rather than these package formats. A component name cannot automatically authorize an external connection or system permission.

## 11 Troubleshooting and release checks

| Symptom | Check in order |
| --- | --- |
| Entry file missing | Inspect extracted root, required filename, and case |
| Unsupported format | Check extension, actual container, schema, and format version |
| Installed plugin has no entry | Check enablement, patterns, game, Mod support, and contributions |
| RPC rejected | Check capability, glob, profile, instance, and project instead of bypassing the host |
| Update appears unchanged | Check stable ID, installed version, selection, and resource source |
| Template is not applied | Check game, Mod, language, editor, field, profile, and binding |
| Pet or theme fails in certain states | Check base animations, rules, slots, control states, and reduced motion |
| Original project unchanged after saving | Distinguish drafts, current-Mod writes, inherited sources, and export |

Before release, test installation, the core operation, same-identity updates, switching or disabling, and removal. Plugins also need external-conflict and project-switch checks. Themes need relevant light or dark control states, language packs need interpolation and missing-key checks, and pets need every required animation.

The application is under development. Use the current data contract and retain authoring sources. Old schemas, installed caches, and drafts should not be treated as permanently supported public interfaces.

## 12 Delivery and verification records

Deliver authoring sources, packages, dependency versions, installation and update steps, and actual verification results. Retain generators and plugin build sources, but exclude them from restricted resource packages.

| Verification level | What it establishes |
| --- | --- |
| JSON YAML paths and hashes | Content format and package structure |
| Plugin build and simulated host | Bundling and protocol behavior for drafts and messages |
| Actual desktop installation and operation | Installation, selection or enablement, and operation in that build |
| Real project or game checks | Behavior under the tested project, scenario, and resource layers |

Do not present format checks as complete acceptance. State when model output, native windows, or game behavior were not tested.

When delegating execution to another AI, require the complete files in this guide, all Manifest metadata, real hashes, and generated artwork. Build only in a newly created workspace and validate in an isolated project rather than a production Mod. Preserve precise errors for missing dependencies, permission failures, conflicts, and validation errors; correct and repackage without widening permissions to bypass the failure.

## Read-only text templates

API 2.0 accepts up to 32 static `contributes.textTemplates` per package. Use distinct IDs, both display languages and integrity-listed UTF-8 assets up to 1 MiB each without NUL bytes. Use ASCII letters, digits, underscores, dots and hyphens in path segments. Avoid leading dots. The host resolves enabled packages and dependencies, verifies the chosen asset and gives the consumer its text. This grants no write or execution permission.

Save the example as `package/manifest.json`. Set your own ID, publisher, license and tested host range before distributing it.

```json
{
  "schema": "xia.extension.package.v1",
  "id": "org.example.world-laws",
  "name": "World laws",
  "version": "1.0.0",
  "publisher": "Example",
  "license": "UNLICENSED",
  "apiVersion": "2.0",
  "games": ["hoi4"],
  "host": { "minVersion": "0.2.2", "maxVersionExclusive": "0.3.0" },
  "entrypoints": {},
  "contributes": {
    "textTemplates": [{
      "id": "custom",
      "slot": "hoi4.world.laws",
      "asset": "assets/laws.txt",
      "labels": { "zh-CN": "自定义法律", "en-US": "Custom laws" },
      "translations": {
        "l_simp_chinese": { "civilian_economy": "民用经济", "civilian_economy_desc": "优先保障民用生产。" },
        "l_english": { "civilian_economy": "Civilian economy", "civilian_economy_desc": "Prioritize civilian production." }
      }
    }]
  }
}
```

For new HOI4 worlds, target the game without requiring a specific open Mod. The selected file replaces the built-in laws for that creation. Copy the [built-in template](../../packages/hoi4-map-generation/world_laws.txt) from the repository or the Author Kit to `package/assets/laws.txt` and edit it. Supply a complete `ideas` document with categories from the installed `common/idea_tags`. Each `law = yes` group needs one `default = yes` entry. Its ID initializes generated countries. Optional `translations` supply names and descriptions. For this slot, keys must match an idea in the file or its `_desc` key. Update the keys if you rename an idea. The generator writes UTF-8 BOM files under `localisation/replace/world_laws_l_*.yml`. Missing entries in the project language use the supplied English text when available. Existing keys can still use game localisation. Authors provide custom artwork and script dependencies.
