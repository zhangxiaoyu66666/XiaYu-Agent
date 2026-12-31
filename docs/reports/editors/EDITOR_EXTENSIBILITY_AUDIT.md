# Editor Extensibility Audit

## Result

The editor platform now has a supported path for community maintenance when Paradox changes a text syntax or introduces a new HOI4 object form. A XiPack can recognize the files, replace or augment the editor, parse either the host AST or raw text, publish objects into project search, select an exact object for the Agent, and submit host-owned drafts without changing core editor code.

This is an extension boundary, not a bypass. Project roots, Mod layers, permissions, fingerprints, previews, backups, atomic writes, undo, tab disposal, and the top bar remain owned by the host.

## Audited boundaries

| Boundary | Shared contract | Community adaptation path |
| --- | --- | --- |
| Editor discovery and launch | `EditorContributionRegistry` | XiPack runtime providers enter the same registry as built-ins; no parallel launcher list |
| File routing | `contributes.editors[].filePatterns` plus `replace`, `augment`, or `fallback` | A package can take ownership of a new or changed file family without a core route |
| Syntax acceptance | `contributes.hoi4Dialects` | `host-ast` keeps full parsing; scoped `structural` mode permits host-unknown forms while retaining quote/brace and write safety checks |
| Parsing | `hoi4.clausewitz.parse`, RFC 9535 object providers, or sandbox-side raw-text parsing | New fields use host AST/JSONPath; host-incompatible syntax can be parsed by package UI code after `project.readText` |
| Project object model | `objectProvider.scan` and `objectProvider.report` | Objects are incremental, project-scoped, provider-scoped, bounded, and visible to global search |
| Editor lifecycle | `EditorCapabilityRegistry` plus editor contribution facets | Source, localisation, GFX, GUI, object workspaces, structured built-ins, and XiPack editors share save, Save All, dirty state, undo/redo, close, disposal, launcher, and top-bar command behavior |
| Workspace rendering | `workspace` and `workspace.aside` facets in `EditorContributionRegistry` | Built-in focus/event/spirit/character/decision workspaces and XiPack standalone/augment editors resolve through one registry; no private wrapper or second route table |
| Agent context | `host.setSelection` plus the XiPack Agent adapter | A package-selected object becomes the exact Agent target instead of a generic document |
| Text persistence | shared `SourceTextCodec` | UTF-8/BOM, UTF-16, Windows-1252, and original line endings are preserved through preview and commit |
| Binary assets | `project.readBinary` and `draft.proposeBinary` | Scoped chunk reads and confirmed binary drafts cover future asset formats without direct filesystem access |
| Validation/export | validator and exporter contributions | Package-specific diagnostics and exports remain scoped to declared files and permissions |

## Future Paradox syntax recipe

1. Declare only the affected file globs and request `project.read` plus the needed draft permission.
2. Add a `structural` HOI4 dialect for those globs if the current host AST rejects the new form.
3. Contribute a replacement or augmentation editor.
4. Use the host AST and RFC 9535 extractor when the grammar is still parseable. Otherwise read the authorized text in the sandbox and use the package's own parser.
5. Publish parsed objects through `objectProvider.report`; call `host.setSelection` when the user changes selection.
6. Update the host-owned document session or propose a text/binary draft. The host performs preview, conflict checks, confirmation, backup, atomic commit, refresh, and undo integration.

## Deliberate limits

- XiPack does not load native DLLs, start processes, call arbitrary Tauri commands, or write files directly.
- `structural` mode is not semantic validation. The package owns the semantics of syntax unknown to the host, while the host keeps structural and transaction safety.
- Declarative `hoi4-ast-jsonpath` providers require a host-parseable AST. A package adapting an incompatible grammar must use a `ui` provider and publish its own parsed objects.
- Core project layering and writable-target resolution remain host services so an extension cannot silently write a parent Mod, DLC, or game file.

These limits keep a future compatibility package installable and removable without turning it into an unrestricted core patch.
