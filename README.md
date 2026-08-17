# XiaYu Agent

**English** | [简体中文](README.zh-CN.md)

[Official Website](https://trotskyism666.cn) · [Closed Beta Application](https://wj.qq.com/s2/27509788/5yiv/) · [hoi4skill](https://github.com/zhangxiaoyu66666/hoi4skill)

XiaYu Agent is a Windows desktop AI workspace for local projects and *Hearts of Iron IV* mod development. It brings project navigation, script intelligence, structured editors, AI collaboration, diagnostics, and guarded file writes into one local runtime backed by real project files, dependency mods, DLC, and the game installation.

> XiaYu Agent is currently in closed beta. This repository publishes the technical documentation first. The complete application source code will be released under the MIT License after the runtime and public interfaces are stable. The independently maintained [hoi4skill](https://github.com/zhangxiaoyu66666/hoi4skill) project is already open source.

![XiaYu Agent workspace](https://static.trotskyism666.cn/xia-agent-object-storage-20260816-212602/screenshots/%E5%B7%A5%E4%BD%9C%E5%8C%BA.webp)

## Design Goals

XiaYu Agent is not designed to merely produce plausible-looking HOI4 snippets. It addresses the engineering problems around real mod projects:

- resolve definitions from the current mod, dependency mods, DLC, and the base game;
- preserve source layers, override relationships, and writable targets;
- provide the Agent with the active project, file, object, draft, and diagnostic context;
- turn model output into changes that can be previewed, validated, reverted, and explicitly saved;
- keep file opening, search, completion, and editing responsive in large mods;
- expose shared domain capabilities to specialized editors, validators, and external AI tools.

## Architecture

```mermaid
flowchart LR
    A["Local project / dependency mods / DLC / base game"] --> B["Project Session"]
    B --> C["Inventory and effective-layer resolution"]
    C --> D["HOI4 domain indexes"]
    D --> E["Source and structured editors"]
    D --> F["Agent context and domain tools"]
    E --> G["Draft / Preview"]
    F --> G
    G --> H["Validation and conflict detection"]
    H --> I["Current-mod write transaction"]
    I --> J["File watcher and incremental rebuild"]
    J --> B
```

The system is divided into six primary boundaries:

| Boundary | Responsibility |
| --- | --- |
| Desktop Runtime | Tauri windows, local capabilities, child processes, operating-system integration, and release packaging |
| Project Session | Project lifecycle, inventory, paged directory access, search, drafts, and change watching |
| Resource Layer | Effective resources across the current mod, dependency mods, DLC, the base game, and `replace_path` |
| HOI4 Domain | Script semantics, object catalogs, references, localisation, GFX, maps, and structured patches |
| Editor Runtime | Tabs, top-bar actions, undo/redo, preview, diagnostics, saving, and lifecycle cleanup |
| Agent Runtime | Conversations, context snapshots, domain tools, cancellation, draft generation, and evidence reporting |

## HOI4 Resource Layers

A plain text editor only sees file paths. In HOI4, the actual meaning of an object depends on load order and override rules. XiaYu Agent retains the source identity of each effective resource and resolves the configured project layers as follows:

```text
Current mod
  ↓ overrides
Dependency mods, in load order
  ↓ override
DLC
  ↓ overrides
Base game
```

The resource model follows these rules:

- `replace_path` is applied before traversal, so masked lower-layer resources never enter the effective index;
- search, completion, hover, reference lookup, and validation share the same effective-resource semantics;
- diagnostics may show a masked resource as evidence, but never treat it as the active definition;
- dependency mods, DLC, and the game installation are read-only sources;
- editing an inherited object creates the smallest necessary override in the current mod;
- write targets are resolved from project identity and source provenance rather than guessed paths.

## Project Loading and Indexing

Project startup uses staged readiness:

1. establish the project identity, root, and dependency configuration;
2. restore directory state, the file tree, and the current workspace first;
3. build the file inventory and effective-resource view in Rust background tasks;
4. prepare script semantics, references, localisation, GFX, and map indexes on demand;
5. use file watching to refresh only affected index ranges.

The frontend does not scan the whole project, bulk-read files, or perform full semantic parsing. Background work uses bounded concurrency with cancellation, backpressure, deduplication, error isolation, and negative caching. Interactive work and maintenance work have separate priorities so that large indexes do not block the active file.

## Edit Transactions

Structured editors use a shared write pipeline:

```text
Parse → Draft → Preview / Diff → Validate → Commit → Reindex
```

- **Parse:** load the object from real files and effective dependency layers.
- **Draft:** keep modifications in memory instead of overwriting source immediately.
- **Preview / Diff:** show field, file, and text changes before saving.
- **Validate:** check syntax, references, assets, localisation, and domain constraints.
- **Commit:** enforce path policy, external-change fingerprints, confirmation, and atomic writes.
- **Reindex:** refresh the project tree, search, completion, and object views through one change channel.

Structured patches preserve unrelated fields, comments, ordering, and line endings where possible. Undo, redo, dirty state, and top-bar actions are managed by the shared editor lifecycle; closing or switching editors clears their actions, events, and asynchronous work.

## Agent Context

The Agent does not receive an entire project dump. Each task assembles only the context it needs:

- the active project and resource-layer configuration;
- the current file, selection, and structured object;
- unsaved drafts and their revisions;
- related definitions, callers, localisation, and asset evidence;
- current diagnostics, save capabilities, and writable boundaries.

Domain tools query the real project; the model interprets the request and produces a draft. Tool results retain file, object, and source information. Final changes still go through the edit transaction, so the Agent cannot bypass preview and save policy to write into dependency layers.

## Specialized Workspaces

| Domain | Current capabilities |
| --- | --- |
| National focuses | Tree structure, prerequisites, effects, references, icons, localisation, and source |
| Events and decisions | Object editing, cross-file references, call relationships, localisation, and asset checks |
| Country content | Country history, national spirits, characters, portraits, ideologies, and tag catalogs |
| Military systems | Units, OOB, division templates, equipment requirements, traits, and deployment data |
| Technology and industry | Technology trees, dynamic modifiers, military industrial organizations, and script semantics |
| Maps | Provinces, states, strategic regions, supply, victory points, ownership, and map resources |
| Localisation | YML keys, colors, icons, variables, dynamic text, translation drafts, and safe write-back |
| Assets | GFX, flags, GUI, DDS, TGA, images, audio, and radio workflows |
| Source code | Completion, hover explanations, definition navigation, references, and structured diagnostics |

Files that do not have a structured workflow can always be opened in the source editor. Structured and source modes share drafts, diagnostics, and save state.

## Project Validation

The validator supports two explicit scopes:

- **Current file:** validates the unsaved editor draft.
- **Entire project:** validates the current mod while resolving references against effective dependency layers.

Diagnostics include severity, file, line, and evidence provenance, and can navigate back to the relevant source. The validator, editors, completion system, and Agent tools use the same domain indexes to avoid conflicting answers across entry points.

## Extension Interfaces

### MCP

XiaYu Agent exposes HOI4 project search, object reads, script diagnostics, GFX, localisation, and other domain capabilities to compatible clients. It can also connect to external MCP servers.

### Skill

Standard `SKILL.md` directories and ZIP archives can be installed, updated, removed, and loaded at runtime. Ordinary Skills provide professional workflows to the Agent; Template Skills bind structured writing contracts to a project. See [Skill System](docs/agent-skill-system.md). The open-source [hoi4skill](https://github.com/zhangxiaoyu66666/hoi4skill) project is a production example.

### XIAPACK

XIAPACK extends file recognition, editors, diagnostics, exporters, commands, and controlled Agent tools. Extensions reach project capabilities through the Host API and reuse the host permission, draft, and commit pipeline instead of bypassing file boundaries.

See [XIAPACK Plugin System](docs/XIAPACK_PLUGIN_SYSTEM.md) for the package format, permissions, sandbox, RPC surface, and lifecycle.

### Desktop Pets and Themes

Desktop pet packages use `.xiadevpet` and contain a fixed animation atlas, nine runtime states, and an optional default persona. Theme packages use `.xiadev-theme` and are limited to approved color tokens and image slots. Neither format executes arbitrary code.

- [Desktop Pet Package Guide](docs/xiadevpet-package-format.md)
- [Theme Package Guide](docs/xiadev-theme-pack.md)

## Technology Stack

| Layer | Technology |
| --- | --- |
| Desktop | Tauri 2, Rust, WebView2 |
| UI | Vite 8, ES modules, Fluent UI Web Components |
| Editors | CodeMirror 6, Monaco Editor |
| Async / Parallel | Tokio, Rayon, bounded background scheduling |
| Agent | OpenCode runtime, MCP SDK, Skill runtime |
| Media / Search | FFmpeg, FFprobe, ripgrep sidecar |

Windows releases bundle the compiled frontend, Agent runtime, and required sidecars. End users do not need Node.js, npm, or Bun; those tools belong only to source development and builds.

## Data and Network Boundaries

- Project scanning, indexing, drafts, editing, and writes run locally.
- The application does not require uploading an entire mod to XiaYu servers.
- With a local model, inference can remain on the user's machine.
- With a cloud model, only the conversation and project context selected for the current task are sent to the configured provider.
- External MCP servers, model providers, and extensions have independent data boundaries determined by what the user enables.

## Public Status

| Component | Status |
| --- | --- |
| XiaYu Agent for Windows | Closed beta |
| Technical documentation | Published incrementally |
| Application source code | Full release after stabilization |
| [hoi4skill](https://github.com/zhangxiaoyu66666/hoi4skill) | Open source |
| Editors for other Paradox games | Extension points only; not released as complete products |

When the application source is released, this page will include a reproducible development environment, build commands, test matrix, contribution workflow, and release validation. Until then, it intentionally does not publish build instructions that cannot be verified from public source.

## License

XiaYu Agent is available under the [MIT License](LICENSE). The public documentation and the application source code released after stabilization use this license.

Third-party dependencies, game names, mod content, images, fonts, audio, and other assets retain their respective ownership and license terms.

## Unofficial Project Notice

XiaYu Agent is an independent, unofficial modding tool and is not affiliated with Paradox Interactive.

This project does not include, provide, or redistribute *Hearts of Iron IV*, third-party mod assets, or other proprietary game content. Follow the relevant licenses and community rules when using third-party code, artwork, settings, translations, or mod content.
