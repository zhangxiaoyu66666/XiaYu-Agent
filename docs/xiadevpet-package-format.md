# Desktop Pet Package (`.xiadevpet`) Guide

**English** | [简体中文](xiadevpet-package-format.zh-CN.md)

A `.xiadevpet` is a desktop pet character package for XiaYu Agent. It can replace the pet animation, avatar, and default persona. It cannot execute code or modify the application interface.

```text
my-pet.xiadevpet
├─ pet.json             # Required: identity and animation frames
├─ spritesheet.webp     # Required: main animation atlas
├─ blinksheet.webp      # Optional: separate blink atlas
└─ soul.md              # Optional: default character persona
```

This is the layout inside the archive. Package these files directly; do not wrap them in another `my-pet/` directory.

## Quick Start

1. Prepare a transparent `1536 × 2288` WebP atlas.
2. Create `pet.json` with identity data and all nine required animations.
3. Add `blinksheet.webp` and `lookBlink` only if a separate blink animation is needed.
4. Add a UTF-8 `soul.md` only if the character needs a default persona.
5. Create a ZIP from the package contents and rename it to `.xiadevpet`.
6. Import and select it in Settings → Desktop Pet.

## Atlas Contract

The main atlas uses the fixed v2 contract:

| Item | Required value |
| --- | --- |
| File name | `spritesheet.webp` |
| Format | WebP with alpha support |
| Image size | `1536 × 2288` |
| Grid | 8 columns × 11 rows |
| Cell size | `192 × 208` |
| `spriteVersionNumber` | `2` |

Frame indexes run from `0` to `7` from left to right. Row indexes run from `0` to `10` from top to bottom. The standard animations normally occupy the first nine rows:

| Row | Animation key | Purpose |
| --- | --- | --- |
| 0 | `idle` | Normal idle |
| 1 | `runningRight` | Move right |
| 2 | `runningLeft` | Move left |
| 3 | `waving` | Wave |
| 4 | `jumping` | Jump |
| 5 | `failed` | Task failure |
| 6 | `waiting` | Waiting for a response |
| 7 | `running` | Running a task |
| 8 | `reviewing` | Reviewing a result |

Unused cells should remain transparent. An animation may use only part of its row, but it must contain at least one frame.

## `pet.json`

The following minimum example can be edited directly:

```json
{
  "id": "my-pet",
  "displayName": "My Pet",
  "description": "A custom desktop pet character",
  "spriteVersionNumber": 2,
  "spritesheetPath": "spritesheet.webp",
  "cellWidth": 192,
  "cellHeight": 208,
  "columns": 8,
  "rows": 11,
  "animations": {
    "idle": { "row": 0, "frames": [0, 1, 2, 3], "durations": [280, 120, 120, 320] },
    "runningRight": { "row": 1, "frames": [0, 1, 2, 3], "durations": [120, 120, 120, 220] },
    "runningLeft": { "row": 2, "frames": [0, 1, 2, 3], "durations": [120, 120, 120, 220] },
    "waving": { "row": 3, "frames": [0, 1, 2, 3], "durations": [140, 140, 140, 280] },
    "jumping": { "row": 4, "frames": [0, 1, 2, 3], "durations": [140, 140, 140, 280] },
    "failed": { "row": 5, "frames": [0, 1, 2, 3], "durations": [160, 160, 160, 300] },
    "waiting": { "row": 6, "frames": [0, 1, 2, 3], "durations": [180, 180, 180, 300] },
    "running": { "row": 7, "frames": [0, 1, 2, 3], "durations": [120, 120, 120, 220] },
    "reviewing": { "row": 8, "frames": [0, 1, 2, 3], "durations": [160, 160, 160, 280] }
  }
}
```

Field rules:

- `id` is the stable package identity. It starts with an ASCII letter or digit and may then contain letters, digits, dots, hyphens, and underscores. The maximum length is 64 bytes. Do not change it after publishing unless the package should become a different character.
- `displayName` is shown in desktop pet settings.
- `description` is the character summary; the UI retains up to 240 characters.
- `row` selects atlas row `0`–`10`.
- `frames` lists frame indexes `0`–`7` in playback order.
- `durations` gives each frame duration in milliseconds and must have the same number of entries as `frames`.

All nine standard animation keys are required. If a custom action is not ready, provide valid fallback frames instead of deleting the key.

## Optional Blink Atlas

To provide an independent blink effect, add `blinksheet.webp` at the package root and add this object to `pet.json`:

```json
"lookBlink": {
  "spritesheetPath": "blinksheet.webp",
  "initialDelayMin": 900,
  "initialDelayMax": 1800,
  "intervalMin": 2600,
  "intervalMax": 5600,
  "closeMs": 55,
  "holdMs": 10,
  "openMs": 70
}
```

`lookBlink` and `blinksheet.webp` must appear together. Supplying only one rejects the package. The blink atlas is also WebP-decoded and dimension-validated during import.

## Optional Persona: `soul.md`

`soul.md` defines the default character persona; it is not a program. It can describe identity, speaking style, forms of address, work habits, and interaction boundaries:

```md
# Identity

You are Xia, a patient and direct local development assistant.

## Speaking style

- Use concise, natural language.
- Give the outcome before necessary detail.
- Never claim that an operation completed when it did not.

## Working habits

- Inspect the real project structure before changing files.
- Verify uncertain information and state uncertainty explicitly.
```

The file must be non-empty UTF-8 text and no larger than 32 KiB. Never include passwords, tokens, or other secrets. Users can override a character persona in desktop pet settings; restoring the preset returns to the package `soul.md`.

## Package and Import

On Windows, select the package files, create a ZIP, and rename it:

```text
my-pet.zip → my-pet.xiadevpet
```

Import it through Settings → Desktop Pet → Import Package. Reimporting a custom package with the same `id` atomically replaces the previous version. A failed validation or write keeps the old version. Built-in character IDs cannot be replaced.

Importing adds a selectable character only. Runtime behavior such as scale, always-on-top, click-through, reduced motion, edge docking, and cursor following remains under user settings and is not stored in the package.

## Limits and Common Errors

| Limit | Current value |
| --- | --- |
| `pet.json` | 64 KiB maximum |
| `spritesheet.webp` | 12 MiB maximum |
| `blinksheet.webp` | 4 MiB maximum |
| `soul.md` | 32 KiB maximum |

The importer also rejects:

- nested paths, duplicate files, or files outside the four allowed names;
- a main atlas that is not valid WebP or does not match the v2 dimensions and grid;
- a `spritesheetPath` other than the exact value `spritesheet.webp`;
- a missing standard animation or an invalid row, frame, or duration;
- `lookBlink` and `blinksheet.webp` supplied separately;
- an invalid `id` or an attempt to replace a built-in character.

The most common packaging mistake is an extra wrapper directory. Opening the archive must show `pet.json` immediately, not a `my-pet/` folder.
