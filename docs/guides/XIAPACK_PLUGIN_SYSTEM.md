# XIAPACK Plugin System

[简体中文](XIAPACK_PLUGIN_SYSTEM.zh-CN.md) · [Author Kit ZIP](https://github.com/zhangxiaoyu66666/XiaYu-Agent/archive/refs/heads/main.zip) · [Build a first plugin](CUSTOMIZATION_SDK.md#complete-minimal-example)

For a plugin with no UI, start with [script completions](../../examples/xiapack-script-completions/README.md) or a [read-only agent tool](../../examples/xiapack-agent-tools/README.md). For a user command, build the [CSV workbench](../../examples/xiapack-api-2-workbench/README.md) or the [inline tool examples](../../examples/xiapack-inline-tools/README.md).

## Shared runtime limits

API 2.0 allows 128 active packages per project, 32 MiB of combined manifests, 12 built-in panels, 128 static fields including validator bindings, eight dynamic field providers, 128 background tasks, 2,048 script completions and 64 validators. See `packages/xiapack-sdk/schemas/xiapack/runtime-limits.json`. Field controls are mounted in pages of 24.
Every contribution array has a combined limit. Allow up to 256 commands, 10,000 inline tools, 128 editors, 128 image and 128 text templates, 32 map modes, 32 auditors and 64 service providers. Completion ranges count after expansion. Implementations and object providers have separate budgets.

Settings → Extensions → Performance selects Auto, Low, Medium or High for themes, pets and plugins. Auto chooses High above 16 GiB RAM with at least 4 GiB dedicated video memory on one adapter, Medium above 8 GiB with at least 2 GiB, and Low otherwise. Memory pressure can temporarily lower the effective level. Low, Medium and High allow 12/16/24 active RPCs per window, 6/8/12 native calls, 96/128/192 queued requests and 128/192/256 MiB of regular transfers. Each owner retains a separate limit.

Workers and nested frames are forbidden. Fragment routing works. WebView2 reports child creation and verifies exclusive process ownership before a stop. After eight seconds of shared GPU pressure the host slows animation and samples Chromium GPU service tasks for the window. It compares renderer IDs, task time and channel memory against system counters. Several plugins can contribute at once. The tracing path needs two matching observations within 15 seconds and a fresh ownership check. Incomplete samples keep measurable work. Missing data alone cannot establish responsibility or extend the observation window. The shared GPU process stays alive. These measurements cannot guarantee a physical VRAM ceiling or identify every shader.

When another client owns tracing, WebGL 1 and 2 can still supply independent draw times on devices with timer queries. The host accepts asynchronous measurements only from admitted frames. Three sustained intervals and the same busy native GPU process trigger the existing ownership review. Disjoint samples, lost contexts and application-owned active queries cannot establish a limit violation. Without reliable attribution the host continues pacing. It leaves other tracing clients alone.

Press F8 during Windows startup to pause external extensions for one session. After a failure, review local logs from the main window or Settings. Records identify packages, commands or editors, WASM exports, windows, frames and observation times. Identified failed frames are distinguished from other active frames. Repeated animation checks also cover masks, border images, generated content, list markers and pseudo-elements. Moving an image after removing its old use remains supported.


The host applies the game, mod and user filters before counting active packages. Enabling a 129th package in one project fails with `XIAPACK_PROJECT_LIMIT`. Exceeding a contribution limit returns `XIAPACK_ACTIVE_BUDGET_EXCEEDED`. If an existing installation exceeds a limit, the host considers whole packages in installation time, ID and version order. Settings marks excess packages as paused. Direct calls cannot bypass this decision. A skipped package consumes no capacity. Changing the enabled set recalculates admission.

Keep one project watcher where practical. The limit is 16 subscriptions per owner and 128 per runtime. A notification with `overflow: true` requires a fresh scoped query. The host can send this for a checkout larger than 512 paths or a backlog. Background work rotates between owners. On shared RPC congestion use bounded retries and honor cancellation. Frames remain subject to process limits and sustained long-task checks even in retained panes.

Choose an extension type and follow its installation workflow in the [custom components and SDK guide](CUSTOMIZATION_SDK.md).

Declarative save-target customizations: [Host resource write policies](../contracts/RESOURCE_WRITE_POLICIES.md).

XIAPACK is the third-party functional extension format for XiaYu Agent. A `.xiapack` can contribute file recognition, object types, GUI editors, commands, validators, and exporters. It cannot enter the main WebView, access the filesystem directly, or bypass the host when committing mod changes.

The editor-wide boundary audit and future-syntax maintenance recipe are recorded in [EDITOR_EXTENSIBILITY_AUDIT.md](../reports/editors/EDITOR_EXTENSIBILITY_AUDIT.md).

| Item | Current value |
| --- | --- |
| Package extension | `.xiapack` |
| Manifest schema | `xia.extension.package.v1` |
| Host API | `2.0` |
| UI runtime | Sandboxed iframe with `postMessage` RPC |
| Installation source | Local package selected by the user |
| Platform status | Closed-beta application with the stable API 2.0 contract |

The [XIAPACK SDK](../../packages/xiapack-sdk/) is available under the [MIT License](../../packages/xiapack-sdk/LICENSE). The [manifest schema](../../packages/xiapack-sdk/schemas/xiapack/manifest.schema.json), [SDK source](../../packages/xiapack-sdk/src/index.js), and [reference extension](../../examples/xiapack-bop-editor/) define the available integration.

### Authoring with API 2.0

The kit includes `@xiadev/extension-sdk` 2.0.2. Use `apiVersion: "2.0"` for the current host. Set `version` for the plugin and `host.minVersion` for the oldest tested host. Add `host.maxVersionExclusive` only when an upper bound is necessary. [Validate and package](../../packages/xiapack-sdk/README.md#api-20-authoring) the plugin locally, then install it in Settings. The SDK ships in the kit. API 2.0 does not support external sidecars.

### Read-only agent tools

Register `contributes.agentTools` for `casual`, `workbench` or both. The host checks game, mode, activation, permissions and the input schema on each call. A declarative HOI4 tool uses a same-package `objectProvider` and scoped `project.read`. For custom computation, declare the Wasm `agentTool` export. See the [contract and limits](../../packages/xiapack-sdk/README.md#read-only-agent-tools).

Visible panels can use native pickers. Commands and tasks receive a run token. Use `draft.proposeBatch` to request review and save or `draft.stageBatch` to stage edits.

**For HOI4**, declare `games: ["hoi4"]` and only the capabilities you use. `hoi4.knowledge.read` allows documented knowledge and fragment explanations. `hoi4.catalog.query` pages through symbols and applies `project.read` to project-backed results. Entity and map pickers reuse host controls; state boxes and adjacent province paths are available in 2.0. Map overlays need `hoi4.map.overlay` and scoped `project.read`. A visible built-in object panel can query `client.host.capabilities()` and use `hoi4.map.setOverlay` and `hoi4.map.clearOverlay` when advertised. Changing the selection, hiding the panel or unloading it releases its layers. The panel receives the selected object summary and cannot directly read arbitrary files or save a document. An editor can layer authorized `.gui` windows and send incremental updates by preview ID and layer index. Wasm inlays use UTF-16 offsets and hover may return verified source locations. A toolbar widget can replace a complete script block or submit a reviewed companion localisation change in the same transaction.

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


#### Edit a script and a translation together

A toolbar widget receives its scope from `client.widget.context()`. A tool declared with `editScope: "block"` can submit `replaceScope: "block"` when the context contains the captured block. For a Wasm `openInlineTool` action, `editorContext.initialArgs` is an optional JSON object. Check the type of each field before using it.

To add a translation with the primary edit, pass `insertText` and a `companionDraft` array to `client.widget.submit`. Grant `project.read` and `project.draft.propose` on the primary script. Declare `hoi4.localisation.read` to resolve keys and scope `hoi4.localisation.propose` to writable YML paths. Use `projectLanguage.targetLocale` for the localisation member's `expectedLocale`. The host reviews and saves both changes together and groups them for one undo. [Complete widget example](../../packages/xiapack-sdk/README.md#submit-a-script-edit-with-a-translation)

#### Project checks and source identity

Declare the auditor ID and `filePatterns` in `contributes.auditors`, grant `project.read` for its paths, and declare `workspace.audit.report`. This single-file check reports the first line with trailing whitespace. Call it from a modal workbench command or background task with that run's `runToken` and a file in scope. Offering the fix also requires `project.draft.propose` on that path.

```ts
import type { XiapackRpcClient } from '@xiadev/extension-sdk'

async function checkFile(client: XiapackRpcClient, runToken: string, file: string) {
  const source = await client.project.readText(file, { scope: 'project' })
  const match = /[ \t]+(?=\r\n|\r|\n|$)/u.exec(source.content)
  return client.auditor.reportProblems({
    auditorId: 'dev.example.source-check.trailing-space',
    runToken,
    problems: match ? [{
      code: 'trailing-space', severity: 'info', file: source.file,
      line: source.content.slice(0, match.index).split(/\r\n|\r|\n/u).length,
      message: 'Trailing whitespace',
      ...(source.writable && {
        expectedFingerprint: source.fingerprint,
        fixEdits: [{ from: match.index, to: match.index + match[0].length, insert: '' }],
      }),
    }] : [],
  })
}
```

Lines start at 1. Edit ranges use zero-based UTF-16 offsets with an exclusive end. Take the path, offsets, and fingerprint from the same read. The host checks the fingerprint. Re-read the target and recompute a stale fix. When reading with `{ scope: 'effective' }`, retain the returned `sourceLayer` and `writable`. To edit an inherited file, first create a reviewed current-project override and read that copy. An open project document can supply a `document` version and a `navigationHandle`. When provided, pass the handle to `client.editor.navigate({ handle, line, column })` in the frame that issued the read. Columns count UTF-16 units starting at 1.

### Inline tools in API 2.0

Declare an entry in `contributes.inlineTools` for a script editor. Choose a namespaced ID, `zh-CN` and `en-US` labels, file patterns and a `mention`, `valuePicker`, `codeAction` or `scriptEditorToolbar` trigger. The host intersects the file patterns with the extension’s `project.read` grant and any declared script scopes.

A `widget` target opens the UI entry point in a visible sandbox. Call `client.widget.context()` to read the bounded editor context and `client.widget.submit({ insertText })` to return a candidate replacement to the active editor. `client.widget.cancel()` discards it. The editor owns text insertion, undo and saving. The public map targets reuse the editor’s map. A visible extension can also call `client.hoi4.map.pickState()` or `pickProvince()` and receives `null` on cancellation.

Wasm `explain` and `diagnose` can return up to four actions per response. `openInlineTool` reopens a declared tool. `applyEdits` supplies bounded UTF-16 edits that the host checks against the current document snapshot. See the [SDK reference](../../packages/xiapack-sdk/README.md) for the manifest shape, wire payloads and author examples.

## 1. What XIAPACK Is Not

XiaYu Agent provides several extension mechanisms with different purposes and permissions:

| Format | Purpose | Executes UI code | Project file access |
| --- | --- | --- | --- |
| XIAPACK | Editors, commands, diagnostics, exports, and controlled Agent capabilities | Yes, inside a sandbox | Only through declared Host RPC permissions |
| Skill | Knowledge, instructions, and reusable Agent workflows | No | Determined by Agent tool permissions |
| Language pack | UI translations | No | No |
| Theme package | Colors, assets, restricted stylesheets, and scenes | Optional scene scripts in an independent sandbox | No |
| Desktop pet package | Character animation and persona data | No | No |

XIAPACK is not a Node plugin, Tauri plugin, or dynamic library. V1 rejects native payloads such as `.exe`, `.dll`, `.msi`, `.bat`, `.cmd`, `.ps1`, `.com`, and `.scr`.

## Declaring Mod Support

The [Millennium Dawn and Red Dream examples](CUSTOMIZATION_SDK.md#declare-mod-support) cover plugins, ordinary Skills, Template Skills and a project test matrix.

Merge these fields at the top level of your existing `manifest.json` to support Millennium Dawn 2.0.3 and submods that load this version.

```json
{
  "games": ["hoi4"],
  "modSupport": {
    "mods": [{ "workshopId": "2777392649", "version": "2.0.3" }]
  }
}
```

`games` still declares the game; `modSupport` declares supported Mods and optional base-game support. At least one of `modId`, `name`, or `workshopId` is required per Mod. Workshop IDs are strings, and `version` describes the Mod version. Installation and updates validate the shared [schema](../../packages/xiapack-sdk/schemas/mod-support.schema.json), and Settings displays the declaration.

A plugin can match the current Mod or a resolved parent selected by the project, including a loaded transitive dependency. Identity and version must match on the same layer. For example, B 1.0 with parent A 2.0 can use a plugin for A 2.0. A plugin declaring only B stays unavailable in A. Missing dependencies, unselected namesakes and sibling Mods do not qualify. Vanilla still requires the game root. Inheritance leaves activation, file permissions and draft destinations unchanged. Parent layers remain read-only.

Undeclared packages remain universal. For declared packages, the host filters editor, command, validator, exporter, background-task, object-provider, dialect, and write-policy contributions by the current project. Loading a UI/worker, reading, proposing drafts, source leases, exporting, and final commits revalidate the same scope on the backend. Switching projects invalidates prior scoped results. Settings lists all installations. The host blocks activation without a bound project or when the current game, base game or mod falls outside the declaration. System decisions leave the user's choices intact. Identity precedence and exact version matching follow the [shared Skill matching rules](agent-skill-system.md#declaring-mod-support). The declaration grants no permissions and does not prove compatibility.

The first activation requires package permission review. Approved packages run in eligible projects. Disabling a package manually affects only the current project and persists across restarts and changes in mod compatibility. The host stores that choice by project directory identity and package ID in the registry. Removal clears it. Updates keep it and require renewed approval when game or mod support changes or permissions expand.

## 2. Trust Boundary

```mermaid
flowchart LR
    A[".xiapack file"] --> B["Rust archive validator"]
    B --> C["Manifest / version / integrity / signature checks"]
    C --> D["Staging and atomic install"]
    D --> E["SQLite extension registry"]
    E --> F["Permission review and enablement"]
    F --> G["Sandboxed iframe"]
    G --> H["postMessage RPC broker"]
    H --> I["Read-only project snapshots and HOI4 services"]
    H --> J["Host-owned draft"]
    J --> K["Preview / confirmation / conflict checks"]
    K --> L["Atomic write to the current mod"]
```

The trusted boundary remains inside the host:

- Rust owns installation, the registry, permission revalidation, project paths, reads, and final commits.
- The main UI loads only package snapshots already validated by Rust.
- Extension iframes are treated as untrusted input.
- Paths, capabilities, fingerprints, and content supplied by an extension are revalidated by the host.
- An extension can propose a draft, but cannot request direct filesystem write access.

## 3. Package Layout

Minimum package for a visual editor:

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
└─ ui/
   ├─ index.html
   ├─ extension.js
   └─ extension.css
```

A completion-only package contains `manifest.json` and `integrity.json` at the archive root, with an empty `entrypoints` object in the manifest.

Optional signed package:

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
├─ signature.ed25519
└─ ui/...
```

A `.xiapack` is a ZIP container. The installer checks ordinary and decrypted plugin archives against these limits.

- 128 MiB maximum archive size including any encryption envelope and 128 MiB maximum total unpacked size.
- at most 256 entries and at most 16 MiB per entry;
- `manifest.json` up to 256 KiB and `integrity.json` up to 512 KiB;
- no absolute paths, backslashes, drive prefixes, empty path segments, `.` or `..`;
- no symbolic links, duplicate paths, or Windows case-folding collisions;
- no native executable payloads;
- complete `integrity.json` coverage for every file except the integrity file and signature;
- SHA-256 verification while extracting, before any file reaches the installed package directory.

Ordinary packages are extracted to staging and then atomically moved into the package directory.

```text
%LOCALAPPDATA%\XiaAgent\extensions\packages\<extension-id>\<version>
```

Installation state is stored in one SQLite registry beside the package root. The user's mod directory never receives extension packages, registry files, or runtime logs.

Mutual Aid and XIAPACK settings share the Pack Plugin action. Both packaging modes produce a single `.xiapack`. Encrypted packaging uses the creator's Xia account to obtain the platform wrapping key. The outer ZIP contains `xia-protection.json` and the encrypted plugin ZIP. The key envelope is bound to the creator account. Selecting the same `.xiapack` in the listing form computes its SHA-256 on the device and submits the protection metadata. The package is served through the listing's download link.

Buyers go online once per encrypted package on each device. The desktop client keeps one key per account in Windows Credential Manager and stores signed use rights in the local plugin registry. Each right covers one account, device, plugin ID and exact package SHA-256. Only the encrypted archive goes into the install directory. The client decrypts and verifies it in memory. Users still approve the plugin's requested permissions separately.

Enabled plugins resume after an offline restart. The same account can also disable and re-enable them offline, with no offline expiry. A new device, changed package or lost local credentials requires an online unlock. Signing out or switching accounts stops use of the previous account's grants. The client checks for revocations at startup, on account changes and periodically while running. Network failures preserve local rights. Revocations take effect once received. Features that use online services still require connectivity.

After upgrading, unlock previously memory-only packages online once to obtain persistent rights. Authors can keep their existing packages. Roll out the matching account service and desktop client together and preserve both the marketplace master key and the device grant signing key.

## 4. Manifest

The checked-in JSON Schema is authoritative. The following is a working minimum editor declaration:

```json
{
  "schema": "xia.extension.package.v1",
  "id": "com.example.hoi4-bop-editor",
  "name": "Example HOI4 BOP Editor",
  "description": "A sandboxed Balance of Power editor.",
  "version": "1.0.0",
  "publisher": "Example",
  "license": "MIT",
  "apiVersion": "2.0",
  "host": {
    "minVersion": "0.2.0"
  },
  "games": ["hoi4"],
  "entrypoints": {
    "ui": "ui/index.html"
  },
  "permissions": [
    {
      "capability": "project.read",
      "patterns": ["common/bop/**/*.txt"]
    },
    {
      "capability": "project.persistence.propose",
      "patterns": ["common/bop/**/*.txt"],
      "profiles": ["hoi4.effective-text.v1"]
    },
    {
      "capability": "hoi4.clausewitz.ast.query"
    }
  ],
  "contributes": {
    "objectTypes": [
      {
        "id": "hoi4.bop",
        "filePatterns": ["common/bop/**/*.txt"]
      }
    ],
    "editors": [
      {
        "id": "com.example.hoi4-bop-editor.editor",
        "title": "Balance of Power",
        "objectType": "hoi4.bop",
        "filePatterns": ["common/bop/**/*.txt"],
        "fileOpenMode": "replace",
        "priority": 100,
        "persistence": { "profile": "hoi4.effective-text.v1" },
        "ui": "ui/index.html"
      }
    ],
    "commands": [
      {
        "id": "com.example.hoi4-bop-editor.open",
        "title": "Open BOP Editor",
        "editor": "com.example.hoi4-bop-editor.editor"
      }
    ]
  }
}
```

### 4.1 Required Fields

| Field | Rule |
| --- | --- |
| `schema` | Must be `xia.extension.package.v1` |
| `id` | Reverse-domain ID with at least three segments; lowercase letters, digits, and hyphens only |
| `name` | 1–120 characters |
| `version` | Valid SemVer |
| `publisher` | 1–120 characters |
| `license` | Required; no more than 80 characters |
| `apiVersion` | The schema accepts 2.x. The host currently supports API `2.0` and rejects newer minor versions. |
| `host` | Use `minVersion` for the inclusive minimum. Set `maxVersionExclusive` only when an upper bound applies. The host compares SemVer versions. |
| `games` | At least one game ID |
| `entrypoints` | Use `{}` for a manifest-only package. A UI entry must be an `.html` file below `ui/`. |

`activationEvents` is now the lazy-activation contract for background work. `onProjectReady` activates matching `backgroundTasks` only after the project is ready.

Scheduled background work must declare both `entrypoints.worker` and `contributes.backgroundTasks`. Extensions may request only L2/L3; L0/L1 remain reserved for file opening, queries, explanations, and completion. The worker receives work through `client.scheduler.onTask(...)` and must call the provided checkpoint between file or compute batches. The host owns admission, interaction pressure, timeouts, failure cooldown, project generation, disable/update cancellation, and owner cleanup.

### 4.2 Integrity and Signatures

`integrity.json` has this shape:

```json
{
  "schema": "xia.extension.integrity.v1",
  "files": {
    "manifest.json": "<sha256>",
    "ui/index.html": "<sha256>",
    "ui/extension.js": "<sha256>",
    "ui/extension.css": "<sha256>"
  }
}
```

Release builds require an Ed25519 signature by default. Debug builds allow unsigned local test packages by default. Set `XIA_AGENT_XIAPACK_REQUIRE_SIGNATURE=1` at application startup to require signatures or set it to `0` to explicitly allow unsigned test packages.

1. `publisherKey` in the manifest contains a Base64-encoded Ed25519 public key.
2. `signature.ed25519` contains Base64 text for the signature over the original `integrity.json` bytes.
3. The host checks the integrity index and signature at installation, activation, and execution. It rejects missing required signatures and invalid signatures.
4. The desktop packer and Mutual Aid creator packer sign with a local publisher key held in Windows Credential Manager. An existing `publisherKey` in the source manifest must match that key. Valid packages signed externally can be installed directly. Repackage older unsigned releases before using them in a signature-required environment.

The manifest carries the signing public key. Signature verification checks that the package content matches that key. Mutual Aid uses the Xia account to check protected-package submissions and purchase entitlements.

## 5. Permission Model

Permissions are denied by default. Undeclared RPC methods return a permission error. File-scoped capabilities must also match a declared glob.

| Capability | Scope | Effect |
| --- | --- | --- |
| `project.read` | `patterns` required | Page matching paths and read text through the host codec |
| `project.watch` | `patterns` required | Subscribe to bounded path-only project change batches within matching paths |
| `project.draft.propose` | `patterns` required | Propose single-file or batch text drafts for matching paths |
| `project.persistence.propose` | `patterns` and `profiles` required | Request host persistence for the declared file/profile scope; the current public editor profile is `hoi4.effective-text.v1` |
| `project.binary.read` | `patterns` required | Read matching binary assets in chunks of at most 1 MiB |
| `project.binary.draft.propose` | `patterns` required | Propose changes to matching binary assets up to 16 MiB |
| `hoi4.localisation.propose` | `patterns` and `hoi4.localisation.read` required | Propose translation entries in YML files selected by project write rules. Scope is checked against each resolved destination. |
| `hoi4.clausewitz.ast.query` | No file glob | Parse candidate Clausewitz text through the host parser |
| `hoi4.localisation.read` | No file glob | Resolve localisation keys through current project layers |
| `hoi4.script.completion` | No file glob | Query host HOI4 script completion |
| `hoi4.source.inspect` | No file glob | Inspect semantics and references at an offset |
| `hoi4.source.diagnostics` | No file glob | Request file diagnostics |
| `hoi4.catalog.query` | No file glob | Page host catalogs such as modifiers and traits |

Path capabilities have additional hard limits:

- globs cannot target `.git/` or private `.xia-*` directories;
- reads and draft targets must remain under the active project root, with symlink and escape checks.

`project.draft.propose` is not `project.write`. V1 has no direct write capability and no process, shell, arbitrary network, or credential access.

## 6. Contributions

| Contribution | Purpose |
| --- | --- |
| `objectTypes` | Declare a domain object type |
| `objectProviders` | Associate an object type with project file sources |
| `editors` | Register standalone, replacement, augmentation, or fallback GUI editors |
| `commands` | Add actions to the host command registry |
| `tutorials` | Add bilingual chapters to the software guide |
| `validators` | Report structured diagnostics |
| `exporters` | Produce data saved to a user-selected location |
| `hoi4Dialects` | Select host-AST or structural validation for declared HOI4 file scopes |
| `scriptCompletions` | Add alias-searchable trigger and effect templates to existing HOI4 completion |

Command, validator, and exporter IDs must be namespaced by the extension ID, for example `com.example.hoi4-bop-editor.validate`.

Editor open modes:

| Mode | Behavior |
| --- | --- |
| `standalone` | Independent workspace entry without a current file |
| `replace` | Primary editor for matching files, ahead of built-in routing |
| `augment` | Adds a `workspace.aside` panel while preserving the original editor; built-in and extension workspaces use the same contribution registry |
| `fallback` | Handles the file only when no higher-priority replacement matches |

When several extensions match, `priority` sorts them from highest to lowest. The valid range is -1000 to 1000.

### Software guide chapters

The optional API 2.0 field `contributes.tutorials` accepts up to 16 chapters. For a package named `org.example.notes`, add this field inside `contributes`.

```json
{
  "tutorials": [{
    "id": "org.example.notes.find",
    "labels": { "zh-CN": "查找笔记", "en-US": "Find a note" },
    "markdown": {
      "zh-CN": "打开 **笔记**，在搜索框里输入标题。\n\n按 Enter 查看结果。",
      "en-US": "Open **Notes** and enter a title in the search box.\n\nPress Enter to see matches."
    }
  }]
}
```

Prefix each ID with the package ID and a dot. IDs must be unique within the package ignoring case. Supply both languages. Each title can contain up to 120 characters and each Markdown body up to 16,384 characters. Enabled packages share a limit of 128 chapters and the aggregate manifest size budget.

Once the package is enabled and its dependencies are satisfied, readers can search by plugin or chapter name under **? → Read the software guide**. The host reads the manifest without a project, permissions or plugin code execution. Chapters support lists, tables, code and HTTPS links. The reader blocks embedded images, HTML execution and local file access. Rebuild and update the package to revise a chapter. Disabling or removing the plugin withdraws its chapters.

### 6.1 HOI4 dialect contributions

When Paradox or a large Mod introduces a Clausewitz form that the current host AST does not yet understand but that still follows Clausewitz quote and brace structure, an extension may declare a scoped dialect:

```json
{
  "permissions": [
    { "capability": "project.draft.propose", "patterns": ["common/future/**/*.txt"] },
    { "capability": "hoi4.dialect.override" }
  ],
  "contributes": {
    "hoi4Dialects": [{
      "id": "com.example.future-syntax.dialect",
      "title": "Future HOI4 syntax",
      "filePatterns": ["common/future/**/*.txt"],
      "validationMode": "structural",
      "priority": 100
    }]
  }
}
```

`host-ast` retains full host AST validation. `structural` lets the extension understand new fields or operators while the host still rejects NUL bytes, oversized content, unclosed quotes, and unbalanced braces. Neither mode bypasses project-relative paths, permission globs, fingerprints, preview confirmation, backups, atomic commit, or rollback. Structural mode requires the explicit `hoi4.dialect.override` permission; unmatched files always fall back to `host-ast`.

### 6.2 Background object providers

Object types that do not need custom executable backend code can be extracted declaratively from the host AST with standard RFC 9535 JSONPath:

```json
{
  "id": "com.example.future-syntax.provider",
  "objectType": "com.example.future-syntax.object",
  "source": "hoi4-ast-jsonpath",
  "filePatterns": ["common/future/**/*.txt"],
  "extractor": {
    "nodes": "$[?@.value.Object[?@.key == 'future_value']]",
    "id": "$.key",
    "title": "$.key"
  }
}
```

The host performs parsing and queries in Rust. Scans page at most 100 files and include cancellation, a per-extension concurrency limit, file-fingerprint caching, negative failure caching, and per-file error isolation. Provider IDs must use the extension ID as their namespace, and `objectType` must be declared in the same manifest. A custom UI parser can instead use `source: "ui"` and report only incrementally parsed objects through `objectProvider.report`; it must not move whole-project parsing onto the frontend thread.

### 6.3 HOI4 script completion contributions

In a manifest for `games: ["hoi4"]`, add `contributes.scriptCompletions` entries with these fields.

| Field | Value |
| --- | --- |
| `id` | Stable ID unique within the package. Use 1–160 ASCII letters, digits, underscores, dots, or hyphens, starting with a letter, digit, or underscore. Prefixing with the package ID is recommended. |
| `kind` | `trigger` for conditions or `effect` for effects. The host filters by the current script context. |
| `insertText` | The complete Clausewitz text inserted on selection. Encode line breaks as `\n` in JSON. |
| `aliases` | A map from HOI4 localisation locale such as `l_english` or `l_simp_chinese` to a list of searchable aliases. Include at least one locale and one alias per locale. |

Enabled packages add templates to the same completion list as host candidates. Search uses aliases for the selected language. Choose a template at the start of a statement to insert `insertText`. This contribution requires no plugin code, activation events, or permissions. The `hoi4.script.completion` capability grants a sandbox permission to query the host over RPC. Build and install the [manifest-only example](../../examples/xiapack-script-completions/) to try a multiline date condition and a research-slot effect.

#### YML ID conflicts

An API 2.x HOI4 package can declare `contributes.localisationConflicts`. This example uses package ID `dev.example.rules`, `entrypoints: {}` and permissions `project.read` for the relevant paths, `hoi4.localisation.read` and `workspace.audit.report`.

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

Run **Check → YML ID conflicts**. The host pairs effective current-Mod keys within one language and granted paths. Each template uses one nonempty, case-sensitive `{id}`. Here `policy_trade` pairs with `trade_title`. Choose `coexist`, `sameText` or `differentText` and severity `warning` or `error`. No source text is sent to plugins.

### 6.4 Built-in editor field rules

API 2.0 adds optional `scriptFields` to `contributes.validators`. Declare `games: ["hoi4"]` and the `hoi4.clausewitz.ast.query` capability. Manifest-only packages can use `entrypoints: {}`. The host selects rules using the package's `modSupport` and the validator's `filePatterns`.

- `path` is a list of Clausewitz keys from the file root. An intermediate `*` matches one key. The final key is offered as a field completion.
- `valueSchema` is JSON Schema. Clausewitz scalars validate as strings, lists as arrays, and object blocks as objects with a `fields` array. Insertable scalar strings from a schema's `enum` also provide value completions.
- Optional `valuePrefix` restricts the rule to scalars with that prefix, such as `GDP_category_` values of `set_state_flag`.

The built-in source editor uses these rules for completion and live diagnostics. Embedded script editors can use them when their source context supplies an exact container path. Save preview and commit validate the full candidate source. Disabling the package removes its rules while preserving the existing source. See the [TNO GDP category example](../../examples/xiapack-tno-state-gdp-rules/).

API 2.0 field rules can specify `valueType`, `referenceKind`, `supportedScopes`, and bilingual `descriptions`. The source hover displays `supportedScopes` with the field explanation. Numeric types validate as JSON numbers, with support for constraints such as `minimum` and `maximum`. Boolean fields use HOI4's `yes` and `no` values. References use the effective resource catalog with `hoi4.catalog.query` and scoped `project.read` access to the source and definition files. Use a catalog kind such as `sprite`, `country_tag`, `state`, `equipment_module`, or an indexed custom object type.

- In `scriptBlocks`, `path` identifies the containing block. An empty path identifies the file root. Each `requires` condition names a `when` key and a required `field`. Use `equals` to narrow the condition to a particular value. `uniqueKeys` accepts a list of keys or `true` to require all direct child keys to be unique within that block.
- A field's `editor` can generate a control in a built-in editor. Declare `id`, `objectKind`, `objectPathLength`, and `labels`. For `["state", "history", "custom_rate"]`, set the object kind to `state` and the path length to `1` to edit `custom_rate` in the selected state's `history` block. Grant `project.writeBuiltinEditorFields` and optionally choose an existing `widget`. The host checks the selected source occurrence and applies a precise draft edit.
- To publish custom definitions, add `indexDirectories` to a `hoi4-ast-jsonpath` object provider with a namespaced `objectType`. Give project-relative directories such as `["common/example_laws"]`. Select actual field nodes in `extractor.nodes` to provide source locations. Definitions follow effective layer order, `replace_path`, provider file patterns, and read permissions. Host search, navigation, and other plugins' catalog queries can use the same definitions.
- WASM exports `explain`, `complete`, `diagnose`, and `inlayHints` contribute alongside other active plugins with read access to the file. A package that supplies only semantics can omit the `parse` export. The active syntax parser still follows the project's parser selection and file matching rules.

## 7. UI Sandbox

Extension UI runs in:

```html
<iframe sandbox="allow-scripts" referrerpolicy="no-referrer">
```

The host does not add `allow-same-origin`. An extension therefore cannot access the main DOM, global state, cookies, Tauri APIs, or other extension frames.

The current Content Security Policy is:

```text
default-src 'none';
script-src 'unsafe-inline' data:;
style-src 'unsafe-inline';
img-src data:;
font-src data:;
connect-src 'none';
media-src 'none';
object-src 'none';
frame-src 'none';
form-action 'none';
base-uri 'none';
```

Extensions communicate through `xiadev-extension-v1` `postMessage` RPC. The host checks the opaque origin, sender window, package version, `instanceId`, and `generation`. UI frames and background tasks use the same authorization gateway. Background tasks can use granted read methods and scheduler methods. Native file operations recheck the package, grant, and path scope. Diagnostics record permission denials and writes, with fingerprints identifying affected resources.

## 8. Host RPC

The SDK exposes a generic `call(method, params)` and editor document helpers:

```js
const client = createXiapackRpcClient()
const { documentDraft } = await client.editor.context()
if (!documentDraft || !("documentId" in documentDraft)) throw Error("Editable document required")
let source = documentDraft.content
const binding = client.editor.bindDocument({
  document: documentDraft,
  onFlush: () => true, // This source view publishes every input immediately.
  onReset: () => showSource(source),
  onState: ({ dirty, unpublished }) => showDirty(dirty || unpublished),
  onChanged(change, { publishSource }) {
    publishSource(() => {
      source = binding.applySourceChanges(source, change)
      applyAffectedObjects(change.affected ?? [], { identitiesOnly: change.identitiesOnly })
      showSource(source)
    })
  },
  onError: showError,
})
const before = source
source = nextContent
await binding.updateSource(before, source)
// On teardown: binding.dispose(); client.dispose().
```

`bindDocument` retains view identity and pending state, with no content history or save baseline. `update({edits, coordinateSystem: "utf16"})` and `updateSource(before, after)` await native publication. Save preserves all ten retained transactions. Restoration never republishes input; own input acknowledgements also apply native identity and DTO effects. Async projections must check `isCurrent()`. Undo, redo, discard and save use the host topbar.

API 2.0 requires `onFlush` and `onReset`. Submit valid temporary input through the same binding in `onFlush`; return `false` for invalid fields and reset those controls from the currently accepted native DTO in `onReset`. The minimal source view above has no extra field buffer; the SDK still waits for active requests. The host uses a targeted `document.inputBoundary` and `host.completeDocumentInputBoundary`, carrying only request ID, document ID and result. Its deadline is at most 500 ms and counts toward Save/Undo latency. Timeout, unload or failure rejects that command; late acknowledgements cannot resume it. Input callbacks never decide whether to undo.

Own receipts also update native DTOs through the same callback. `applySourceChanges` skips already displayed own source ranges. With `identitiesOnly`, migrate only the explicit `previousObjectKey → objectKey` identity and preserve later pending field input.

### 8.1 Current RPC Surface

| Method | Description |
| --- | --- |
| `host.getContext` | Return locale and editor context plus the bound document's accepted text and native version. Derived views can filter its updates with `editor.onChanged(listener, { objectKeys, localisationKeys })`. |
| `host.updateDocument` | Update the host-owned current document draft |
| `host.openDocument` | Open a host-owned document within the current declared editor file patterns |
| `hoi4.decisions.listCategory` / `hoi4.decisions.cancelCategory` | Read or cancel a decision-category page in the bound editor's resource scope |
| `hoi4.decisions.create` | Open the decision form and stage authorized edits in one draft transaction |
| `host.previewCountries` | Read country display names and flag thumbnails in the current editor |
| `host.requestSave` | Request the current editor save through the shared coordinator, with profile, source, permission and version checks |
| `host.setSelection` | Make a provider-registered object the active editor and Agent target |
| `project.listFiles` | Returns up to 500 authorized paths per page in `items` with `nextCursor`. API 2.0 accepts `scope: "effective"`. Each item carries `sourceLayer` and `writable`. |
| `project.cancelList` | Cancel a running enumeration |
| `project.readText` | Reads authorized text from the current project by default or the winning resource with `scope: "effective"`. The snapshot includes `content`, `fingerprint`, `sourceLayer`, and `writable`. Open working text includes its native `document` version. |
| `workspace.change.subscribe` | Subscribe to the host change feed; requested globs are intersected with the manifest `project.watch` scope |
| `workspace.change.unsubscribe` | Remove a workspace change subscription |
| `objectProvider.scan` | Execute a declarative provider in Rust, paging at most 100 files |
| `objectProvider.report` | Report incrementally parsed UI-provider objects within manifest-declared globs |
| `project.readBinary` | Reads authorized binary assets up to 64 MiB in chunks up to 1 MiB. `nextOffset` advances the read. The fingerprint covers the whole asset. `scope: "effective"` enables inherited sources. |
| `hoi4.clausewitz.parse` | Parse candidate text with the host parser |
| `client.hoi4.localisation.readDisplay({locale, keys})` | Request up to 256 keys. The host tries the requested language first and returns literal `value`, display `resolvedValue` and reference `dependencyKeys`. |
| `client.hoi4.localisation.planWrite({locale, keys})` | Get a project destination per key. Each `source` contains the exact-language original or is `null` when missing. |
| `hoi4.script.complete` | Request HOI4 script completion |
| `hoi4.source.inspect` | Inspect source semantics at an offset |
| `hoi4.source.diagnostics` | Request file diagnostics |
| `hoi4.catalog.query` | API 2.0 pages through entities, states, sprites, scripted symbols, variables, and other catalog kinds. Request up to 100 items and continue with `nextCursor`. |
| `draft.proposeText` | Preview and request a single-file commit |
| `draft.proposeBatch` | Review up to 64 output files together. Text, binary, and one `{ kind: "localisation", entries: [{ key, value, relatedKey?, createOnly? }], expectedLocale? }` member share one confirmation, save and undo. Supply up to 256 entries. The host routes them using project language and write rules. A missing key may follow its related key, and `createOnly` rejects an existing key. |
| Required permissions | Declare `storage.kv` for storage, `media.image` for image codecs, and `media.audio` for audio probes and transcoding. File access still requires its own grant. Across projects storage is capped at 16 MiB per plugin and 128 MiB overall. |
| `media.decodeImage` and `media.encodeImage` | Decode an authorized resource or owned blob and encode PNG, TGA, DDS, or BMP (API 2.0). Round-trip indexed BMP with the original palette and `indicesBlobHandle`. Submit the output `blobHandle` as a binary draft. |
| `storage.get/getMany/set/setMany/delete/list` | Persist JSON presets for this plugin and project. Each scope allows 512 keys and 4 MiB in total, with up to 256 KiB per value. |
| `client.hoi4.gui.setPreview`, `onInteraction`, `updatePreviewViewModel` | Register a `plugin-driven` GUI view, receive control and row events, and update the same preview by ID. |
| `draft.proposeBinary` | Preview and request a binary draft up to 16 MiB |
| `validator.report` | Submit up to 500 diagnostics within the declared scope |
| `exporter.produce` | Produce export data for a user-selected destination outside the project |

Project text and candidate script payloads are limited to 2 MiB; one host document session is limited to 8 MiB. Use paging, summaries, or domain catalog RPC for large projects.

Set `watch: true` on the localisation read to replace the frame's watched keys. `client.hoi4.localisation.onChanged` reports just the watched keys affected by an accepted change, including changes to alias targets. Re-read those keys using the same locale and scope. The notification includes no source bodies or paths.

Game previews and opening scenes use `exact: true` for reads in the requested language, as can SDK clients. An API 2.0 plugin can register `contributes.localisationReferences` together with the Wasm export `resolveLocalisation` to supply references derived from its own permitted script sources. An existing reference target in the requested language takes precedence, including empty text. A successful referenced row reports the original `key`, actual YML `referenceKey` and dependent target in `dependencyKeys`. Ordinary editor language fallback and `planWrite` follow the original key's YML ownership. The [backend guide](XIAPACK_BACKENDS.md#resolve-game-display-keys-from-source) describes the scoped manifest, ABI and examples.

Use `hoi4.source.inspect` for an authorized file location and `hoi4.script.explainFragment` for a script fragment. Check `client.host.capabilities()` before exposing the API 2.0 decision or country preview actions in an editor.

The `workspace.change` event contains `subscriptionId`, monotonic `revision`, `origin`, `changedPaths`, `deletedPaths`, and `overflow`. It never includes file contents. `overflow` means the event stream has a gap and consumers must re-query authoritative host state; it does not mean every open file changed.

### 8.2 Keep large views responsive

Use the API 2.0 Author Kit and import the following helpers from `@xiadev/extension-sdk`. Give each mounted view an `AbortController` and abort it when the view closes or changes project. Pass the signal to view helpers and use a separate signal for an individual search or selection. The RPC client also drops its own pending reads when it is disposed or its frame unloads.

**Virtual lists and trees.** Give the viewport a constrained height and vertical scrolling. The virtual views mount the visible rows and a small buffer, measure actual row heights, and preserve a focused row while the user edits it. Use stable keys and send new row values through `update(items)`. Supply `updateRow` to patch an existing row's fields in place. The row's signal ends when the row is retired or its content is replaced.

```js
import { mountXiapackVirtualList, mountXiapackVirtualTree } from "@xiadev/extension-sdk"

const lifetime = new AbortController()
function label(text) {
  const element = document.createElement("span")
  element.textContent = text
  return element
}
const list = mountXiapackVirtualList(resultsViewport, {
  key: row => row.id,
  renderRow: row => label(row.title),
  signal: lifetime.signal,
})
list.update(results)
const tree = mountXiapackVirtualTree(filesViewport, {
  key: node => node.path,
  items: roots,
  label: filesLabel,
  renderRow(node, { row, level }) {
    row.style.paddingInlineStart = `${(level - 1) * 16}px`
    return label(node.name)
  },
  onExpandedChange: (path, open) => { if (open) loadChildrenFor(path) },
  signal: lifetime.signal,
})
// Supply children through tree.update(nextRoots). Set hasChildren on unloaded branches.
// A pointer control can use tree.setExpanded(path, open). Arrow keys work on focused rows.
```

**Paged tables.** Fetch one page per action. Use the host's opaque `nextCursor` and let the table helper replace obsolete queries, join duplicate page requests, and remember up to 32 previous cursors. Patch the table body in `onPage` and keep toolbars and filters mounted.

```js
import { createXiapackPagedTable } from "@xiadev/extension-sdk"

const table = createXiapackPagedTable({
  signal: lifetime.signal,
  loadPage: ({ query, cursor, signal }) => client.project.listFiles({
    scope: query, limit: 50, cursor: cursor ?? undefined, signal,
  }),
  onPage: ({ items }) => patchTableBody(items),
})
await table.reset("effective")
// Wire your paging controls to table.next() and table.previous().
// Update their disabled states using table.hasNext and table.hasPrevious.
```

**Thumbnails on demand.** For an editor with `supportsGfxSpritePreviews`, use `hoi4.gfx.previewSprites` as the loader. The observer sends up to 16 unique keys in one batch, clears image data when a row leaves the viewport buffer, and aborts the request when every interested row leaves. The example uses a scoped image element with a fixed thumbnail size. A custom loader can return the same map of image data URLs for assets it can already access through authorized SDK methods.

```js
import { createXiapackThumbnailObserver } from "@xiadev/extension-sdk"

const thumbnails = createXiapackThumbnailObserver({
  root: resultsViewport,
  signal: lifetime.signal,
  async load(names, { signal }) {
    const result = await client.hoi4.gfx.previewSprites({ names: [...names], signal })
    return new Map(result?.sprites.map(({ name, dataUrl }) => [name, dataUrl]))
  },
  onError: showError,
})
// In renderRow, after creating the image:
const releaseImage = thumbnails.observe(image, spriteName)
rowSignal.addEventListener("abort", releaseImage, { once: true })
```

**Shared reads and background work.** Use `createXiapackTaskQueue` for read and projection tasks. Give duplicate reads the same key and include all inputs that affect the answer, such as source scope, file, language, and the accepted revision or source fingerprint. Each caller can cancel its own wait. The queue cancels the producer when its last waiter leaves, caps the number of jobs, and briefly remembers failures. Successful results expire when the work finishes. Handle subscriptions through the SDK's subscription APIs. Run project-wide object indexing through [background object providers](#62-background-object-providers) or host-scheduled work with `scheduler.onTask` and cooperative checkpoints. Local cancellation depends on the loader forwarding its signal and on workers reaching their checkpoints.

```js
import { createXiapackTaskQueue } from "@xiadev/extension-sdk"

const reads = createXiapackTaskQueue({ concurrency: 3, maxPending: 24, signal: lifetime.signal })
function readRow(file, sourceVersion, rowSignal) {
  const scope = "effective"
  const key = JSON.stringify([scope, file, sourceVersion])
  return reads.run(key, ({ signal }) => client.project.readText(file, { scope, signal }), { signal: rowSignal })
}
```

**Incremental source and AST.** Apply accepted source ranges through `binding.applySourceChanges` in `publishSource` as above. Use `documentAffectedObjectBindings(objects, change.affected ?? [], objectKind)` to match native object keys, including renames and deletes. Where the host returns `effect.updatedDto.ast` and `effect.updatedDto.source`, update that object's projection using those fields. See the [balance-of-power editor](../../examples/xiapack-bop-editor/src/bopSourceProjection.js) for a concrete implementation. DTO fields depend on the object kind. If the projection fields you need are absent, use the accepted source or reread the selected file once with `project.readText`. Check `isCurrent()` before publishing an asynchronous result. Keep drafts and writes on the existing document and review APIs.

The host applies budgets by resource type. Treat `XIAPACK_RPC_BUSY` and `XIAPACK_RPC_COOLDOWN` as reasons to stop dispatching new reads until the view needs them again. `XIAPACK_RPC_PAUSED` indicates paused extension work. A `XIAPACK_RPC_TOO_LARGE` result calls for a smaller page, payload or preview. Intentional client-side read cancellation is reported as an `AbortError`, or as `null` on optional reads that already use a nullable result. Lower-level reads can pass `{ signal }` as the third argument to `client.call(method, params, options)`. The host can cancel supported work at its available checkpoints. These protections apply to host RPC and cooperative work. Arbitrary JavaScript in the sandbox has no hard CPU isolation from the hosting WebView.

The Windows host releases plugin code only to verified private WebView2 renderers. It can terminate a stalled renderer before shutdown callbacks run. Submit edits through the document binding promptly and track the accepted revision. On restart, rebuild the view from the current document in the new sandbox and avoid replaying writes. See [Stopping and restarting a plugin](CUSTOMIZATION_SDK.md#stopping-and-restarting-a-plugin).

## 9. Host-Owned Document Sessions

File editors do not implement their own save protocol. After `host.updateDocument`, the draft enters a project-isolated host session and automatically participates in:

- top-bar Save, Save All, and dirty state;
- close-tab confirmation;
- undo and redo through the [shared project history](../contracts/WORKSPACE_PERSISTENCE_SDK.zh-CN.md#编辑事务与字段缓冲). Each cross-file or AI batch counts as one step. Saving preserves this history.
- current-editor context for the Agent;
- project-switch isolation;
- fingerprint conflict detection;
- incremental project refresh after a successful save.

The host sends versioned native source ranges and affected object DTOs back to the extension through `document.changed`.

XiPack editors and registered structured built-in editors are discovered through the same editor contribution registry. Launcher entries, tab disposal, save/undo capabilities, Agent adapters, and editor-scoped commands therefore share one lifecycle. Commands associated with the active XiPack editor are rendered in the host top bar; extensions must not build a second editor toolbar for those primary actions.

API 2.0 file editors must declare a persistence profile and permission for the same profile and file scope:

```json
{
  "permissions": [{
    "capability": "project.persistence.propose",
    "patterns": ["common/bop/**/*.txt"],
    "profiles": ["hoi4.effective-text.v1"]
  }],
  "contributes": {
    "editors": [{
      "id": "com.example.bop.editor",
      "filePatterns": ["common/bop/**/*.txt"],
      "persistence": { "profile": "hoi4.effective-text.v1" }
    }]
  }
}
```

The host validates effective source roots, environment and fingerprints. It updates a current-Mod file or creates an authorized same-path override for an inherited file; parent Mods, DLC and game sources remain read-only. Localisation key routing follows the [ownership contract](../contracts/localisation-write-ownership.md), rather than sending all edits to `replace/99_*`.

```js
const stopReceipts = client.persistence.onReceipt(handleReceipt)
await binding.flush()
await client.persistence.requestSave()
// Call stopReceipts() when the editor unmounts.
```

Subscribe to receipts when mounting the editor. The binding from section 8 publishes versioned edits, and `flush()` waits for submitted edits. The host coordinates the save. Update the view from the receipt and the binding's `savedRevision` and `dirty` state. [Persistence contract](../contracts/WORKSPACE_PERSISTENCE_SDK.zh-CN.md)

An editor can declare Agent context:

```json
{
  "agent": {
    "profile": "script",
    "contentMode": "text",
    "operationTypes": ["editor.document.update"]
  }
}
```

This selects the Agent context shape and permitted editing operations. It does not grant the extension additional filesystem permissions.

## 10. Draft and Commit Pipeline

```text
Extension produces text
  → revalidate project.draft.propose
  → validate target path and expectedFingerprint
  → parse Clausewitz candidates again
  → produce diff and previewToken
  → show host confirmation
  → revalidate fingerprint and previewToken
  → create backup outside the project
  → atomically replace the file
  → notify incremental project indexes
```

Candidate `.txt`, `.gui`, and `.gfx` content is validated with the shared Clausewitz parser during preview and again before commit. An extension cannot use its own parser result to bypass host validation.

When a file matches an authorized `hoi4Dialects` contribution whose `validationMode` is `structural`, full AST validation is replaced by host structural-safety validation. This compatibility path is for future Clausewitz forms unknown to the current AST; it does not skip validation or any other draft transaction gate.

A batch may contain up to 64 unique targets. The host creates one combined preview and rolls back files already written if any later write fails. Every target still receives independent capability and glob checks.

## 11. Source Intelligence Leases

`hoi4.source.inspect`, `hoi4.source.diagnostics`, and `hoi4.catalog.query` use project leases issued by the host:

- a lease binds extension ID, version, project identity, and environment snapshot;
- it expires after 15 minutes of inactivity;
- project changes, snapshot changes, disablement, or deletion revoke it;
- lease IDs remain inside the host broker and are not exposed to the iframe;
- global concurrency is limited to 6 and per-extension concurrency to 2;
- requests have timeouts, response limits, rate limits, and cancellation;
- audits record stable metadata and result codes, not query text or file content;
- audits are retained for 30 days and can be exported or cleared by the user.

| RPC | Rate | Burst | Timeout | Maximum response |
| --- | ---: | ---: | ---: | ---: |
| `hoi4.source.inspect` | 60/min | 10 | 3 s | 256 KiB |
| `hoi4.source.diagnostics` | 10/min | 2 | 10 s | 512 KiB / 200 items |
| `hoi4.catalog.query` | 30/min | 5 | 5 s | 512 KiB / 100 items |

## 12. Installation and Lifecycle

### Installation

1. The user selects a local `.xiapack` in Settings or double-clicks it in Windows File Explorer.
2. The host checks structure, host version range, integrity, and signature policy.
3. The package is installed atomically through staging and recorded in SQLite.
4. A new extension remains installed but disabled.
5. Settings shows publisher, license, signature state, and each requested permission.
6. The user must confirm permissions before enabling it.

The Windows installer registers Xia Agent for `.xiapack`, theme packs (`.xiadev-theme`), pet packs (`.xiadevpet`), and language packs (`.xiadev-language-pack`). If another app is the default, choose Xia Agent under **Open with**. Import ordinary ZIP files and author drafts from within the app.

Double-clicking starts Xia Agent or passes the file to the running main window. The installer shows the icon, name, version, publisher, and installation progress. Review the details and choose **Install**. New themes, pets, and languages appear in their lists without changing the current selection. Local themes with scenes or a stylesheet still require confirmation.

- Unencrypted sideloads work without signing in. The installer hides pricing and purchase controls. It warns that the publisher is unverified, the file could contain viruses, and loading may fail. Only install files from trusted sources.
- For encrypted packages, Xia checks the file digest against your entitlements. **Install** stays disabled until you have access. **Buy** spends the displayed amount of MEFO vouchers immediately. For a free work, use **Claim**. Choose **Install** once access is confirmed. Insufficient funds, an outdated quote, or a failed package check prevent a charge at the old price.

### Building and submitting a work

Open the packager from **Settings → Extensions** or the Mutual Aid listing form. Choose the category and source. **Build only** saves a local copy. After signing in, you can reopen an offline draft with **Use an encrypted draft**.

Choose **Build and submit for review**, describe the work, check the account and review services, and confirm both the release agreement and the review authorization. The packager signs and encrypts the work and uploads the review materials automatically. If the upload fails, keep the window open and choose **Retry upload** to reuse this build.

Check **Mutual Aid → My works** for progress and complete your listing after verification. For self-distribution, share only the generated .xiapack and enter its HTTPS download link. The packager also uploads the finished package for official distribution. An administrator makes the final decision.

### Package icons

In Xia Agent Packager, use **Choose icon** to select a PNG, JPEG, or WebP image up to 4 MiB. Xia preserves the aspect ratio and embeds a PNG thumbnail with a maximum edge of 80 pixels. The icon remains visible before an encrypted package is unlocked. The dismiss button next to the icon restores the default.

The installer prefers the embedded icon. For a plain plugin, it can also use `icon.png` or `ui/icon.png` covered by the integrity index. Pet packs can supply the preview declared in their manifest. A built-in category glyph appears when no usable image is available. Windows File Explorer shows a file type icon for each extension.

### Update

The current update flow uses another local package selected by the user. An update must have the same extension ID, a strictly newer SemVer, and pass the full installation validation. If permissions are unchanged, enabled state can be preserved. Added, removed, or altered permission globs disable the new version until the user confirms again. A failed update rolls back the old package and registry state.

### Disable and Remove

Disabling revokes domain leases and removes runtime contributions. Removal first moves the package to a temporary trash location, then deletes the registry row in a transaction. Failure triggers restoration where possible.

## 13. Current Implementation Boundary

### Extensions in the top bar

The Extensions menu lists the active project's extensions, related editors and workbench tools. Under More, users can choose the project's default provider for a section or toggle a panel for the current file on its selected layer. Manage extensions opens the installation and permissions page. Keep these management controls out of editor panels.

The host checks project eligibility and grants first. Within an eligible project, file panels from packages that declare `modSupport` without `vanilla: true` start disabled on game files. Users can open them manually. The choice applies to that file, source layer and package version during the current project session. It leaves the project's provider preference and grants intact. Opening a panel creates no override. With `hoi4.effective-text.v1`, edits to inherited files enter a project draft for review and explicit save.

### Workbench tools and parser backends

Declare `toolsMenu` or `projectTreeContext` in `contributes.commands[].placements` to register a standalone command. The host gives a tree command the authorized selection. Commands can combine image conversion, project presets, and user-reviewed mixed-file saves. A same-path target that exists only in an inherited layer requires the host’s source-aware override workflow before a mixed batch can modify it (`XIAPACK_DRAFT_INHERITED_PROMOTION_REQUIRED`). An editor can drive a GUI preview by sending a view model and handling interaction events. A top-level `backend` can provide parsing, explanations, completion, diagnostics, and dynamic editor fields. The SDK includes a buildable texture-conversion command, required grants, and the Wasm ABI. [API 2.0 SDK](XIAPACK_BACKENDS.md)

API 2.0 can supply a Clausewitz parser under `parsers/` or replace a specific scripted definition through `contributes.implementations`. [Implementation selection and API 2.0 parser ABI](XIAPACK_IMPLEMENTATIONS.md)

Implemented:

- local install, enable, disable, update, and remove;
- manifest, host version, file integrity, and Ed25519 signature policy;
- one SQLite registry and one active version per extension ID;
- sandbox UI, independent CSP, and instance-generation checks;
- object, editor, command, validator, and exporter contributions;
- manifest-only HOI4 trigger and effect completion templates with multilingual aliases;
- permission- and file-scoped HOI4 dialect validation contributions;
- authorized reads, AST, localisation, completion, and Source Intelligence;
- host-owned drafts, top-bar saving, undo/redo, and Agent editor adaptation;
- single-file and batch preview, confirmation, backup, atomic commit, and rollback;
- a visual HOI4 Balance of Power reference editor.

Not currently exposed as public capabilities:

- marketplace, remote repositories, or automatic update feeds;
- platform publisher identity, key revocation, or trust directory;
- general-purpose Wasm background processes and third-party runtimes. Use `entrypoints.worker` for host-scheduled work or the declared native Wasm ABI for parser and editor services.
- native binaries, DLLs, shell, or arbitrary process execution;
- extension-owned network access;
- crash quotas and automatic quarantine;
- a published public npm package or process-external sidecar execution.

Future capabilities will continue to pass through the manifest, permission broker, resource limits, and host commit boundary; they will not be implemented by weakening the sandbox.

## 14. Reference Implementation

The current reference extension is a visual HOI4 Balance of Power editor. It validates the complete path from `common/bop/**/*.txt` discovery and host Clausewitz parsing through multiple BOP/side/range views, effects, modifiers, localisation, source-preserving edits, Agent drafts, fingerprint conflicts, diff, confirmation, backup, and atomic save.

The reference extension imports no XiaYu core modules and does not ship another Clausewitz parser. It depends only on the public RPC shape, which defines the XIAPACK compatibility baseline.

### Country content files in AI mode

A file editor can opt in through `contributes.editors[].countryContent`:

```json
{
  "id": "custom.editor",
  "fileOpenMode": "replace",
  "filePatterns": ["common/custom/**/*.txt"],
  "countryContent": {
    "type": "custom_content",
    "directory": "common/custom",
    "extension": "txt",
    "initialContent": "custom = {}\n"
  }
}
```

The AI-mode plus menu offers New, Open file manager, and Edit TAG (country name) content. The host locates `#xiayu_agent_CHI_custom_content.txt` through the existing path index and disables the country action when no matching file exists. Creation uses the shared document draft, review, and save flow; existing files are never replaced by the initial template. For an opened country file, `host.getContext().countryContent` includes its `tag`, `type`, `extension`, and `file`.

When bound content creates YML through the shared localisation writer, the default is `localisation/simp_chinese/xiayu_agent_CHI_l_simp_chinese.yml`. The TAG comes from the bound source file and the locale from the actual write language. Explicit destinations and existing localisation ownership take priority. Professional mode and the standalone YML editor retain their original defaults.

Use lowercase ASCII letters, digits, and underscores for `type`, and a project-relative directory for `directory`. This capability requires `filePatterns`, excludes augment editors, and grants no extra file permissions. Undeclared plugins and all professional-mode menus keep their existing behavior. Built-in traits use `#xiayu_agent_CHI_trait.txt`; OOB uses `#xiayu_agent_CHI_oob.txt` and updates its country-history references. Built-in map, radio, country history, ideology, bookmark, standalone YML, GFX, and technology editors do not use TAG filename binding.

## Selecting data and editing steps in Guided opening

Declare an entry in `contributes.implementations`. Here the plugin has already registered the editor `example.details`. A national spirit click supplies an object ID. The plugin chooses a single catalog item, a window, and a button action. Grant `hoi4.catalog.query` and scope `project.read` to the object files and GUI file. The example expects the window, label and button in the project. Handle RPC errors at the call site and call the returned unsubscribe function on disposal.

```json
{
  "id": "inspect-effect",
  "kind": "scene",
  "target": "example.opening.details",
  "implementation": "example.details",
  "routes": [{ "mechanism": "spirit" }],
  "opening": { "scope": "country", "presentation": "popup", "driver": true }
}
```

```js
async function openDetails(client) {
  const { tag, selection } = await client.editor.previewContext()
  if (!selection?.id) return client.hoi4.gui.setPreview(null)
  const { items } = await client.hoi4.catalog.query({
    kind: 'idea', initialIds: [selection.id], limit: 1
  })
  const idea = items.find(item => item.id === selection.id)
  if (!idea) return client.hoi4.gui.setPreview(null)
  const view = text => ({ controls: { title: { text } } })
  const { previewId } = await client.hoi4.gui.setPreview({
    file: 'interface/details.gui', window: 'details',
    mode: 'plugin-driven', viewModel: view(idea.title)
  })
  return client.hoi4.gui.onInteraction(async event => {
    if (event.control === 'show_tag') {
      await client.hoi4.gui.updatePreviewViewModel({ targetId: previewId, viewModel: view(tag) })
    }
  })
}
```

**Edit text in a preview**

In a `plugin-driven` preview, supply `text` and `editableText: true` on your own control to enable direct editing. Supply `tooltip` and `editableTooltip: true` to allow clicks inside the tooltip after a five-second hover pins it. Both switches default to off and require the corresponding string on that same control patch.

Press Enter to start a new line. Press Ctrl+Enter or click ✓ to submit. Leaving the field also submits the edit. Escape cancels it. Enter during IME composition only confirms the candidate. Before submission, Ctrl+Z undoes changes in the field and Ctrl+Y or Ctrl+Shift+Z redoes them. The top bar's Undo and Redo buttons also act on the field. The plugin receives an edit event only on submission.

The tooltip body supports rich text editing in place. Right-click a selection to change its color, insert an icon or clear formatting. Shift+Enter inserts a line break. When `field === 'tooltip'`, `value` preserves HOI4 formatting codes and line breaks, as in `'§YPort§!\nCapacity'`. Pass the string back as `tooltip` without converting it to HTML.

The preview owner receives a `text_edit` event through `onInteraction` with `field`, `value`, `previewId`, `layerIndex` and `control`. Rows also include `listId` and a zero-based `rowIndex`. Validate the proposal and publish the complete updated layer. This example assumes your plugin already holds `previewId`, `viewModel` and `client`, and the window has a uniquely named text control called `caption`.

```js
viewModel.controls.caption = {
  text: 'Harbor', editableText: true,
  tooltip: 'Port capacity', editableTooltip: true,
}
await client.hoi4.gui.updatePreviewViewModel({ targetId: previewId, viewModel })
const unsubscribe = client.hoi4.gui.onInteraction(async event => {
  if (event.event !== 'text_edit' || event.previewId !== previewId ||
      event.layerIndex !== 0 || event.control !== 'caption' || event.listId !== undefined) return
  if (!event.value.trim()) return
  viewModel.controls.caption[event.field] = event.value
  await client.hoi4.gui.updatePreviewViewModel({ targetId: previewId, viewModel })
})
```

Publishing updates the preview only. For persistence use the authorized draft and review workflow. The event grants no file access, host localisation access or additional write permissions.

- Fields within a route are conjunctive. Any route may match. Use `mechanism` for a binding kind or field path, `file` with `window` for GUI sources, or `script` with `id` for a scripted GUI. Narrow any of these by `control`. Right click retains the source menu. Unclaimed controls keep their existing behavior.
- Omit both `action` and `target` to open the declaring implementation. Use `editor` with a standalone or replacement editor ID, or `scene` or `section` with an implementation ID from this package. Use `builtin` with an `openingBuiltin` target and optional `field` or `objectId`. For example, choose `politics` for `country-history` or `script` for `gui-source`.
- The default trigger is `click`. Both `doubleClick` and `contextMenu` allow normal left-click browsing. An explicit implementation preference takes priority. Ambiguous actions show a chooser. Read `(await client.editor.context()).opening?.selection` for the control, window, optional `instanceId`, `sourceText` and `dynamicRow`. Rows include an index and optional key, listName and safe integer value. Sorted row indices cannot identify objects reliably.
- The default section mode is `augment`. With `mode: "replace"`, the built-in region is suspended after the view is ready. Failure, layer deactivation or a temporary switch restores it. Temporary switches preserve the project preference. A scene targeting e.g. `hoi4.preview.decision` can replace a full page with `opening.gui`. Users can turn off automatic opening and launch a window manually.
- `canvas` matches readable GUI files, windows and named controls. Use `visible`, `controls` and initial state scoped to the script and window. HTML and style injection are unavailable. Add this fragment to an implementation, grant `project.read` for both files and declare the target editor.

```json
{
  "routes": [
    { "file": "interface/advisor.gui", "window": "council", "control": "row", "trigger": "contextMenu", "action": "editor", "target": "dev.example.rules" },
    { "file": "interface/advisor.gui", "window": "council", "control": "title", "trigger": "doubleClick", "action": "builtin", "target": "localisation" }
  ],
  "canvas": [{
    "file": "interface/advisor.gui", "window": "council",
    "controls": { "old_tab": false },
    "runtime": { "scriptedGui": { "file": "common/scripted_guis/council.txt", "id": "council" },
      "state": { "flags": { "ready": true }, "variables": { "page": 1 } } }
  }]
}
```

- `client.editor.previewContext<XiapackOpeningContext>()` gives the scope, date, TAG, DLC, source layer and optional selection. A manual launch may have no selection. With the appropriate permissions use `client.project.readText({file: item.sourceFile, scope: 'effective'})` and `project.projectBlocks` for the selected file. Persistence profiles, draft versions and review still apply.
- For a known window use `opening.autoOpen` and `opening.gui` with `file` and `window`, or up to eight `layers`. Every layer and script must be readable. Configure parent mounting, `runtime.scriptedGui`, initial flags, variables and arrays under `runtime.state`, and `runtime.start` in the plugin. Set `presentation` to `page` for a page. Drivers can end the current step with `setPreview(null)`.
- Choose `country` or `bookmark` for `opening.scope`. Bookmark context adds the stage, scenario ID and occurrence, and the selected country key. To edit the active document, register an `editor-section` for `hoi4.bookmark.opening` or one of the five country history slots in the manifest catalog. Use `editor.context()` and bind the document input boundary. Users can enable the plugin on a game source for the current document.

### Image handoff, animated strips and map editing

The Motion Atlas example in `examples/xiapack-motion-atlas` uses a standalone editor, an inspector and two native map tools.

* Declare `mediaReceiver: true` on a standalone editor or an augment editor with a `builtin` object placement and request `host.localFile.import`. Subscribe to `media.onHandoff`, then call `media.takeHandoff()` at startup and on notification. Only the selected visible editor can consume the ordered, approved images once. Each result includes a session-scoped blob handle, name, byte count, digest, MIME type, dimensions and order. Release unused handles.
* A visible view with `ai.image.generate` can call `client.ai.generateImage({prompt, n: 2, aspect: "3:4", transparent: true, signal})`. Handle `notConfigured`, `cancelled` and `approved`. The host asks before sending the prompt and again before releasing the selected results. Only approved replies contain `images`. Request one to four images. Generation is limited to one active call and four starts per minute per generator.
* In template mode pass ordered `selectedFiles` from the picker or handoff. The limit is 128 inputs and 32 MiB combined. A single animated GIF, WebP, APNG, MP4 or WebM can supply a timed sequence. Add `animation: {frameCount: 90, fps: 15, overlayStep: [0,7]}` to a 156 × 210 output. Optional `startMs` and `endMs` bound sampling. Source frames and frame styles cycle independently. `pan`, `zoom`, `flipX` and `flipY` adjust the common crop. The result supplies `width`, `height`, `noOfFrames`, a blob and animation preview. Each dimension is at most 16384 and decoded pixels must fit 64 MiB. PNG, TGA, BMP and DDS use the host codecs. `media.transcodeAudio` can convert MP3, FLAC, M4A, WAV, Ogg or a local video audio track to 44100 Hz Vorbis or PCM WAV.
* Use `client.role === 'builtin'` for an object panel. Only its visible, current instance can receive a handoff in place or use `ai.generateImage`. Changing the selection or project invalidates the delivery.
* `overlayStep` uses exact signed pixels per frame. For a seamless loop each step times the frame count must be divisible by its frame dimension. A vertical step of 7 across 90 frames covers exactly three cycles at 210 pixels high. A step of 1 jumps at the seam.
* Use a GFX batch member with `frameAnimatedSpriteType`, `maskedShieldType` or `corneredTileSpriteType`. Specify `onExisting: "replace"` for an unambiguous update. The default rejects an existing name. Stage the asset, registration, script and localisation in one `draft.stageBatch` call. Review and save through the workspace.
* Set `mapModes[].editTool` to `click`, `brush` or `rectangle`. Subscribe to `hoi4.map.onEdit` and discard stale revisions. The completed gesture includes `provinceIds`, `stateIds` and `modifierKeys`. Submit non-overlapping `groups` with an id, label, color and member IDs in the final `publishColors` packet. Use the `province` object kind for an inspector. Access to state, region and victory point facts depends on read grants. Additional native object kinds include `trait`, `ideology`, `dynamic-modifier`, `mio`, `unit-naming` and `gfx`.
