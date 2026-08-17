# XIAPACK Plugin System

**English** | [简体中文](XIAPACK_PLUGIN_SYSTEM.zh-CN.md)

XIAPACK is the third-party functional extension format for XiaYu Agent. A `.xiapack` can contribute file recognition, object types, GUI editors, commands, validators, and exporters. It cannot enter the main WebView, access the filesystem directly, or bypass the host when committing mod changes.

| Item | Current value |
| --- | --- |
| Package extension | `.xiapack` |
| Manifest schema | `xia.extension.package.v1` |
| Host API | `1.0` |
| UI runtime | Sandboxed iframe with `postMessage` RPC |
| Installation source | Local package selected by the user |
| Platform status | Closed-beta technical preview |

> The application source and standalone SDK package have not been released yet. This document describes the protocol currently implemented. The public SDK, JSON Schema, reference extension, and compatibility tests will be published when the application is stable and open sourced.

## 1. What XIAPACK Is Not

XiaYu Agent provides several extension mechanisms with different purposes and permissions:

| Format | Purpose | Executes UI code | Project file access |
| --- | --- | --- | --- |
| XIAPACK | Editors, commands, diagnostics, exports, and controlled Agent capabilities | Yes, inside a sandbox | Only through declared Host RPC permissions |
| Skill | Knowledge, instructions, and reusable Agent workflows | No | Determined by Agent tool permissions |
| Language pack | UI translations | No | No |
| Theme package | Visual themes | No | No |
| Desktop pet package | Character animation and persona data | No | No |

XIAPACK is not a Node plugin, Tauri plugin, or dynamic library. V1 rejects native payloads such as `.exe`, `.dll`, `.msi`, `.bat`, `.cmd`, `.ps1`, `.com`, and `.scr`.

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

Minimum package:

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
└─ ui/
   ├─ index.html
   ├─ extension.js
   └─ extension.css
