# XiaYu Agent User Manual

[简体中文](USER_MANUAL.zh-CN.md) · [Documentation index](../README.md)

Updated December 31, 2026.

XiaYu Agent is a Windows workspace for local projects and HOI4 Mods. This manual covers opening projects, using each editor, reviewing drafts, and saving files. Other game domains are still under development and do not provide the complete HOI4 editing workflow.

## Contents

- [AI Mode and Professional Mode](#ai-mode-and-professional-mode)
- [Getting started](#getting-started)
- [Shared editing workflow](#shared-editing-workflow)
- [HOI4 editors](#hoi4-editors)
- [File and shared resource editors](#file-and-shared-resource-editors)
- [Properties validation review and export](#properties-validation-review-and-export)
- [Extension editors](#extension-editors)
- [AI collaboration and settings](#ai-collaboration-and-settings)
- [Common questions](#common-questions)

## AI Mode and Professional Mode

**Choose AI Mode when you want XiaYu to help find what needs changing. Choose Professional Workbench when you want to open files and edit them directly.** Both modes open the same HOI4 Mod.

| What you want to do | AI Mode | Professional Workbench |
| --- | --- | --- |
| Where to start | Select a scenario and country, then open the focus, decisions, or research view from the game interface. Use **＋** in the workspace tab bar to find other editors. | Open a file from the project tree on the left, then select the focus, event, character, or other object to edit. Open tools such as the map editor from **＋** in the tab bar. |
| Who edits | XiaYu helps locate files, explain references, and prepare a draft. Guided flows ask you to choose details such as the country or territory. You can continue editing the draft yourself. | Edit directly in the focus canvas, property forms, map tools, or source editor. For AI help, left-click **Sidebar** on the ribbon. |
| When to configure a model | Configure one in **Settings → AI & Models** before asking XiaYu to investigate, diagnose, or generate content. | Open and edit files directly. Configure a model when you want to use the AI pane. |
| How to write changes | Inspect the files and differences in the draft, then apply it to the workspace and save. | Edit the objects, then use the top bar to review the affected files and save. |

**Open or switch modes.** From Home, select **Hearts of Iron IV IDE**, choose a mode, then continue, create, or open a Mod. Right-click the project tab to switch between **AI Mode** and **Professional Mode**. Wait for any active AI task to finish first.

**Sidebar.** Left-click **Sidebar** at the far left of the title bar to show or hide the AI pane. In Professional Mode, right-click the same button to toggle the file tree. From left to right, the icon shows the file tree, AI pane, and workspace. Open side panes are lightly shaded. In AI Mode, the icon shows just the AI pane and workspace. A dot appears at the top right when all side panes are closed.

**Ribbon.** Collapse the ribbon to keep just the icons, or expand it to show their names.

**Customize the title bar.** Choose **⋮ → Customize title bar** and start with **Default**, **Compact**, or **All**. Toggle individual buttons, drag a row, or use its arrows to reorder it. With a row focused, press Alt + ↑ / ↓ to move it. Choose **Use theme** to apply the current theme’s icons together or **Built-in** to restore the original set. Your layout is saved locally and stays in place when you switch themes. Ctrl + K still opens search when its icon is hidden.

**Extensions.** Choose **⋮ → Extensions** at the top right. Pin an extension, then click its icon or initials in the title bar to open its commands. Choose **⋮ → Permissions and controls** next to its name to inspect permissions, disable, update, or remove it. Choose **Manage extensions** at the bottom of the list to install or re-enable an extension. Press Esc to close the panel and keep working in the current editor.

**Read while you work.** Choose **⋮ → Read the software guide** at the top right to open a separate tab. Select your project tab to return to the editor. To keep two chapters open, see [Reading the guide and sending feedback](#reading-the-guide-and-sending-feedback).

**Try the same task in both modes.** Suppose you want a focus to grant a national spirit on completion.

1. **AI Mode:** Select a country and click **Select a National Focus** under **Politics**. Pick the focus, open its edit action, and reference an existing national spirit under **Completion reward**. You can also send the country, focus, and spirit to the AI chat on the left, then review the resulting draft.
2. **Professional Workbench:** Open the file under `common/ideas/` in the project tree and find the spirit. Open the focus file under `common/national_focus/`, select the node, and reference the spirit under **Completion reward**. Then review and save.

**You can continue editing after applying a draft. Saving writes the changes to the Mod files.**

## Getting started

#### AI Mode

1. If the game location is unset, go to **Settings → Projects & files → HOI4 installation**. Click **Choose game folder** and select the folder that contains `hoi4.exe`.
2. From Home, open **Hearts of Iron IV IDE**, select **AI Mode** under **Workspace mode**, then use **Open existing MOD folder**. You may also resume a project or create one.
3. On **Choose a start**, select a bookmark and then a country. On the country workbench, open the focus, decisions, or research view. Click **＋** in the tab bar for the other editors.

#### Professional Workbench

1. From Home, open **Hearts of Iron IV IDE**, choose **Professional Workbench** under **Workspace mode**, then click **Open existing MOD folder**.
2. Expand the relevant folder in the left project tree and open the file. If the pane is hidden, right-click **Sidebar** at the far left of the ribbon.
3. Check parent Mod order and DLC before editing an effective file. In either mode, follow [From an edit to a saved file](#from-an-edit-to-a-saved-file) to check where your first edit will be saved.

## Shared editing workflow

### Reading the guide and sending feedback

#### AI Mode

On Home or in the workspace, choose **? → Read the software guide**. You can read the guide without signing in or configuring a model. For example, when adding a focus reward, search for “focus” in the contents, read the relevant steps and switch back to your project to continue the conversation.

#### Professional Workbench

Hover over a chapter and select **Open in a new tab**, or Ctrl-click or middle-click the chapter. For example, keep the focus instructions open while looking up national spirits. Each tab keeps its own search and reading position. In a narrow window, select **Guide contents** to find other chapters.

**Plugin guides.** After enabling a plugin that supplies a guide, search by plugin name or chapter title. Chapters appear under the plugin name and disappear when you disable or remove the plugin.

**Sending feedback.** Choose **? → Send feedback**. Sign in and describe your steps, the expected result and what you observed. The counter above the field shows how much of the 1,800-character limit you have used. Review the notice about local paths and diagnostics. Leave out passwords and keys, then select **Encrypt and send**.

### Sources and save targets

#### AI Mode

Open the component's file list from **＋**, then choose a file from the current Mod, a parent Mod, or the game under the corresponding source group. Confirm the source, then check the target in the save review.

#### Professional Workbench

Open the file from the left tree or find matching filenames using the top-bar search. Check the source before opening, and confirm the write target belongs to the current Mod in the save preview.

Check whether a file comes from the current Mod, a parent Mod, DLC, or the base game. The same object ID, relative path, or localisation key can exist in several layers. A search match is not necessarily the effective definition.

Editable inherited resources are saved into the current Mod, with the actual destination shown during review. Localisation targets also depend on key ownership and language. Read-only previews do not automatically create writable copies. Resolve unclear targets and conflicts using the identified file and source.

### From an edit to a saved file

#### AI Mode

Edit an object on the country workbench or open Xia's draft. Expand the changed files and review the diff before applying the draft, then save from the corresponding editor.

#### Professional Workbench

Open a file from the left tree and make the edit. Save the current file from the top bar, or use the editor's save preview to review its changes. When saving all files, check the list first.

1. Select an object and edit its fields, scripts, layout, or resources. Actions such as Apply or Add in an object window first contribute to the draft.
2. Inspect the object preview, source, or diff, including any localisation and resources that must be saved together.
3. Use the save, review, undo, and redo actions offered by the current editor's topbar. Each editor shows the actions that apply to it.
4. Confirm the destinations and changes. Resolve external file changes before proceeding. Check the save receipt and unsaved state for the result.

| Operation | Effect on files |
| --- | --- |
| Edit a field or apply an object window | Updates the draft; file saving still needs confirmation |
| Automatically save workspace drafts | Preserves editing progress for recovery; does not mean Mod files have changed |
| Confirm creation in a creation workflow | Commits the files listed in that workflow's preview; subsequent edits still need saving |
| Save the current editor | Commits that editor's save scope, which can include related text and binary resources |
| Preview an image or play audio | Reads resources only |
| Export the project | Produces an export result; does not replace saving the active document |

When closing an unsaved tab, follow its prompt to save, retain, or discard the draft. Discarding removes the relevant unsaved changes. Closing a window is not a file save.

### Languages

#### AI Mode

Open **Settings → Appearance** to change the app language. For game text, open the localisation language controls in the project top bar and choose the display and target languages.

#### Professional Workbench

Use the same top-bar localisation language controls. After opening a file under `localisation/` in the project tree, check its language folder and key before editing or saving.

### Game-style previews and object editing

#### AI Mode

Select a bookmark and country on the opening screen. On the country workbench, open the focus, decision, or research view from the game interface and select the object there.

#### Professional Workbench

Open a focus or another supported object file from the left tree. Select the object and click **Game preview / edit** in the top bar. If prompted, pick the country before entering the preview.

#### Create

1. Open a supported editor, select its file or object, and use the topbar game preview action to open a preview tab.
2. Confirm the bookmark, country, and object. Create objects through the actions provided by that page; opening a preview tab does not create a game save.

#### Edit

1. Select an object in the preview, open its editing window, and check its ID, source, and country context.
2. Apply edits to the draft before changing countries or closing the object. Check definition edits and country assignments separately.

#### Preview and check

1. Inspect text, icons, layout, and selection in the preview. Adjust preview conditions and inspect again.
2. Condition choices, popularity simulations, and music weight tests affect previews. Check actual script execution in HOI4.

#### Save

1. Use the owning object's topbar save or review action and inspect all affected files.
2. Confirm the write and inspect the result. Closing the preview is not a save; there is no independent preview game save to export.

#### Troubleshooting

- **No game preview action:** open a specific file and select an object. If the editor does not offer that action, use its own canvas, properties, or source.
- **Wrong country or old object:** check the preview tab context, resolve unfinished edits, and select the intended target before continuing.
- **Layout works but effects do not:** check triggers, scopes, assignments, and effective files, then reproduce the scenario in-game.

## HOI4 editors

### Focus trees and continuous focuses

#### AI Mode

1. Choose a start scenario and select the country you want to edit. If it is missing from the list, click **Enter map**, then search for the country's name or TAG and select it.
2. On the country workbench, open **Politics** and click the button labeled **Select a National Focus** to open that country's tree.
3. You can also use **＋ → Focus → Edit [country] content** in the workspace tab bar. To pick a different file, use **Focus → Open file manager**.

#### Professional Workbench

1. In the left project tree, expand the focus folder at `common/national_focus/` and open the `.txt` file you want to edit.
2. If the file defines several trees, select the one you want in the editor. For continuous focuses, switch to their panel and select the entry.

#### Create

1. Open the context menu on empty canvas space and choose focus creation. Confirm the target file and tree.
2. Enter a unique ID, select an available regular, shared, or joint focus type, and confirm code and localisation targets before creating. Initial position comes from the creation location; edit name and icon in properties afterward. Treat display names and script IDs separately.
3. The continuous focus panel primarily edits existing entries. Add a new continuous focus through its owning file's source structure, then select it in the panel. Creating a regular focus does not create a continuous focus.

#### Edit

1. Select a regular focus and edit text, cost, prerequisites, exclusions, and conditions. Check scopes and references when editing completion scripts.
2. Drag nodes to change position, then inspect relationships separately. Moving a node does not change prerequisites.
3. Select a continuous focus and use its context-menu edit action to change its icon, modifiers, selection and cancellation effects, availability, enable conditions, and AI weights.

#### Preview and check

1. Inspect connections and structure diagnostics for duplicate IDs, missing prerequisites, exclusions, and branch conditions.
2. Use condition panels and the available game-style preview to check text, icons, and branches. Open code explanations and reference sources for effects.

#### Save

1. Save from the topbar and review the focus file, localisation, and any GFX registration. Confirm continuous edits belong to the intended file and tree.
2. After the write, select the node again and inspect its fields and unsaved state. Check country conditions or callers to establish which country loads the tree.

#### Troubleshooting

- **New node is missing:** check the selected tree, position, filters, and branch conditions; locate by ID before creating another node.
- **Connections did not change after moving:** edit prerequisites and exclusions; position only controls layout.
- **Continuous edit targets the wrong tree:** check the panel's tree and entry, then inspect the owning source block.
- **Tree is missing in-game:** check effective files, country matching, scenario, and callers. Previewing a tree does not assign it to a country.

### Events

#### AI Mode

Click **＋ → Event** in the tab bar and choose an event file. Select the entry by ID. To follow a chain, open its first event and follow the links on the canvas.

#### Professional Workbench

Expand `events/` on the left and open the `.txt` containing the event. Select the event in the editor.

#### Create

1. Use event creation, confirm the destination file, and enter the ID and required basic information.
2. Add the title, body, picture, and needed options. Check the ID namespace against the file declaration; open source to change declarations when necessary.

#### Edit

1. Select the event and edit its trigger, immediate effects, text, and picture.
2. Select each option before editing its text, conditions, and effects. Recheck ordering after adding, removing, or rearranging options.
3. Read caller and reference warnings before deletion. When renaming an ID, check callers for the old ID.

#### Preview and check

1. Inspect line breaks, the picture, and all options in the event preview. Change the display language to check localisation.
2. Inspect effect explanations and callers, distinguishing event conditions from upstream trigger scripts. Preview does not execute the chain.

#### Save

1. Save from the topbar and review the event file and localisation for titles, bodies, and options.
2. Reopen the event after the write. Test triggers and option effects in the corresponding in-game scenario.

#### Troubleshooting

- **Raw keys instead of text:** check title, body, and option keys, write language, and the effective saved localisation file.
- **Event never fires:** check callers, event IDs, conditions, and scope in order. Successful preview does not establish that a call occurred.
- **An option affects the wrong target:** inspect that option's scope and nesting instead of changing its displayed text.

### Decisions and decision categories

#### AI Mode

Choose a country, click **Decisions** in the game view, then pick the category and decision. To open a specific file, click **＋ → Decision editor → Open file manager** and choose the decision or category file.

#### Professional Workbench

Expand `common/decisions/` and open a decision file. For a category definition, expand its `categories/` folder and open a category file. Select the decision or category to edit.

#### Create

1. Create a category when needed, confirming its ID, file, and presentation.
2. Select the owning category before creating a decision. Enter a unique ID, text, icon, and required fields. After copying, change the ID before changing content.

#### Edit

1. Edit presentation and conditions on the category. Edit visibility, availability, costs, completion effects, and other offered fields on the decision.
2. Confirm the target level before scripting. Inspect contained decisions before deleting a category.

#### Preview and check

1. Preview category and decision lists and check text, icons, and membership.
2. Check category and decision conditions separately and inspect effects and references. A hidden category can hide its decisions.

#### Save

1. Save from the topbar and review definition files and localisation. Verify the destination after copying, moving, or creating objects.
2. Reselect the category and decision after saving. Test costs and completion behavior in-game.

#### Troubleshooting

- **Decision exists but is invisible:** check category visibility, decision visibility, scenario, and country context in order.
- **Only the category text changed:** open the decision's own localisation fields and destination.
- **Copies conflict or appear duplicated:** check IDs, category membership, and source layers, not only display names.

### National spirits and ideas

#### AI Mode

Choose a country, open **Politics**, then select a national spirit icon and open its edit action. For a definition that is absent from the country's panel, use **＋ → National Spirit → Open file manager** to pick a file.

#### Professional Workbench

Expand `common/ideas/`, open the relevant `.txt`, and select the spirit or idea in the editor.

#### Create

1. Use spirit creation in the destination file or category and confirm its category, unique ID, and file.
2. Enter text, icon, conditions, and modifiers. Add the definition to the draft, then assign it through the country entry if that country should start with it.

#### Edit

1. Select a spirit and edit text, icon, conditions, and modifiers. Check modifier keys, values, and applicable targets.
2. Use country assignment operations to add, replace, or remove a spirit for one country. Editing a shared definition affects every referencing country.

#### Preview and check

1. Inspect the icon, tooltip text, and modifier presentation.
2. Inspect the assignment in country politics, checking both definition and assignment conditions. Catalog presence alone does not assign an idea.

#### Save

1. Review idea definitions, localisation, and country history, confirming whether an assignment is included.
2. Save from the topbar and inspect the country's ideas again. Inherited edits must target the current Mod.

#### Troubleshooting

- **New spirit is not on the country:** check whether only the definition was created; add or replace its country assignment.
- **Other countries changed too:** inspect the shared definition. Create a separate ID and change the target country's reference when effects must differ.
- **Missing icon or modifiers:** check GFX references, texture sources, and modifier scripts against source and diagnostics.

### Characters and portrait composition

#### AI Mode

Choose a country, then use **＋ → Character → Edit [country] content** and select the leader, adviser, or general. To edit a character that the country does not yet reference, use **Open file manager** and choose the character's file.

#### Professional Workbench

Expand `common/characters/`, open the character file, and select the character and role. Open that character's portrait editor to replace the portrait.

#### Create

1. Use character creation and confirm the ID, file, name, and required roles.
2. Open the portrait composer from a portrait action and import an image. Choose civilian, army, or navy use, required portrait sizes, filenames, and formats.
3. When creating from a country entry, check recruitment and appointment separately. A definition alone does not give a character an office.

#### Edit

1. Select a character to change roles, traits, scripts, and portrait references. Recruit, appoint, or remove them through the country workflow.
2. Adjust templates, position, scale, rotation, and flipping separately for large and small portraits. Sizes are 156 × 210 and 65 × 67; output formats include DDS, TGA, and PNG.
3. Check filenames and folders before applying the composition, then verify character references.

#### Preview and check

1. Inspect both portrait sizes for cropping, templates, and background.
2. Inspect name, role, portrait, and traits in character or country previews. Check small portrait slots even when the large image looks correct.

#### Save

1. Save through the owning workflow and review definitions, image outputs, references, localisation, and any country history changes.
2. Reselect the character after saving. Applying a composition does not itself establish that every associated file has been saved.

#### Troubleshooting

- **No leader or advisor after creation:** check recruitment, appointment, role conditions, and scenario date.
- **Small portrait missing:** check its generation, role reference, and output path.
- **Portrait stretched or cropped:** adjust scale and position on the relevant size's canvas, preview, then apply again.
- **Old portrait remains:** check the effective reference and layer, then confirm the new image was written to the reviewed path.

### Country history and parties

#### AI Mode

After opening or creating a country, choose **Open in the history editor** on the ribbon. If the country has no history file, the editor creates a draft. You can also open **Politics** and click the party area to edit party settings.

#### Professional Workbench

Expand `history/countries/` and open the `.txt` for the country's TAG. Choose **Edit history in the game view** to open that country's politics page with the current date and DLC. Check the ruling party, elections, and party support.

#### Create

1. Use creation in the country history catalog and enter a display name and unused three-character TAG. Check the suggested TAG before changing it.
2. Generate the creation preview, inspect TAG mapping, country definition, and history files, then confirm creation to enter history editing. This creates a new country skeleton and rejects existing TAGs.
3. Open existing countries' history files directly. If only history is missing, check TAG mapping and naming before adding the file through source creation.
4. Open party names from the country's politics context, select the ideology, and supply short and long names and a localisation target. This does not create an ideology type.

#### Edit

1. Edit politics, popularity, leaders, characters, ideas, technologies, and diplomacy. Distinguish initial settings from dated blocks before changing a time point.
2. Assign, replace, or remove existing ideas and advisors through assignment actions; use dedicated editors for shared definitions.
3. Check country and ideology when editing party names. Use the [ideology editor](#ideologies) for groups and subtypes.

#### Preview and check

1. Inspect politics, leader, party names, spirits, and technologies under the selected bookmark and date.
2. Check OOB references, DLC variants, and diplomacy. Recheck after changing scenarios.

#### Save

1. Country skeleton creation commits the files in its confirmed preview. For subsequent history edits, review country history alongside changed character, idea, party localisation, faction, or OOB files.
2. Inspect the same country and scenario after the write. Party name edits may be saved in localisation files.

#### Troubleshooting

- **Another scenario still has old settings:** inspect initial versus dated blocks and what that scenario reads.
- **TAG already exists:** open the existing country's files, or choose an unused three-character TAG for a new country instead of duplicating its identity.
- **Party names do not change:** check country, ideology, key, display language, and write language.
- **Advisor or spirit exists but is inactive:** check assignment and availability, distinguishing definition edits from country allocation.

### Technology trees

#### AI Mode

Choose a country and click **Research** in the game interface. You can also use **＋ → Technology → Edit [country] content**, or use **Open file manager** to pick a technology file. Then choose a category and select a node.

#### Professional Workbench

Expand `common/technologies/` on the left and open the `.txt` you need. Select the technology category and then the technology.

#### Create

1. Use root technology creation on empty canvas space, or a node's creation action to establish a parent for a successor.
2. Confirm file, page, unique ID, position, and basic fields. Check the new node's parent relationship after creation.

#### Edit

1. Select a node and edit offered year, cost, prerequisite, modifier, and unlock fields. Confirm text and icon references separately.
2. Drag to adjust layout. Set a country's starting unlocks separately in country history.

#### Preview and check

1. Inspect positions, connections, page, and icons, using the game-style preview where available.
2. Check unlocked objects, prerequisites, and diagnostics. Check definitions and country unlocks separately.

#### Save

1. Review definitions, localisation, and resources from the topbar. Include country history if starting unlocks changed.
2. Return to the page and reselect the node after saving to check fields and relationships.

#### Troubleshooting

- **Wrong page:** check the page selected during creation and the node position, then correct membership.
- **Missing connection:** check parent and path references. Placing a node below another does not establish a relationship.
- **Units report missing technology:** check the target country's unlocks at the selected date and DLC, not just the technology definition.

### Unit OOB and division templates

#### AI Mode

Choose a country, open **Deployment** in the game view, and pick the land, naval, or air branch. You can also use **＋ → OOB → Edit [country] content** or **Open file manager** to inspect another deployment file.

#### Professional Workbench

Expand `history/units/` and open the OOB file referenced by country history. Select a division template in the land view to edit its composition, or select a deployed unit to edit its deployment.

#### Create

1. If the country lacks the required OOB, create one through country history, choose land, naval, or air, enter its file ID, and check the history reference.
2. For land forces, create a division template first. Choose a destination when several source files exist. Create naval and air objects through their category entries.
3. Create units from templates and enter deployment mode to select a valid map position. Use cancel deployment to leave target selection.

#### Edit

1. Select the land, naval, or air category and target before editing names, formation, hierarchy, and offered deployment fields.
2. Set template name, priority, lock state, and naming group, then select battalions or support companies slot by slot. Inspect equipment requirements and technology warnings.
3. Use deployment actions to move units. Resolve referencing units before deleting templates; references can restrict deletion.

#### Preview and check

1. Inspect map positions, unit hierarchy, and source files. Recheck the selected variant after changing DLC.
2. Inspect template analysis and source for formation, equipment requirements, naming, and technology availability.

#### Save

1. Review OOB, naming files, and changed history references from the topbar. Confirm the intended DLC variant.
2. Reopen through the same country context after saving. The game loads the OOB referenced by history, not every file in the directory.

#### Troubleshooting

- **Invalid deployment:** check category, province type, and restrictions; cancel targeting and choose a valid location.
- **Template cannot be deleted:** locate and resolve units still referencing it instead of leaving dangling references in source.
- **Units missing in-game:** check scenario, DLC, and history references to the saved OOB.
- **Unavailable battalion or technology warning:** check unit types and country technology at the selected date.

### Unit naming

#### AI Mode

Click **＋ → Division Name Groups**, open a naming file, and select the group used by the country. To assign a name group, open **OOB**, choose the land view, and select the template.

#### Professional Workbench

Expand `common/units/names_divisions/`, open the `.txt`, and select the name group. Then check the reference from the division template.

#### Create

1. Create a naming group with a unique ID, name, and fallback format.
2. Set countries, division types, and ordered or unordered names. When opened from a template, apply the completed group to it.

#### Edit

1. Select a group in the list and edit names, fallback, lists, availability, and linked numbering.
2. Preserve required numbering expressions and inspect the preview. Check template references before deleting groups.

#### Preview and check

1. Inspect the first generated name and compare numbering with the lists.
2. Return to the template to confirm the assigned group and matching country and type conditions.

#### Save

1. Save the naming file and review template OOB references when creating or changing a group from a template.
2. Reopen both template and group after saving to verify the association.

#### Troubleshooting

- **Group is unused:** select and apply it in the template, then save that template.
- **Wrong numbering:** check fallback and linked numbering, then preview again.
- **Unavailable for particular countries or types:** check country lists, division types, and `can_use`.

### Traits

#### AI Mode

Click **＋ → Trait**, find the file for country leaders, unit leaders, or scientists, then open the trait. For an MIO branch trait, open its organization in the **Military Industrial Organization Editor** first.

#### Professional Workbench

Expand `common/country_leader/`, `common/unit_leader/`, or `common/scientist_traits/`, open the matching file, and select the trait.

#### Create

1. Choose the trait purpose and destination file, then use trait creation to enter its ID and basic information.
2. Select suitable modifiers, containers, and values in the effect picker. Create MIO traits from the organization's tree.

#### Edit

1. Select a trait and edit text and effects, checking the specific row and container when adding or removing effects.
2. Use source for complex effects. Assign traits through the character's own trait list.

#### Preview and check

1. Inspect text and effect summaries, checking percentages, numeric values, and signs.
2. Check references in the character or organization context and confirm the trait category suits its user.

#### Save

1. Save definitions and localisation, plus changed character or organization files.
2. Reselect the trait after saving and check effects and callers.

#### Troubleshooting

- **Cannot assign a trait:** check category, role, and reference field.
- **Wrong effect values:** inspect key, container, and raw value together with its display format.
- **Errors after deletion:** remove or replace the old ID at its references, then rerun checks.

### Ideologies

#### AI Mode

Click **＋ → Ideology**, open a definition file, then choose the group and subtype. To change a country's ruling party or its support, open that country's party settings from **Politics**.

#### Professional Workbench

Expand `common/ideologies/`, open the appropriate `.txt`, and select the ideology group or subtype. The country's choice is defined in its history file under `history/countries/`.

#### Create

1. Create a group with its ID, first subtype ID, color, and required text and icon.
2. Add it to the draft, select it, and add further subtypes. Groups and subtypes have distinct identities.

#### Edit

1. Select a group to edit text, color, and icon, then expand a subtype to edit it.
2. Edit rules, modifiers, and balancing parameters. Use country history for an actual country's ruling party and popularity.

#### Preview and check

1. Inspect icons, colors, and localisation. Use popularity sliders to inspect the simulated pie.
2. Check subtype references and deletion effects. Simulation does not write country starting data.

#### Save

1. Save definitions and localisation and inspect icon targets.
2. If country settings also changed, check ruling party, popularity, and character ideology references in history.

#### Troubleshooting

- **Pie changed but game popularity did not:** edit and save actual country history.
- **Character reference fails:** check whether it requires a group or subtype and confirm the ID.
- **Politics breaks after deletion:** inspect remaining country, character, and script references to the deleted identity.

### Dynamic modifiers

#### AI Mode

Click **＋ → Dynamic modifiers**, choose the definition file, and select the modifier. To change when it is applied or removed, open the focus, event, or decision that calls it.

#### Professional Workbench

Expand `common/dynamic_modifiers/`, open the `.txt` containing the ID, and select the modifier to review its effects and enabled condition.

#### Create

1. Open the destination file and use creation to enter a unique ID, icon, and basic information.
2. Add modifier values and enable and removal conditions. Arrange actual addition through a caller separately.

#### Edit

1. Select the definition and edit keys and values row by row, confirming the intended row before deletion.
2. Check scope in enable and removal conditions and use source for complex expressions.

#### Show modifier changes in reward tooltips

When a focus or event changes a variable used by a dynamic modifier, the game does not automatically list the resulting increase or decrease in the reward tooltip. The script changes the value. `custom_effect_tooltip = localisation_key` shows the expected effect to the player.

This example follows the pattern in Red Dream's `common/scripted_effects/CHI_scriptes.txt`. If `consumer_goods_factor` reads `my_consumer_goods_var`, put these lines in the focus's `completion_reward` or the event's `option` block.

```hoi4
add_to_variable = { my_consumer_goods_var = 0.05 }
custom_effect_tooltip = my_consumer_goods_change_tt
```

Define `my_consumer_goods_change_tt` in the current mod's `localisation/` YML for the target language, with text such as “Consumer Goods Factories Factor +5%”. Keep the amount and sign in sync with the script. If several rewards make the same change, put both lines in a `scripted_effect` and call it from each reward, as Red Dream does.

#### Preview and check

1. Inspect icon and effect previews alongside values and conditions.
2. Locate callers in history, events, focuses, or other scripts and inspect addition and removal paths separately.

#### Save

1. Save definitions and localisation, plus changed callers.
2. Check the effective source of the ID after saving so edits are not hidden by an override.

#### Troubleshooting

- **No country effect:** check the addition call and enable conditions.
- **Effect disappears:** inspect removal conditions and removal calls elsewhere.
- **Unexpected values:** check keys, expressions, and scope, then compare actual game variables.

### Military industrial organizations

#### AI Mode

Click **＋ → Military Industrial Organization Editor**, open an organization file, choose the organization, and select the trait node.

#### Professional Workbench

Expand `common/military_industrial_organization/organizations/`, open the `.txt`, and choose the organization by ID.

#### Create

1. Create an organization in the selected file, inspect its generated ID, then edit identity and basic properties as needed.
2. Add trait nodes with identities, positions, and prerequisites. Use the offered inherited-trait override action for local changes to inherited traits.

#### Edit

1. Select an organization to edit icons, conditions, and properties. Select a trait to edit text, position, relative position, prerequisites, and conditions.
2. Choose equipment, production, or organization containers before adding modifier values. Use tree-header editing for tree-level scripts.

#### Preview and check

1. Inspect organization and trait-tree previews for nodes, connections, and relative positions.
2. Check inheritance sources, equipment restrictions, and effect containers. Confirm the change belongs to this organization rather than a shared template.

#### Save

1. Review organization files, localisation, and resources and save from the topbar.
2. Reopen the organization and edited traits to check overrides and effects.

#### Troubleshooting

- **Inherited node cannot be edited directly:** check for the override action and avoid changing the wrong template source.
- **Bonus applies in the wrong place:** inspect containers and equipment restrictions.
- **Overlapping nodes or wrong connections:** check coordinates, relative-position targets, and prerequisites separately.

### Bookmarks and starting country lists

#### AI Mode

On **Choose a start**, right-click the scenario and choose **Edit scenario**. To edit a bookmark file directly, use **＋ → Bookmark Editor**, open the file, and select the bookmark and starting country.

#### Professional Workbench

Expand `common/bookmarks/`, open the `.txt`, select the bookmark for the relevant date, and pick the country entry.

#### Create

1. Create a bookmark with its name key, date, default country, and required scenario properties. Confirm its file.
2. Add country entries with TAGs, descriptions, and DLC conditions, arranging major, minor, and other-country entries as needed.

#### Edit

1. Select a bookmark to edit text, picture, ordering, and filters, then select country entries to edit presentation and scripts.
2. Confirm the target before removing a country entry. Removing a bookmark entry is not deleting the country itself.

#### Preview and check

1. Inspect date, default country, lists, flags, portraits, and descriptions in the opening preview.
2. Change relevant DLC and inspect entries, ordering, and filters. Actual leaders and units still come from country history.

#### Save

1. Save bookmarks and localisation. Save character, flag, or country history changes separately when made.
2. Select the bookmark in the opening entry after saving and confirm its list and date.

#### Troubleshooting

- **Added country is missing:** check list category, filters, DLC conditions, and TAG.
- **Wrong leader or flag:** inspect history, characters, and flag sources at the selected date; changing the description is insufficient.
- **Default country is not selected:** check that its TAG exists and meets entry conditions.

### Loading screen

#### AI Mode

Choose **Loading screen** on the scenario selection ribbon to edit directly in the game view. To find a particular quotation or background in the list, choose **＋ → Loading screen** on the workspace tab bar.

#### Professional Workbench

Choose **＋ → Loading screen** on the workspace tab bar. The list opens without asking for a file or country.

#### Find and edit an item

Select **Loading tips**, **Backgrounds**, or **Loading status text** on the left. Search the list on the right by text, key, or file name. Choose a row and click **Edit selection**, or click the pencil at the end of the row.

#### Loading tips

1. Choose **New tip** to add a quotation, or open an existing tip to edit its text and attribution.
2. Choose **Pin tip** to keep showing the selected quotation. Choose **Unpin tip** to resume random selection.

#### Backgrounds

1. Select a thumbnail or choose **Import background** to pick a local image. **Use for preview** changes only the current project's preview settings.
2. To include the image in the mod, choose **Create Mod background**. Check the centered crop and the list of new files. Choose **Add to draft**, then **Keep draft** or **Save to Mod**.

#### Loading status text

Select a loading stage and edit its message. Drag **Preview progress** to check the progress bar at different positions. The slider affects only the preview.

#### Check the game view

Choose **Edit in game view** on the ribbon to see the selected tip, background, and status together. Click text or the background in the game view to edit it. Choose **Back to list** to return to the current category.

#### Save text

In the text editor, choose **Preview changes** and check the localisation files and text. Choose **Create draft**, then **Save to mod** when ready. If the content changes, review the updated preview before saving.

### Opening workspace

#### AI Mode

AI Mode opens the scenario screen. Choose a bookmark and click a country to open its workbench. To edit the scenario, right-click it and choose **Edit scenario**. Choose **Enter map** to see the countries at that start date.

#### Professional Workbench

Open a country history file under `history/countries/` and choose **Edit history in the game view**. This opens the country directly, skipping country selection and map loading. Use **＋ → Map Editor** to view the map. Open a file under `common/bookmarks/` to edit the bookmark itself.

#### Create

1. Create new scenario dates and country lists in the bookmark editor first.
2. Return here to choose that bookmark and country. Use country creation for new countries; this workspace does not create an independent game save.

#### Edit

1. In AI Mode, choose a bookmark and a country. In Professional Workbench, open the game view from the country history file.
2. Select politics, focuses, technologies, units, or other objects to enter their editors. Resolve current object edits before switching countries.

#### Preview and check

1. Check date, country, DLC, flag, and leader before inspecting other objects.
2. Use the owning editor's preview and diagnostics. Map viewpoint changes are browsing state.

#### Save

1. Review and save through the editor that owns each changed object, checking affected files.
2. Return to the same bookmark and country to inspect results. Changing selection or view alone needs no separate scenario-file save.

#### Troubleshooting

- **No scenarios:** inspect bookmark files, syntax, layers, and catalog loading.
- **No country selected:** return to country selection and complete it before opening objects.
- **Wrong country content:** check country context and object files; resolve the old editing window before selecting the target.

### Map

#### AI Mode

Select a bookmark on the scenario screen and click **Enter map**. To edit the map, open **Map Editor** from **＋** in the tab bar and select a state, province, or country.

#### Professional Workbench

Click **＋ → Map Editor**, check the bookmark, date, and DLC, then select the target after the map loads. To inspect a state history script directly, open its file under `history/states/` in the left tree.

#### Create

1. Enter state creation mode, select valid provinces, fill state properties, and inspect the draft province set.
2. Use strategic-region editing to create a region with its provinces and properties. Create supply, railways, and buildings through their respective tools.
3. Use province editing and painting for new or changed provinces, confirming brush and operation first. Changing the definition table alone omits bitmaps and references.

#### Edit

1. Select the appropriate layer and tool, then the target. Distinguish provinces, states, strategic regions, and world objects.
2. Set brush radius, target, and options before painting. Read land or sea conversion and reference relocation previews before accepting.
3. Use separate terrain, river, and height tools. Check railway connectivity, building and supply placement, and river sources, mouths, and direction.

For ocean editing, choose **Ocean editing** under **Map painting** in the topbar **Edit** menu, then start painting. The dedicated ocean controls provide **Carve ocean**, **Create sea province**, **Split sea province**, and **Adjust sea boundary**. Carving affects land only; splitting stays inside the sea province where the stroke starts. To adjust a boundary, pick a destination sea province and paint into adjacent water. Height, terrain, rivers, appearance, and affected placements update together, without land-construction state, RGB, or terrain fields.

When a stroke floods an entire land province, state membership, railways, positions, and affected OOB deployments are planned in the same draft transaction. OOB deployments move to the nearest available land, while fleets require a valid port; the controls report the number of affected OOB files. Provinces with surviving land keep their OOB province IDs. Removing an entire state, unhandled victory points, or unavailable deployment destinations produces a specific blocker. Changes reach the Mod only after topbar review and save.

The ocean tool’s **Affected files** list shows the actual railway, supply, state-history, OOB, position, and raster paths changed by the stroke; expand it to see the complete list. **Convert to water** in province details remains available for direct whole-province conversion. Ocean edits share the topbar undo, redo, review, and save controls.

#### Preview and check

1. Wait for operations to enter the draft, then inspect counts, the map, and diagnostics. Confirm the operation before undoing it.
2. Inspect the file scope below, conflicts, and topology. 2D and 3D views help inspect appearance but do not replace reference and topology checks.

| Task | Operations and checks | Commonly affected files |
| --- | --- | --- |
| Provinces and land or sea conversion | Choose editing or painting tools; review brushes, topology, conversions, and reference relocation | `map/provinces.bmp`, `map/definition.csv`, and related state, position, and reference files |
| States and starting attributes | Create or adjust states, province membership, ownership, control, cores, and buildings | `history/states/`, plus localisation when needed |
| Strategic regions | Create or adjust regions and included provinces | `map/strategicregions/` |
| Terrain rivers and height | Select the terrain layer and raster tool; configure brushes and check river sources, mouths, and connectivity | The relevant files among `map/terrain.bmp`, `map/rivers.bmp`, and `map/heightmap.bmp` |
| Logistics | Use supply, railway, or adjacency tools; check provinces, paths, levels, and connections | `map/supply_nodes.txt`, `map/railways.txt`, `map/adjacencies.csv` |
| Buildings and world objects | Select an available object, change its position or properties, and check land, sea, and state constraints | Relevant building, position, or world object files shown in review |

#### Save

1. Preview and review the full draft set from the topbar. Inspect destinations and resolve conflicts before confirming.
2. Wait for the receipt and check unsaved state. Save linked land or sea changes together rather than copying a bitmap alone.
3. Inspect positions, state membership, and logistics under the same bookmark and layer. Use in-game checks for actual loading and behavior.

#### Troubleshooting

- **Tools unavailable or background only:** inspect loading stage, errors, and layer. Wait for required data before painting.
- **Cannot change bookmark:** save or discard map drafts first.
- **Expected changes missing from save:** check whether the operation was accepted, draft counts, diagnostics, and write preview. Rejected strokes are not saved.
- **Conversion affects ports or units:** inspect reference relocation and destinations, resolve blockers, and save the set together.
- **Railway or river rejected:** check adjacent provinces, endpoints, and tool feedback, correcting connectivity or topology rather than repeatedly retrying.

### Country TAGs and flags

#### AI Mode

With a country selected, right-click its flag in the politics view and choose **Edit flag**. You can also click **＋ → TAG Editor** and find the country by name or TAG.

#### Professional Workbench

Click **＋ → TAG Editor** and choose the country before editing its TAG or flag. For the underlying definitions, open the mapping under `common/country_tags/` or the definition under `common/countries/`.

#### Create

1. For a country, supply TAG, names, definite name, adjective, color, and template information and confirm country mode. For flag replacement, select the existing TAG.
2. Import an image, select the base flag or ideology variant, confirm output identity, and convert.

#### Edit

1. Select a TAG and variant before replacing the image or changing editable country fields.
2. Check variant and removal scope before copying, pasting, or deleting flags. Distinguish base and ideology flags.

#### Preview and check

1. Inspect every generated size for content, cropping, and proportion.
2. Check TAG, variant, localisation language, and filenames, then inspect the effective reference in country or opening previews.

#### Save

1. Review `gfx/flags/`, size folders, TAG mappings, country definitions, and localisation according to the operation's scope.
2. Continue history, territory, units, and references for new countries. Saving flags or a TAG does not configure these gameplay elements automatically.

#### Troubleshooting

- **Old flag under one ideology:** check its separate variant and effective layer.
- **Small flags missing:** inspect conversion results and whether all sizes are in the write set.
- **Country missing from the map:** check TAG mapping, history, and territory assignments; flags do not grant territory.

### Radio

#### AI Mode

Choose a country and open the music control in the game interface, or use **＋ → Radio Editor**. Select a station, then choose the track to preview or edit.

#### Professional Workbench

Use **＋ → Radio Editor** and choose a station and track. If you know the definition file, you can open it from `music/` in the project tree.

#### Create

1. Create a station with its ID, name, and localisation target, or clone one and check its new identity.
2. Select the destination station, import songs, and wait for processing. Inspect successes and failures before importing another batch.

#### Edit

1. Select a station to edit its name or artwork, or a track to edit title, volume, and playback rules.
2. Adjust audio processing options offered for imported drafts. Confirm station and track before removal; playback state is not target selection.

#### Preview and check

1. Listen to tracks and check sound, duration, volume, and artwork.
2. Set war, government, and TAG in rule tests and inspect preview weights. This does not run game music selection.

#### Save

1. Wait for import and analysis, then review station and track definitions, audio, artwork, and localisation before saving.
2. Reselect the station and tracks after saving. Confirm removals against the reviewed scope.

#### Troubleshooting

- **Some imports failed:** expand details, check file access and format or processing errors, then retry failed items.
- **Save or delete unavailable:** check import, analysis, selection, saving, and writability state.
- **Track never plays in-game:** check station membership, weights, paths, and actual conditions.
- **Old-language title:** check localisation write language and file as well as display language.

## File and shared resource editors

### Source

#### AI Mode

Click **＋ → Source editor**, then choose the source layer, folder, and file. From a component's file list, you can also right-click the target and choose **Open as Source Code**.

#### Professional Workbench

Find the text file in the project tree. Open ordinary text directly. For a file that normally opens in a dedicated editor, right-click it and choose **Open as source code**.

#### Create

1. Use file creation, or enter a project-relative path and initial content in resource creation.
2. Choose the directory and extension for the file's purpose and check for collisions. Open existing files to edit them instead of creating replacements over them.

#### Edit

1. Locate the intended lines or fragment and use search, completion, hover, and references while editing.
2. Select complex scripts for explanation. Check a fragment's owning file and context before replacing content.

#### Preview and check

1. Inspect syntax diagnostics and diffs, including braces, references, unknown blocks, and unchanged content.
2. Open the appropriate focus, event, or GUI editor for visual results. Source editing does not visually preview every object type.

#### Save

1. Save the current file, checking path, encoding, diff, and source. Confirm the current-Mod destination for inherited edits.
2. Use explicit save-as-encoding to change encoding. Revisit the edit and check unsaved state after writing.

#### Troubleshooting

- **Unreadable text or unsupported encoding:** inspect encoding errors, establish the correct reading, then use save-as-encoding. Do not overwrite unreadable text.
- **Incomplete completion or references:** check file type, project, indexes, and indexing errors. Do not delete valid code because suggestions are missing.
- **External changes:** compare disk edits with your draft, resolve conflicts, and regenerate the review.

### Localisation

#### AI Mode

Click **＋ → Localisation**, choose the language folder and `.yml` file, then find the entry by key. If you are editing a focus or character, you can also change its name and description in the object form.

#### Professional Workbench

Expand `localisation/` and the target language folder in the project tree, open the `.yml`, and locate the entry by key. Check the target language in the top bar before saving.

#### Create

1. Select the write language and destination first. For a new file, confirm its directory and filename in target selection.
2. Add a unique key and value, or prepare entries through a new object's text fields. Check for an existing key before choosing creation versus editing.

#### Edit

1. Search by key and select the exact entry. Use rich text tools for colors, icons, references, and game text markers.
2. Preserve required variables and markers. Check callers before deletion and confirm display and write languages separately.

#### Preview and check

1. Inspect rich text or object previews for colors, icons, variables, and line breaks.
2. Change display language and check source, priority, and `replace_path` effects for matching keys.

#### Save

1. Review language, ownership, and target before saving. Current-Mod keys normally retain their owner; inherited edits go into the current Mod.
2. Revisit the object and run localisation and encoding checks when needed.

#### Troubleshooting

- **Old text remains:** check key, display language, write language, owner, and override order in sequence.
- **Stray symbols or broken colors:** inspect markers and variables, correct them, and preview again.
- **Duplicate keys:** locate each source and edit the owning entry or explicit override rather than adding more duplicates.
- **Missing UTF-8 BOM:** confirm the diagnostic targets a current-project file, use its conversion action, and rerun checks.

### GFX registration

#### AI Mode

Click **＋ → GFX Editor**, choose a `.gfx` file, then find the icon by its `GFX_` name.

#### Professional Workbench

Expand `interface/` or the folder holding the project's `.gfx` file. Open the registration file, select the `spriteType` entry, and check the image referenced by its texture path.

#### Create

1. Select a destination `.gfx` and add a sprite. For a new file, confirm its path and valid initial content in resource creation.
2. Choose a texture and sprite name, or use single-image, batch, or dropped-resource registration. Check generated names and targets before submitting.

#### Edit

1. Select the exact entry before editing its name, texture path, and offered properties.
2. Check focus, GUI, character, and other references before deleting or renaming sprites. Changing registration names does not replace image contents.

#### Preview and check

1. Inspect the resolved texture and source, including dimensions, content, and references.
2. Inspect the consuming object and check whether another layer overrides the sprite name.

#### Save

1. Save registration drafts. When importing or generating images too, confirm their inclusion in the relevant save workflow.
2. Select the saved entry again and inspect the texture. Save renamed callers as well.

#### Troubleshooting

- **Empty texture:** check path, physical file, source, and read errors.
- **Wrong image:** check duplicate sprite names, effective layers, and the name used by the caller.
- **Batch collisions:** compare generated names with existing entries, resolve collisions, and prepare the draft again.

### GUI files and interface list

#### AI Mode

Click **＋ → GUI** and pick the `.gui` file under `interface/`. From a country's game view, use **Edit shared layout** when working on the current screen's shared layout.

#### Professional Workbench

Expand `interface/` in the project tree and open the `.gui`. Select the container or control in the layers view. Use **Open as source code** from the file's context menu to edit the script directly.

#### Create

1. For a new GUI file, confirm its path and initial layout in resource creation. Open existing files from the interface list.
2. Select the intended parent container, add a control, choose its type and name, and enter properties before adding it to the canvas.
3. For button behavior, select or create scripted GUI, effects, or other related definitions from the control's actions. A visual button alone does not supply logic.

#### Edit

1. Select controls on the canvas or hierarchy and confirm window and parent before editing position, size, text, images, and layout.
2. Check definition type, destination, and control names when editing behavior. Inspect references before deleting controls.

#### Preview and check

1. Change preview resolution and conditions to inspect default, hidden, enabled, and other offered states.
2. Save a named session preset for repeated comparisons, then select and apply it. Presets and preview conditions do not write game state.
3. Check text, icons, parent clipping, and click references against source when necessary.

#### Save

1. Use GUI review and save to inspect `.gui` and every changed script, localisation, and GFX file.
2. Confirm the set, inspect the canvas again, and test actual button effects in-game.

#### Troubleshooting

- **Missing control:** check file, window, parent, preview conditions, coordinates, clipping, and resource errors in order.
- **Visible button with no effect:** check scripted GUI association, control name, click script, and scope, then test in-game.
- **Wrong same-named control changed:** inspect hierarchy, window, and source location and reselect the target.
- **Related scripts absent from review:** check that related edits were applied and actually changed content, then inspect the complete write set.

### Scripted effects

#### AI Mode

Click **＋ → Scripted effects editor**, open the definition file, and find the effect by name. If you started from a GUI control's effect reference, follow it to the definition.

#### Professional Workbench

Expand `common/scripted_effects/`, open the `.txt`, and search for the effect name. Then check the calling focus, event, or decision.

#### Create

1. Use effect definition creation and confirm a current-Mod `.txt` destination.
2. Enter a unique name and body, add it to the draft, then select or enter that name at the call site. Check creation and invocation separately.

#### Edit

1. Find the exact definition, check its source, and edit the body.
2. Check scope, parameters, and nesting. Shared edits affect every caller; create a separate definition when behavior must differ.

#### Preview and check

1. Use selected-code explanations, references, and diagnostics to inspect meaning and callers.
2. Inspect presentation in the consuming object. The definition editor does not execute effects.

#### Save

1. Save definitions and changed callers. For GUI related edits, review the complete file set.
2. Revisit definition and invocation after saving and check matching names.

#### Troubleshooting

- **Name already exists:** locate it and choose between editing it and using a new name.
- **Effect never runs:** check that invocation was added and saved, then inspect caller conditions and scope.
- **Several places changed:** inspect shared callers and move the intended caller to a separate ID when required.

### Scripted triggers

#### AI Mode

Click **＋ → Scripted triggers editor**, open the definition file, and locate the trigger by name. If you started from a GUI control's trigger reference, follow it to the definition.

#### Professional Workbench

Expand `common/scripted_triggers/`, open the `.txt`, and search for the trigger name. Check the caller's arguments and scope.

#### Create

1. Use trigger definition creation, confirm its file, and enter a unique name.
2. Write the condition body, add it to the draft, and reference it where required.

#### Edit

1. Select the existing definition, check its source, and edit its body.
2. Inspect AND, OR, NOT, scopes, and parameters. Do not treat condition bodies as effect scripts.

#### Preview and check

1. Use explanations and diagnostics to inspect conditions and callers, and select a relevant preview context to inspect visibility or enablement.
2. Check actual game requirements. A preview result does not represent all countries, dates, and scopes.

#### Save

1. Save the definition and changed callers, checking names and source targets.
2. Check behavior in the appropriate in-game scenario after the write.

#### Troubleshooting

- **Always true or false:** inspect logic, scope, parameters, and actual data layer by layer.
- **No invocation found:** check call names, spelling, and whether callers were saved.
- **Game differs from preview:** compare country, date, conditions, and runtime data.

### Scripted localisation

#### AI Mode

Use the top-bar search to find the definition or filename. Open the result under `common/scripted_localisation/`, then locate the definition in the source editor.

#### Professional Workbench

Expand `common/scripted_localisation/` and open the definition file. If you started with text shown in the game, find the reference under `localisation/` and use its name to locate the definition.

#### Create

1. Choose scripted localisation creation and a destination, then enter a unique name and text-selection logic.
2. Prepare `.yml` entries in the required languages for each branch and establish the invocation.

#### Edit

1. Select the exact definition and edit conditions, branches, and text-key references.
2. Edit actual text in the localisation editor, keeping selection logic and translated values separate.

#### Preview and check

1. Change conditions in the related object or GUI preview and inspect each branch's text.
2. Check keys, languages, and the result when no branch matches.

#### Save

1. Save the definition, changed callers, and `.yml` files, checking each language and path.
2. Revisit the display and test runtime selection in-game.

#### Troubleshooting

- **Raw name or key:** inspect invocation format, effective definition, and the selected branch's text key.
- **Same sentence always:** check conditions, order, and scope branch by branch.
- **One language missing:** add that language's branch keys instead of duplicating the script definition.

### Scripted GUI

#### AI Mode

From the GUI editor, follow the control's related definition to its script. You can also search by filename in the top bar and open the result under `common/scripted_guis/`.

#### Professional Workbench

Expand `common/scripted_guis/` and open the `.txt`. To check the control or layout alongside it, open the associated `.gui` under `interface/`.

#### Create

1. Choose scripted GUI creation and its file, then enter the definition name and contextual scripts.
2. Associate the intended window and control names. Add new buttons in `.gui` before configuring behavior.

#### Edit

1. Select the definition and edit visibility, enablement, click conditions, and effects.
2. Select referenced effects, triggers, localisation, or GFX through their related actions and confirm destination files.

#### Preview and check

1. Return to the GUI and change conditions to inspect the window and controls.
2. Check names, scopes, and click references. Validate actual button logic through in-game interaction.

#### Save

1. Review and save `.gui`, scripted GUI, and every changed related definition.
2. Inspect control associations after saving, then test clicks and state changes in-game.

#### Troubleshooting

- **Visible interface without button response:** trace control name, definition, click script, and scope in order.
- **Hidden or disabled button:** inspect visibility and enable conditions against preview or game data.
- **Wrong interface changed:** confirm window name, hierarchy, and definition source.

### Static modifiers

#### AI Mode

Click **＋ → Modifiers editor**, select the definition file, and locate the modifier by ID.

#### Professional Workbench

Expand `common/modifiers/`, open the `.txt`, and locate the definition by ID. To see where it applies, follow a reference to it.

#### Create

1. Choose a definition destination, enter a unique ID and modifier body, and confirm a project-relative path for new files.
2. Add the draft, then reference its ID where needed. Use their dedicated editors for dynamic and embedded trait modifiers.

#### Edit

1. Select the exact named modifier and edit keys and values individually.
2. Use source for complex structures and confirm unrelated definitions are outside the edit.

#### Preview and check

1. Use explanations and diagnostics to check keys, values, and scope.
2. Inspect summaries and references in the consumer. A standalone definition does not apply itself.

#### Save

1. Save definitions and changed callers, checking current-Mod destinations for inherited edits.
2. Inspect invocation and in-game results after writing.

#### Troubleshooting

- **No effect:** check invocation, key, scope, and overrides in that order.
- **Confused with dynamic modifiers:** confirm the source directory and use the dynamic workflow for dynamic conditions.
- **Unexpected proportion:** compare the modifier definition, raw number, and units before changing values.

### Image and audio previews

#### AI Mode

For images, click **＋ → Asset viewer** and choose an image or texture. Find audio by filename using top-bar search, or open **＋ → Radio Editor** and select a track to listen to it.

#### Professional Workbench

Select the image or audio file in the left project tree to preview it. If you started with an icon definition, open its `.gfx` to find the texture path, then open the image.

#### Create

1. This entry creates no media files. Use character portrait composition, TAG flag creation, or radio import.
2. Register existing images through GFX when needed, then return to inspect them.

#### Edit

1. Inspect image contents and dimensions or play audio, confirming the source first.
2. Change content through the appropriate workflow. Use a suitable image tool for general pixel edits; the viewer has no pixel or audio-track editor.

#### Preview and check

1. Inspect image content, dimensions, and transparent areas, or audio playback and sound.
2. Inspect cropping, scaling, and playback rules in the consuming object. A valid standalone preview does not prove its invocation is configured correctly.

#### Save

1. The viewer has no media write action and closing it leaves source files unchanged.
2. Review and save through portrait, flag, GFX, or radio workflows after editing, then reopen the target resource.

#### Troubleshooting

- **No save button:** use the editing workflow appropriate to the resource.
- **Cannot display or play:** check existence, format, read errors, and layer.
- **Preview works but game does not:** inspect effective references, image usage, dimensions, and music rules.

## Properties validation review and export

### Properties

#### AI Mode

Open the matching scene on the country workbench, select the focus, decision, or other target, and open its edit action. Check the ID and country before changing properties.

#### Professional Workbench

Open the object's file from the left tree and select the entry in the editor. For example, select a node in the focus canvas and open its properties to check its name, conditions, or completion reward.

#### Create

1. Properties do not create generic objects. Create the object in its focus, character, or other dedicated editor first.
2. Select it here and confirm type, ID, and file.

#### Edit

1. Open current-object properties, or choose an object if none is selected.
2. Edit fields from the owning editor, checking targets when following related definitions.

#### Preview and check

1. Inspect properties and the owning editor's preview, including ID and source.
2. Open the full object or source for fields outside the current property window.

#### Save

1. Apply properties to the owning draft, then inspect the diff through its save action.
2. Reselect after writing. Properties do not produce a separate independent file.

#### Troubleshooting

- **Only an object picker:** choose a concrete target first.
- **Wrong properties:** check type, ID, and file, then reselect.
- **No form for a field:** use the owning editor or source; absence from the form does not mean the field is absent.

### Draft validation

#### AI Mode

Open the draft Xia prepared and review the files it affects. To use **Run validation** on the full draft, right-click the project tab, choose **Professional Mode**, open that draft, and follow the steps below.

#### Professional Workbench

Select the draft, open **Validate** in the workspace, and click **Run validation**. Review the files and fields flagged in the report.

#### Create

1. Prepare a draft in an editor or the AI workspace first. Validation creates no business objects.
2. Confirm the target draft and run validation.

#### Edit

1. Read diagnostic files, objects, and fields, then correct them in the appropriate editor or source.
2. Keep unresolved issue context and rerun after corrections rather than simply closing the report.

#### Preview and check

1. Read structure, reference, localisation, and other results, resolving write blockers before reviewing other messages.
2. Compare the report target with the latest draft preview.

#### Save

1. Validation does not write business files. Continue to the owning editor or injection preview after checking.
2. Confirm targets and save, then check written content as needed.

#### Troubleshooting

- **Nothing to validate:** generate or select a draft and confirm project and target.
- **Old issues remain:** run validation again and check its file and draft.
- **Passing checks but game errors:** inspect callers and runtime scenarios; static validation does not execute game logic.

### Project checks

#### AI Mode

Click **Check** in the main top bar. In **Project check**, select **Current file** for the open text file or **Whole project** for the Mod, then click **Start check**.

#### Professional Workbench

To check one file, open it from the left tree, then click **Check → Current file → Start check**. Choose **Whole project** to review the Mod before release.

#### Create

1. Choose a scope and start a check. This creates results, not game objects.
2. Confirm project and file first. Current-file checks include its unsaved text.

#### Edit

1. Open an issue's editor or source and correct the target field.
2. Use the offered UTF-8 BOM conversion for current-project localisation after checking its file. Handle other issues through the owning editor.

#### Preview and check

1. Read severity, path, line, and evidence, distinguishing file and project scopes.
2. Cancel when required. After corrections, rerun the same scope to check whether issues cleared.

#### Save

1. Checking does not commit all drafts. Save edited files through their editors.
2. Inspect encoding conversion results and check the target again. Select project scope to check other files.

#### Troubleshooting

- **Other files are absent:** change from current-file to project scope and run again.
- **Issue belongs to an inherited source:** confirm its origin and use a lawful current-Mod destination rather than treating the parent as writable.
- **Results did not update:** save or retain the correct draft and rerun the relevant scope instead of relying on the old report.

### Injection review and export

#### AI Mode

Open Xia's draft and review the diff of each changed file. To export the saved project, click **Export / sync project** in the main top bar. Right-click the project tab and choose **Professional Mode** to use **Preview injection** and **Inject into game**.

#### Professional Workbench

Under **Draft and export**, choose **Preview injection**. Check the destinations and diff, then use **Inject into game**. Use **Download JSON** for focus data or **Export / sync project** in the main top bar for the complete project.

#### Create

1. Prepare the output draft in an editor or AI workspace, then confirm project and destination settings here.
2. For a project copy, start project export and select an independent directory. Source and target must not be identical or contain one another.

#### Edit

1. Return to the owning editor to change draft content. Regenerate previews after changing output settings.
2. Use the offered AI draft takeover action when needed, checking content and target before continuing.

#### Preview and check

1. Expand each file and inspect additions, modifications, deletions, localisation, resources, and paths.
2. Regenerate after changes to drafts or targets. Focus JSON contains the corresponding structure, not a complete runnable Mod.

#### Save

1. Confirm injection of the reviewed write and inspect its receipt. Use injection undo when required and inspect its result.
2. Save editor files before project export. Export synchronizes saved disk files rather than committing pending drafts.
3. Inspect copied, deleted, preserved, and conflicting files on later exports. After cancellation, inspect existing output before proceeding.

#### Troubleshooting

- **Injection unavailable:** create a valid preview and resolve blocking diagnostics; regenerate after changes.
- **Recent edits missing from export:** save their editor files, then export again.
- **Target directory rejected:** choose an independent directory and check whether it is bound to another project.
- **Export conflicts:** compare external target edits, resolve conflicts, and retry rather than treating conflicts as successful overwrites.

## Extension editors

### BOP balance of power

#### AI Mode

Install and enable the BOP extension in **Settings → Extensions & Skills**. Back in the project, search for the `.txt` by filename, open the result under `common/bop/`, then select a balance-of-power entry.

#### Professional Workbench

With the extension enabled, expand `common/bop/` on the left and open the `.txt`. Select the root entry, side, or range in the editor.

#### Create

1. Confirm the package is enabled, then open a matching `.txt` under `common/bop/`.
2. Visual mode primarily edits existing BOPs, sides, and ranges. Create files through the host source workflow; add complete root, side, or range structures in source mode, then return to visual mode.

#### Edit

1. For multiple roots, select the BOP first, then select a side or range on the axis.
2. Edit IDs, icons, bounds, and blocks such as `modifier`, `on_activate`, and `on_deactivate`. Use source for unknown fields and whole-file changes.

#### Preview and check

1. Return to visual mode and inspect the axis, ranges, selection, and overlap, gap, bound, and order diagnostics.
2. Compare source to confirm other roots remain. Use completion and diagnostics for scripts, then test actual balance changes in-game.

#### Save

1. Preview and save through the host topbar, checking diffs and the current-Mod target.
2. Reselect the BOP after writing. Reset discards editing state and is not a save.

#### Troubleshooting

- **File bypasses the editor:** check installation, enablement, permissions, and matching directory.
- **New object absent visually:** correct source syntax and root structure and confirm the selected BOP before continuing.
- **Overlapping ranges or gaps:** inspect adjacent bounds and order, correct them, and recheck diagnostics.
- **Save conflict:** compare external changes and the draft, then regenerate the host review.

Choose **Settings → Extensions & Skills → Update & install** and select one or more `.xiapack` files. New plugins start disabled. Check the publisher, supported game and permissions before enabling them. You can disable a plugin for one project without changing other projects. Updates use the same plugin ID and a higher version.

To create a plugin, start with the [script completion example](CUSTOMIZATION_SDK.md#script-completion-only-plugin).

## AI collaboration and settings

#### AI Mode

Choose **Chat with AI** on Home to see your conversation history. A spinner appears while saved messages load independently of the model. A quick command fills the message box so you can add details before sending.

Set up a model in **Settings → AI & Models**. Open the project, choose a country, and describe the change in the AI chat on the left, such as adding a completion reward to a focus. To find a specific object, give Xia the country, filename, or object ID. Inspect the diff for each changed file before applying and saving the draft.

#### Professional Workbench

Open the file from the project tree, then left-click **Sidebar** to open the AI pane. Ask Xia to explain the script, find references, or prepare a draft. Review its files and diff before continuing the edit or saving in the relevant editor.

Use **Settings → AI & Models** to manage models, tool permissions, and MCP. Use **Settings → Extensions & Skills** to install or update plugins and Skills. You can also change the theme, interface language, and desktop pet in Settings.

## Common questions

### Recovering after an unexpected exit

On Windows, hold **F8** when launching or press it at the startup prompt. You can also pass `--safe-mode`. A manual session restores your selections after a clean exit. A previous interrupted session or recorded WebView2 failure keeps external extensions paused until you resolve it. Pressing F8 preserves that isolation.

The main window and Settings offer the same controls.

- **Review failures and logs** shows the failure, error code, window, active frames and recent actions. Choose **Open log folder** to inspect local records. Scan the QR code in QQ or choose **Copy group ID** and search for the group. Contact the Xia team there for help. The group details update automatically. The last saved version stays available offline.
- **Disable all external extensions and restart** disables installed plugins and external skills, restores the built-in theme and language, and turns off the pet. Installed files remain available. Mount external languages again from their original files.
- **Restart normally** loads your current selections. Address any known faulty package first. Both restart paths use the main window save review. Cancelling or failing to save leaves the switch uncommitted.

The default diagnostic directory is `%LOCALAPPDATA%\XiaAgent\diagnostics`. A custom storage root uses `local\XiaAgent\diagnostics` beneath that root. The process ID and start time link `shell-lifecycle.jsonl` to reports in `crash-reports`. Opening the directory does not upload logs.

| Question | What to check |
| --- | --- |
| An object is missing from a catalog | Check file, country, bookmark, filters, source layers, and scan or index state |
| A renamed object still displays old text | Check the key, display and write languages, owning file, and override order |
| A new spirit character or technology is unused | Check country assignments, recruitment, appointments, unlocks, or callers |
| A preview differs from the game | Check scenario date, DLC, effective files, preview conditions, and actual script execution in-game |
| Saving is blocked | Inspect the exact target, external changes, read-only source, and conflicts, then regenerate the review |
| A map save includes many files | Review linked changes and save the full draft set instead of replacing one file |
| Image or audio preview has no save button | Use the portrait, flag, GFX registration, or music import workflow to make changes |
| A BOP file does not open in its editor | Confirm the package is installed, enabled, permitted, and matches `common/bop/` |
