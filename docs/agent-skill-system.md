# Skill System

**English** | [简体中文](agent-skill-system.zh-CN.md)

A Skill is a set of professional instructions, workflows, and supporting resources for the XiaYu Agent. It defines how the Agent should approach a class of tasks. It does not add interface controls or grant system permissions.

For example, an HOI4 Skill can define resource-layer rules, file placement, and validation commands. A release Skill can define version checks, packaging, and release acceptance.

## Skill, XIAPACK, Pet, and Theme

| Type | Responsibility | Extends the UI | Main entry |
| --- | --- | --- | --- |
| Skill | Agent knowledge, procedures, and task policy | No | `SKILL.md` |
| Template Skill | Writing structure and style contract for a specific editing context | No | `SKILL.md` + `template.json` |
| XIAPACK | Editors, validators, commands, exporters, and controlled Agent tools | Yes | `manifest.json` |
| Desktop pet package | Character animation, avatar, and default persona | Pet appearance only | `pet.json` |
| Theme package | Colors, backgrounds, decorations, and icons | Approved theme slots only | `manifest.json` |

Use a Skill when the Agent needs to understand and follow a method. Use [XIAPACK](XIAPACK_PLUGIN_SYSTEM.md) when the application needs a new editor or host capability.

## Minimum Skill

The smallest Skill contains one file:

```text
release-helper/
└─ SKILL.md
```

`SKILL.md` must begin with YAML frontmatter:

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

## Recommended Layout

Only `SKILL.md` is required. A larger Skill can separate long references and reusable tools:

```text
release-helper/
├─ SKILL.md
├─ references/
│  ├─ release-checklist.md
│  └─ package-layout.md
├─ scripts/
│  └─ verify-release.ps1
├─ assets/
│  └─ changelog-template.md
└─ agents/
   └─ openai.yaml
```

- `references/` contains specifications and domain material read on demand.
- `scripts/` contains reusable validation or automation scripts.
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

A Skill may include scripts, but installation does not execute them or grant file, network, or process permissions. Real operations remain controlled by Agent tool permissions, user authorization, and the current project boundary. Do not install untrusted Skills containing scripts or binaries.

## Install, Update, and Remove

XiaYu Agent accepts two installation sources:

- **Folder:** select the directory containing `SKILL.md`.
- **ZIP:** select a Skill archive.

Settings → Skills provides folder installation, archive installation, refresh, update, and removal. Installed Skills are stored at:

```text
%LOCALAPPDATA%\XiaAgent\agent-skills\<name>
```

For folder installation, the selected directory name must exactly match `name` in `SKILL.md`. ZIP installation accepts either layout:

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

Use Update for an already installed name. An update cannot change the Skill identity. Installation, update, and removal use staging and atomic directory switching; failure preserves or restores the previous version where possible. The Agent runtime for the active project reloads its Skill catalog after a change.

## Template Skill

A Template Skill is an ordinary Skill with an optional machine-readable writing contract. It keeps `SKILL.md` and adds `template.json` beside it:

```text
historical-description/
├─ SKILL.md
└─ template.json
```

Minimum example:

```json
{
  "schema": "xia.agent.template_skill.v2",
  "name": "historical-description",
  "priority": 10,
  "locales": ["en-US"],
  "applicability": {
    "editors": ["*"],
    "fields": ["description"],
    "profiles": ["historical"]
  },
  "contract": {
    "tone": ["restrained", "documentary"],
    "perspective": "third_person",
    "maxChars": 220,
    "requiredSections": ["Background", "Impact"],
    "preferredTerms": ["government", "industry"],
    "forbiddenTerms": ["overpowered", "invincible"],
    "examples": ["The government subsequently revised its industrial program to address the widening production deficit."]
  }
}
```

Main fields:

- `schema` is currently fixed to `xia.agent.template_skill.v2`.
- `name` identifies the template and should match the Skill name.
- `priority` participates in ordering when several templates match.
- `locales` limits languages; an empty list or `*` means unrestricted.
- `applicability.editors`, `fields`, and `profiles` select editing contexts.
- `contract` defines tone, perspective, maximum length, required sections, preferred terms, forbidden terms, and examples.

Current bounds are 8 tone entries, 12 required sections, 40 preferred terms, 40 forbidden terms, and 4 examples of at most 800 characters each. `maxChars` is clamped to 1–4000. `template.json` is limited to 64 KiB.

A valid Template Skill appears in Skill settings and can be bound to the current project. Binding makes that project prefer the selected template; it does not write the template into project source files. A Skill without `template.json` always remains an ordinary Skill.

## Limits and Common Errors

| Limit | Current value |
| --- | --- |
| File count | 512 maximum |
| Single file | 16 MiB maximum |
| Total files | 64 MiB maximum |
| `SKILL.md` | 1 MiB maximum |

Entries must be ordinary files or directories. Symbolic links are rejected. ZIP absolute paths and `../` escapes are also rejected.

Common errors:

- `SKILL.md` is not at the Skill root;
- the file is named `skill.md` or something else;
- frontmatter is missing an opening or closing `---`;
- `name` contains uppercase letters, underscores, or spaces, or differs from the directory name;
- the ZIP wrapper directory differs from `name`;
- an update changes `name`;
- `template.json` uses an old schema, omits `contract`, or is invalid JSON.

When troubleshooting, extract the ZIP first. Confirm that the target Skill directory directly contains `SKILL.md`, then compare its frontmatter `name` with the directory name.