```

Optional signed package:

```text
com.example.hoi4-editor.xiapack
├─ manifest.json
├─ integrity.json
├─ signature.ed25519
└─ ui/...
```

A `.xiapack` is a ZIP container. The installer currently enforces:

- 64 MiB maximum archive size and 64 MiB maximum unpacked size;
- at most 256 entries and at most 16 MiB per entry;
- `manifest.json` up to 256 KiB and `integrity.json` up to 512 KiB;
- no absolute paths, backslashes, drive prefixes, empty path segments, `.` or `..`;
- no symbolic links, duplicate paths, or Windows case-folding collisions;
- no native executable payloads;
- complete `integrity.json` coverage for every file except the integrity file and signature;
- SHA-256 verification while extracting, before any file reaches the installed package directory.

Packages are extracted to staging and atomically moved to:

```text
%LOCALAPPDATA%\XiaAgent\extensions\packages\<extension-id>\<version>
```

Installation state is stored in one SQLite registry beside the package root. The user's mod directory never receives extension packages, registry files, or runtime logs.

## 4. Manifest

The eventual JSON Schema is authoritative. The following is a working minimum editor declaration:

```json
{
  "schema": "xia.extension.package.v1",
  "id": "com.example.hoi4-bop-editor",
  "name": "Example HOI4 BOP Editor",
  "description": "A sandboxed Balance of Power editor.",
  "version": "1.0.0",
  "publisher": "Example",
  "license": "MIT",
  "apiVersion": "1.0",
  "host": {
    "minVersion": "0.2.0",
    "maxVersionExclusive": "1.0.0"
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
      "capability": "project.draft.propose",
      "patterns": ["common/bop/**/*.txt"]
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
| `apiVersion` | Currently `1.0` only |
| `host` | Inclusive minimum and exclusive maximum host versions, checked as SemVer |
| `games` | At least one game ID |
| `entrypoints` | UI entry must be an `.html` file below `ui/` |

`activationEvents` exists in the data model, but the runtime currently activates extensions through enabled state and contribution matching. Do not rely on it for lazy-activation semantics yet.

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

Signing is optional:

1. `publisherKey` in the manifest contains a Base64-encoded Ed25519 public key.
2. `signature.ed25519` contains Base64 text for the signature over the original `integrity.json` bytes.
3. The installer records the package as `verified` or `unsigned`.
4. A present signature with a missing key, invalid encoding, or invalid signature rejects the installation.

Because the public key is carried by the manifest itself, this proves that the package content matches that key; it does not independently prove the publisher's real-world identity. A platform trust directory, key revocation, and marketplace distribution are not public capabilities yet.

## 5. Permission Model

Permissions are denied by default. Undeclared RPC methods return a permission error. File-scoped capabilities must also match a declared glob.

| Capability | Scope | Effect |
| --- | --- | --- |
| `project.read` | `patterns` required | Page and read matching UTF-8 project text |
| `project.draft.propose` | `patterns` required | Propose single-file or batch text drafts for matching paths |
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
| `validators` | Report structured diagnostics |
| `exporters` | Produce data saved to a user-selected location |

Command, validator, and exporter IDs must be namespaced by the extension ID, for example `com.example.hoi4-bop-editor.validate`.

Editor open modes:

| Mode | Behavior |
| --- | --- |
| `standalone` | Independent workspace entry without a current file |
| `replace` | Primary editor for matching files, ahead of built-in routing |
| `augment` | Adds a side panel while preserving the original editor |
| `fallback` | Handles the file only when no higher-priority replacement matches |

When several extensions match, `priority` sorts them from highest to lowest. The valid range is -1000 to 1000.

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

Extensions cannot initiate HTTP or WebSocket requests. Host communication is limited to `xiadev-extension-v1` `postMessage` RPC. Each frame receives an independent `instanceId` and increasing `generation`; stale frames and forged instance messages are rejected.

## 8. Host RPC

The SDK exposes a generic `call(method, params)` and editor document helpers:

```js
const client = createXiapackRpcClient()

const context = await client.editor.context()
const snapshot = await client.call("project.readText", {
  file: context.file,
})

await client.editor.updateDocument({
  file: context.file,
  content: nextContent,
  expectedFingerprint: snapshot.fingerprint,
  dirty: true,
})

client.editor.onRestore(({ content, dirty }) => {
  // Respond to host undo, redo, or draft restoration.
})
```

### 8.1 Current RPC Surface

| Method | Description |
| --- | --- |
| `host.getContext` | Game, locale, extension, editor, current file, document draft, and domain snapshot |
| `host.updateDocument` | Update the host-owned current document draft |
| `host.clearDocument` | Discard the current document draft |
| `project.listFiles` | Page paths matching an authorized glob, up to 500 per page |
| `project.cancelList` | Cancel a running enumeration |
| `project.readText` | Read authorized UTF-8 text and its SHA-256 fingerprint |
| `hoi4.clausewitz.parse` | Parse candidate text with the host parser |
| `hoi4.localisation.resolve` | Resolve up to 256 localisation keys |
| `hoi4.script.complete` | Request HOI4 script completion |
| `hoi4.source.inspect` | Inspect source semantics at an offset |
| `hoi4.source.diagnostics` | Request file diagnostics |
| `hoi4.catalog.query` | Query modifier or trait catalogs, up to 100 items per page |
| `draft.proposeText` | Preview and request a single-file commit |
| `draft.proposeBatch` | Preview and request a batch of up to 64 files |
| `validator.report` | Submit up to 500 diagnostics within the declared scope |
| `exporter.produce` | Produce export data for a user-selected destination outside the project |

Project text and candidate script payloads are limited to 2 MiB; one host document session is limited to 8 MiB. Use paging, summaries, or domain catalog RPC for large projects.

## 9. Host-Owned Document Sessions

File editors do not implement their own save protocol. After `host.updateDocument`, the draft enters a project-isolated host session and automatically participates in:

- top-bar Save, Save All, and dirty state;
- close-tab confirmation;
- undo and redo, with up to 10 snapshots per document;
- current-editor context for the Agent;
- project-switch isolation;
- fingerprint conflict detection;
- incremental project refresh after a successful save.

The host sends undo, redo, and restored content back to the extension through `document.restore`.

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

1. The user selects a local `.xiapack` in Settings.
2. The host checks structure, host version range, integrity, and optional signature.
3. The package is installed atomically through staging and recorded in SQLite.
4. A new extension remains installed but disabled.
5. Settings shows publisher, license, signature state, and each requested permission.
6. The user must confirm permissions before enabling it.

### Update

The current update flow uses another local package selected by the user. An update must have the same extension ID, a strictly newer SemVer, and pass the full installation validation. If permissions are unchanged, enabled state can be preserved. Added, removed, or altered permission globs disable the new version until the user confirms again. A failed update rolls back the old package and registry state.

### Disable and Remove

Disabling revokes domain leases and removes runtime contributions. Removal first moves the package to a temporary trash location, then deletes the registry row in a transaction. Failure triggers restoration where possible.

## 13. Current Implementation Boundary

Implemented:

- local install, enable, disable, update, and remove;
- manifest, host version, file integrity, and optional Ed25519 verification;
- one SQLite registry and one active version per extension ID;
- sandbox UI, independent CSP, and instance-generation checks;
- object, editor, command, validator, and exporter contributions;
- authorized reads, AST, localisation, completion, and Source Intelligence;
- host-owned drafts, top-bar saving, undo/redo, and Agent editor adaptation;
- single-file and batch preview, confirmation, backup, atomic commit, and rollback;
- a visual HOI4 Balance of Power reference editor.

Not currently exposed as public capabilities:

- marketplace, remote repositories, or automatic update feeds;
- platform publisher identity, key revocation, or trust directory;
- extension dependency resolution;
- WASM or another background compute runtime;
- native binaries, DLLs, shell, or arbitrary process execution;
- extension-owned network access;
- crash quotas and automatic quarantine;
- a stable public SDK package or final compatibility guarantee.

Future capabilities will continue to pass through the manifest, permission broker, resource limits, and host commit boundary; they will not be implemented by weakening the sandbox.

## 14. Reference Implementation

The current reference extension is a visual HOI4 Balance of Power editor. It validates the complete path from `common/bop/**/*.txt` discovery and host Clausewitz parsing through multiple BOP/side/range views, effects, modifiers, localisation, source-preserving edits, Agent drafts, fingerprint conflicts, diff, confirmation, backup, and atomic save.

The reference extension imports no XiaYu core modules and does not ship another Clausewitz parser. It depends only on the public RPC shape, which defines the XIAPACK compatibility baseline.
