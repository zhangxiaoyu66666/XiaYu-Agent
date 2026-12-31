# Skill System

## Discovery and prompt limits

Up to 32 installed Skills can be enabled in a scope. A new installation stays disabled if enabling it would exceed the limit. Discovery sends descriptions, paths, revisions and invocation flags in a catalog capped at 256 KiB. OpenCode fetches the selected body on invocation. The host rechecks project applicability, enabled state and revision each time. Reload after a stale revision.

Install, update, enable and deferred reads share admission checks. The file limit is 128 KiB. Reserving 10 KiB for paths and wrapping leaves up to 118 KiB and 88,064 UTF-16 units for the body. Optional file samples use remaining capacity. Each encoded catalog entry may use 8,064 bytes. Admission follows installation order. Unregistered directories use creation time. Names only affect display and break ties. Healthy packages and bundled entries remain available.

Keep the invoked text and wrapper within 128 KiB and 24,576 estimated tokens. The limits apply to a single invocation, combined Skill attachments in one prompt and Skill tool outputs sharing a message. The estimate uses OpenCode’s text estimator and can differ from a model tokenizer. Put longer reference material in separate package files.

**English** | [简体中文](agent-skill-system.zh-CN.md)

Choose a component and follow its packaging and installation workflow in the [custom components and SDK guide](CUSTOMIZATION_SDK.md).

A Skill provides professional instructions, workflows, and supporting resources that guide XiaYu Agent through a class of tasks.

For example, an HOI4 Skill can define resource-layer rules, file placement, and validation commands. A release Skill can define version checks, packaging, and release acceptance.

## Skill, XIAPACK, Pet, and Theme

| Type | Responsibility | Extends the UI | Main entry |
| --- | --- | --- | --- |
| Skill | Agent knowledge, procedures, and task policy | No | `SKILL.md` |
| Template Skill | Writing structure and style contract for a specific editing context | No | `SKILL.md` + `template.json` |
| XIAPACK | Editors, validators, commands, exporters, and controlled Agent tools | Yes | `manifest.json` |
| Desktop pet package | Character animation, avatar, and default persona | Pet appearance only | `pet.json` |
| Theme package | Colors, backgrounds, decorations, and icons | Approved theme slots only | `manifest.json` |

Use a Skill to teach the Agent a procedure. For custom UI, editors, sandboxed workers, and host tools, see the [XIAPACK guide](XIAPACK_PLUGIN_SYSTEM.md).

## Minimum Skill

For the current Skill authoring contract, provide `SKILL.md` with a `name` and `description` in YAML frontmatter. The directory name matches `name`. A Template Skill also includes `template.json` with `schema: "xia.agent.template_skill.v2"`, `name`, `applicability`, and `contract`. Both install from Settings → Skills as a folder or ZIP. To package either example from the repository, run `powershell -NoProfile -File ./scripts/build/pack-component.ps1 -Source ./my-skill -Output ./my-skill.zip`.

The smallest Skill contains one file:

```text
release-helper/
└─ SKILL.md
```

Begin `SKILL.md` with YAML frontmatter.

```md
---
name: release-helper
description: Use when preparing a release, building distribution packages, or checking release acceptance.
---

# Release workflow

1. Read the project version and changelog.
2. Run the build and tests required by the project.
3. Verify that the package excludes caches and local secrets.
4. Report the version, validation results, and anything not verified.
```

Both fields are required:

- `name` is the stable Skill ID and directory name. It accepts lowercase letters and digits separated by single hyphens, for example `release-helper`, with a maximum length of 64 characters.
- `description` explains when the Skill should be used. It must not be empty and can contain up to 1024 characters.

Do not write a generic description such as “helps with development.” State the trigger and scope explicitly because discovery depends on this field.

### Skill Versions and Host Compatibility

The same frontmatter can include these optional version fields.

```yaml
version: "1.2.0"
host:
  minVersion: "0.2.0"
  maxVersionExclusive: "1.0.0"
```

