# HOI4 BOP Editor xiapack example

Opening a file shows the first four lines of the host draft immediately.
The read-only preview fills the viewport and extends as you scroll. Select
Source during parsing to stay there. The editor receives the complete draft.
Localised names, object reporting and diagnostics can finish after the editor opens.
The browser's debug console records timings under `[bop] open` without file contents.

This is a real visual editor implemented entirely as an independent plugin. It
does not import or modify XIADEV core modules. Its UI uses the public SDK and
`postMessage` RPC surface:

- paged `common/bop/**/*.txt` discovery;
- direct file-editor activation when a matching project file is opened;
- core-provided Clausewitz/Jomini AST reads;
- core-provided reparsing of edited Clausewitz candidate text;
- lease-scoped source inspection and diagnostics for the active environment snapshot;
- layered localisation resolution across the active Mod, parent Mods, and base game;
- shared topbar display/target language context through `client.projectLanguage.current()` and reactive `client.projectLanguage.onDidChange(...)` updates;
- shared inline editing through `sdk.ui.mountScriptEditor` for modifiers, effects, and whole files, with the host's optional expanded editor and field AI;
- visual BOP, side, and range inspection;
- source-preserving scalar edits for BOP settings, side IDs/icons, and range bounds;
- visual-inspector editing for `modifier`, `on_activate`, and `on_deactivate` blocks;
- overlap, gap, bound, and range-order diagnostics;
- source mode for whole-file edits and unknown fields;
- host-owned AI document editing through `editor.document.update`, with the same dirty draft and conflict fingerprint used by manual edits;
- API 2.0 `hoi4.effective-text.v1` persistence declaration, including parent-Mod same-path materialisation;
- fingerprint conflict checks, core preview, confirmation, backup, and atomic save through the host topbar coordinator.

The visual editor deliberately does not parse Clausewitz semantics itself. The
host AST is authoritative and reparses edited effect blocks. A small source map
only locates already-parsed fields and block bodies so edits preserve comments,
unknown fields, ordering, and line endings outside the changed block.

From an extracted XIAPACK Author Kit, build and package the editor with its standalone tools:

```powershell
npm ci
if ($LASTEXITCODE -ne 0) { throw 'Dependency installation failed.' }
node .\build-xiapack.mjs .\examples\xiapack-bop-editor
if ($LASTEXITCODE -ne 0) { throw 'Plugin build failed.' }
& .\scripts\build\pack-component.ps1 -Source .\examples\xiapack-bop-editor\package -Output .\dist\bop-editor.xiapack -Xiapack
```

The inspector and Source mode both mount the shared HOI4 editor. Expand a field to open the host script dialog. When the host advertises `supportsScriptFieldAi`, the expanded modifier and effect fields offer AI editing. Applied text enters the existing BOP draft. The host owns preview and saving. The plugin checks `supportsEmbeddedScriptEditor` and uses Fluent text controls on earlier hosts.

The picker switches between BOP definitions in the file. The chart follows `left_side`, top-level `range` blocks, and `right_side`, with ranges ordered by position. Use the side preview selectors to inspect alternate side IDs. The default assignments are editable in Overview.

Use Edit name or Edit description in the inspector to open the host's localisation editor for the selected balance, side or range. Apply adds the entry in the project's configured write language to the same draft group. The toolbar handles review, save and undo for the group.

Use Choose icon to select a registered sprite for a side or a range transition. Range controls edit `set_power_balance_gfx` effects for the selected side within `on_activate` and `on_deactivate`. Adding an entrance sprite also restores the side's default on exit when the side declares one and the exit has no matching effect. Conditional or ambiguous effects remain editable in the inline script fields.

Use **Game preview** in the host topbar to open the selected balance in the game's `powerbalanceview` window. The plugin registers `interface/powerbalanceview.gui` through `client.hoi4.gui.setPreview` and supplies the current balance name, initial range name and side sprites. The host resolves the effective GUI and its resources using the current project's layers.

When the host exposes `hoi4.decisions.listCategory` and `hoi4.decisions.cancelCategory`, the decision panel resolves `decision_category` against the selected project or dependency and opens a decision in the host editor. When `hoi4.decisions.create` is available, New BOP Decision opens the host creation form. The decision, category registration, localisation, and `decision_category` edit enter one draft that can be reviewed and saved from the host toolbar.

Files may contain multiple dynamically named BOP root objects. The editor keeps
all roots and asks the host parser to reparse when the initial file snapshot
does not include a usable AST.

Install it from Settings → Extensions. New packages are disabled by default.
After enabling it, opening a matching `common/bop/**/*.txt` file routes that
file directly into the visual editor; no separate launcher action is required.
Enabling the package grants only the permissions shown in its manifest.
Any API 2.0 file editor that grants `project.read`, declares
`project.persistence.propose` for its file patterns, and selects the
`hoi4.effective-text.v1` editor persistence profile receives the same host-owned
AI text-draft adapter. When the effective source belongs to a parent Mod, DLC,
or the game, the host creates the same relative path in the current Mod and
never writes the inherited source. The
optional editor `agent.profile` only selects the context profile and never
grants a plugin direct filesystem access.
Source inspection and diagnostics use host-managed leases with per-plugin rate and concurrency limits. A project snapshot change revokes those leases.
Existing `.xiadev-language-pack`, `.xiadev-theme`, and `.xiadevpet` flows are
unrelated and remain supported.

Test on a disposable project. Edit a range, undo the change, then open the same file in Source to check that both views show the same draft. Review the proposed diff before saving.