- `version` is the Skill's own version. If supplied, it must be a SemVer string such as `"1.2.0"` or `"1.2.0-beta.1"`.
- `host` constrains the XiaYu Agent host version. `minVersion` is inclusive and `maxVersionExclusive` is exclusive. Both use SemVer strings. Omit `host` for an unrestricted range. If you supply `host`, specify at least one bound. With both bounds present, the minimum must be lower than the maximum.
- Installation and updates return `SKILL_HOST_INCOMPATIBLE` when the host is outside the declared range. If an installed package is incompatible with the current host, it remains visible in Settings for update or removal.

## Declaring Game Support

Use a frontmatter declaration such as `games: [hoi4]` to limit a Skill to a game. Supply at least one stable game ID recognized by the host. Omitting `games` removes that filter and leaves any other declared filters, such as `modSupport`, in effect. A game-restricted Skill needs a matching project game ID. Host callers can pass an explicit `gameId`, for example `"victoria3"`. Existing HOI4 project entry points retain their HOI4 default when the value is omitted.

## Declaring Mod Support

The [Millennium Dawn and Red Dream examples](CUSTOMIZATION_SDK.md#declare-mod-support) cover plugins, ordinary Skills, Template Skills and a project test matrix.

Skills and XIAPACK plugins share the optional `modSupport` contract. Add it to the `SKILL.md` YAML frontmatter:

```yaml
modSupport:
  vanilla: false
  mods:
    - modId: author.example-mod
      name: Example Mod
      workshopId: "1234567890"
      version: "2026.11 beta"
```

`vanilla: true` declares support for the base game. `mods` accepts up to 64 declarations; each needs at least one of `modId`, `workshopId`, or `name`. Use `modId` for the author's stable identifier, `name` for the displayed Mod name, and a **quoted decimal string** for the Steam Workshop item ID (`remote_file_id` in a Mod descriptor). `version` describes the supported **Mod** version and accepts non-semver labels. It is separate from the Skill's identity and the game's supported version.

Omitting `modSupport` leaves the Mod unrestricted. An empty declaration is rejected. Settings displays the declaration for ordinary and Template Skills and allows installed items to be updated or removed. Availability in the current project requires matching game and Mod declarations, successful validation, and an enabled Skill. Explicitly named templates and project bindings follow the same rules.

Ordinary Skills, Template Skills and [XIAPACK plugins](XIAPACK_PLUGIN_SYSTEM.md) follow the same directional rule. The host checks the current Mod and selected parent layers reachable through its dependencies, including loaded transitive dependencies. For example, a Red Dream project that depends on Millennium Dawn can use Millennium Dawn Skills. A Red Dream-only Skill remains unavailable in Millennium Dawn itself and in projects that do not depend on Red Dream. An unresolved dependency name alone cannot establish a match.

Each declaration must match identity and version on the same descriptor. The host checks `workshopId` against `remote_file_id` first, then `modId` against the optional author-provided `mod_id` when no Workshop ID is declared. It uses the display `name` only when neither ID is declared. A missing or different declared ID fails that entry. When supplied, `version` must equal that layer's Mod version label after trimming and ignoring case. For a child at 1.0 using a parent at 2.0, a Skill targeting the parent matches version 2.0. Version ranges and the game's `supported_version` do not participate.

`vanilla: true` matches only a recognized HOI4 game root. Empty workspaces and unidentified projects do not qualify. Inheritance preserves project enablement, template selectors and selection priority. A match does not establish compatibility or change any project or Mod files.

The shared [JSON Schema](../../packages/xiapack-sdk/schemas/mod-support.schema.json) also validates `modSupport` in [XIAPACK manifests](XIAPACK_PLUGIN_SYSTEM.md). Unknown declaration fields and invalid IDs are rejected during installation and updates.

## Recommended Layout

Only `SKILL.md` is required. A larger Skill can separate long references, templates, and supporting assets:

```text
release-helper/
├─ SKILL.md
├─ references/
│  ├─ release-checklist.md
│  └─ package-layout.md
├─ assets/
│  └─ changelog-template.md
└─ agents/
   └─ openai.yaml
```

- `references/` contains specifications and domain material read on demand.
- `assets/` contains templates, examples, or generation resources.
- `agents/openai.yaml` provides compatible Agent clients with a display name, short description, and default prompt.

Keep the entry conditions, decision points, and complete workflow in `SKILL.md`. Reference supporting files with paths relative to the Skill root, such as `references/release-checklist.md`.

A basic `agents/openai.yaml` looks like this:

```yaml
interface:
  display_name: "Release Helper"
  short_description: "Validate and package a project release"
  default_prompt: "Use $release-helper to prepare and verify this release."
```

This file is optional. The installed identity always comes from the `SKILL.md` frontmatter.

## Writing an Actionable Skill

An effective Skill should answer five questions:

1. Which tasks trigger it, and which tasks are outside its scope?
2. Which project files or context must be inspected first?
3. What is the sequence, including branches and stop conditions?
4. Which checks are required, and what counts as completion?
5. Which results and unverified items must be reported to the user?

Prefer observable requirements such as “run the project's existing release tests and report failures” over slogans such as “ensure high quality.”

A Skill package can contain supported documents, data, and media such as `.md`, `.yaml`, `.json`, `.pdf`, and `.png`, as well as notices such as `LICENSE`. Folder and ZIP installation apply the same file admission rules. A script or executable payload such as `.ps1`, `.py`, `.sh`, `.js`, or `.exe` triggers `SKILL_FILE_TYPE_DENIED`. Remove the entry named in that error before retrying. You can document a validation command that the project already supplies in `SKILL.md`. Running it remains subject to Agent tool permissions, user authorization, and the project boundary.

## Install, Update, and Remove

XiaYu Agent accepts two installation sources:

- **Folder:** select the directory containing `SKILL.md`.
- **ZIP:** select a Skill archive.

Settings → Skills provides folder installation, archive installation, refresh, enable and disable controls, update, and removal. Installed Skills are stored at:

```text
%LOCALAPPDATA%\XiaAgent\agent-skills\<name>
```

Select a Skill directory containing `SKILL.md` whose directory name exactly matches `name`. You can also select a wrapper folder with one candidate Skill directory. ZIP installation accepts both layouts below.

```text
# Layout A: SKILL.md at archive root
release-helper.zip
├─ SKILL.md
└─ references/

# Layout B: exactly one Skill directory at archive root
release-helper.zip
└─ release-helper/
   ├─ SKILL.md
   └─ references/
```

In layout B, the top-level directory must also match `name`. If an archive contains several candidate Skill directories, the installer will not guess which one to use.

Use Update for an installed name and keep the original `name`. Installation, update, and removal use staging and atomic directory switching. An update that fails validation preserves the installed package.

### Global and Project Enablement

Skills are globally enabled by default. Projects inherit the global switch. You can explicitly **Enable** or **Disable** a Skill for the current project, or choose **Inherit global** to clear its override. Project settings are stored against the normalized project directory.

| `set_agent_skill_enabled` `request.scope` | `request.enabled` | Effect |
| --- | --- | --- |
| `global` | `true` / `false` | Change the global default |
| `project` | `true` / `false` | Set the override for `projectPath` |
| `project` | `null` | Clear the override for `projectPath` and inherit the global value |

The request also includes `name`. Management records expose the global value in `globalEnabled`, the project override or `null` in `projectEnabled`, and the effective switch value in `enabled`. Disabling a Skill excludes it from the current project's managed Agent skill set and template selection while keeping its installed files. The app refreshes the active project's managed runtime after the change.

If the OpenCode runtime fails to reload, Settings keeps the saved preference and shows that a retry is pending, and subsequent Skill catalog requests retry the runtime update.

### Repair an Isolated Installation

Settings retains an installed package and shows its validation status if `SKILL.md` is damaged (`invalid_manifest`), the host is incompatible (`host_incompatible`), the payload violates file admission rules (`unsafe_payload`), or `template.json` fails validation (`invalid`). The isolated package is excluded from the managed runtime and template selection. Other valid entries remain available. Update the entry with a valid package of the same name, or remove it.

## Template Skill

A Template Skill is an ordinary Skill with an optional machine-readable writing contract. It keeps `SKILL.md` and adds `template.json` beside it:

```text
historical-description/
├─ SKILL.md
└─ template.json
```

This `template.json` targets the description field in the HOI4 national spirit editor. Place it beside a `SKILL.md` with `name: historical-description` and describe the writing task in the body of that file.

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "historical-description",
  "priority": 10,
  "locales": ["en-US"],
  "applicability": {
    "plugins": ["hoi4"],
    "editors": ["hoi4.spirit"],
    "fields": ["/desc"],
    "profiles": ["narrative"]
  },
  "contract": {
    "tone": ["restrained", "documentary"],
    "perspective": "third_person",
    "maxChars": 220,
    "requiredSections": ["Background", "Impact"],
    "preferredTerms": ["government", "industry"],
    "forbiddenTerms": ["overpowered", "invincible"],
    "examples": ["The government subsequently revised its industrial program to address the widening production deficit."],
    "variants": [
      {
        "editors": ["hoi4.spirit"],
        "fields": ["/desc"],
        "textType": "national_spirit",
        "guidance": ["Describe how the lasting policy changes daily work in the factories."],
        "examples": ["The steel allocation decree gave local factories a monthly quota, allowing repair shops to resume their night shifts."]
      }
    ]
  }
}
```

- `schema` is currently fixed to `xia.agent.template_skill.v2`.
- `name` identifies the template and should match the Skill name.
- `priority` participates in ordering when several templates match.
- `locales` uses language IDs such as `en-US`.
- `applicability.plugins` uses registered plugin IDs such as `hoi4`. Template selection reads the plugin ID from the editor's `plugin.editor` namespace.
- `applicability.editors` uses registered editor IDs such as `hoi4.spirit`.
- `applicability.fields` uses the actual target field path provided by the editor, such as `/desc`.
- `applicability.profiles` uses profile IDs supplied by the task, such as `narrative`.
- `contract` defines tone, perspective, maximum length, required sections, preferred terms, forbidden terms, and examples.

`locales` and each `applicability` selector accept arrays of nonempty strings. Omit a selector, supply an empty array, or include `*` to make it unrestricted. Other values match the complete string case-insensitively. All applicable selectors must match. A contract can also use `variants` to supply writing guidance and examples for individual editors and fields.

`template.json` may be up to 64 KiB. The entire Template Skill package may contain up to 32 files totaling 256 KiB. The contract accepts up to 8 `tone` entries, 12 `requiredSections`, 40 `preferredTerms`, 40 `forbiddenTerms`, and 8 variants. The common contract and each variant support up to 8 examples of at most 800 characters each. `maxChars` must be an integer from 1 to 8000. A misspelled or undeclared field fails validation against the [v2 Schema](../../packages/agent-contracts/schemas/template-skill.schema.json) shared by installation, loading, and the frontend.

A valid, applicable Template Skill can be bound to the current project from Settings. A binding stores the selected template, while its contents stay in the Skill package. Omit `template.json` to create an ordinary Skill.

## Limits and Common Errors

| Limit | Current value |
| --- | --- |
| Ordinary Skill file count | 512 maximum, with a separate limit of 512 total ZIP entries |
| Single file | 16 MiB maximum |
| Total files | 64 MiB maximum |
| `SKILL.md` | 128 KiB maximum |

The installer accepts ordinary files and directories. It rejects symbolic links, Windows reparse points, and ZIP paths that are absolute or escape the archive root with `../`.

Common errors:

- `SKILL.md` is not at the Skill root;
- the file is named `skill.md` or something else;
- frontmatter is missing an opening or closing `---`;
- `name` contains uppercase letters, underscores, or spaces, or differs from the directory name;
- the ZIP wrapper directory differs from `name`;
- an update changes `name`;
- `template.json` uses an old schema, omits `contract`, or is invalid JSON.

When troubleshooting, extract the ZIP first. Confirm that the target Skill directory directly contains `SKILL.md`, then compare its frontmatter `name` with the directory name.
