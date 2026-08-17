# Theme Package (`.xiadev-theme`) Guide

**English** | [简体中文](xiadev-theme-pack.zh-CN.md)

A `.xiadev-theme` changes XiaYu Agent colors, backgrounds, title-bar decorations, and selected Fluent icons. It is a controlled visual resource package: it cannot execute JavaScript or inject arbitrary CSS.

Theme authors can change appearance, but cannot read project files, invoke Agent tools, or add product functionality. Use [XIAPACK](XIAPACK_PLUGIN_SYSTEM.md) for functional extensions.

## Quick Start

1. Create a folder with `manifest.json` at its root.
2. Start with only the five required color tokens and verify that it imports.
3. Put optional images under `assets/`, then configure backgrounds, decorations, or icons.
4. ZIP `manifest.json` and `assets/` directly without another wrapper directory.
5. Rename `.zip` to `.xiadev-theme`.
6. Import it from Settings → Appearance → External Themes.

## Minimum Theme

A minimum theme needs no image assets:

```text
my-theme.xiadev-theme
└─ manifest.json
```

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "midnight-blue",
    "label": "Midnight Blue",
    "note": "A restrained dark-blue theme",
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

The five required tokens are `appBg`, `titlebarBg`, `panel`, `text`, and `accent`.

`theme.id` is a stable identity with 2–48 characters. It accepts lowercase letters, digits, and hyphens, and starts with a letter or digit. `label` accepts up to 80 characters and `note` up to 180. `colorScheme` is `light` or `dark` and identifies the theme's overall color system.

## Full Package Layout

```text
example.xiadev-theme
├─ manifest.json
└─ assets/
   ├─ titlebar-center.png
   ├─ startup-background.webp
   ├─ home-background.webp
   ├─ project-sidebar.webp
   ├─ agent-panel.webp
   ├─ workspace.webp
   ├─ app-logo.png
   ├─ save.png
   └─ home-slide-01.webp
```

Every referenced image must be under `assets/`. Use forward slashes such as `assets/save.png`; backslashes, absolute paths, and `../` are rejected.

## Color Tokens

Only approved visual variables can be changed. Unknown token names are ignored.

<!-- theme-vocabulary:start -->
All tokens: `appBg`, `titlebarBg`, `shellBg`, `panel`, `panelStrong`, `controlBg`, `controlBgSoft`, `text`, `muted`, `line`, `lineStrong`, `accent`, `accentSoft`, `shadow`, `danger`, `success`, `warning`.

Decoration slots: `titlebarLeft`, `titlebarCenter`, `titlebarRight`.

Background slots: `startup`, `home`, `projectSidebar`, `agentPanel`, `workspace`. They represent the startup screen, home page, IDE project sidebar, Agent panel, and workspace. A background value can be a direct asset path or an object:
<!-- theme-vocabulary:end -->

| Token | Purpose |
| --- | --- |
| `appBg` | Outermost application background |
| `titlebarBg` | Title-bar background |
| `shellBg` | Main workspace shell |
| `panel`, `panelStrong` | Standard and emphasized panels |
| `controlBg`, `controlBgSoft` | Inputs, buttons, and other controls |
| `text`, `muted` | Primary and secondary text |
| `line`, `lineStrong` | Standard and emphasized boundaries |
| `accent`, `accentSoft` | Primary accent and subtle accent surface |
| `shadow` | Panel shadow |
| `danger`, `success`, `warning` | Semantic status colors |

Colors support hexadecimal, `rgb()`, `rgba()`, `hsl()`, and `hsla()`. Only `appBg` and `shellBg` accept restricted `linear-gradient()` or `radial-gradient()` values. `shadow` accepts a restricted shadow value. Tokens cannot contain `url()`, semicolons, braces, or HTML fragments.

An optional `palette` contains up to six preview colors:

```json
"palette": ["#10151d", "#5aa9ff", "#e7edf5"]
```

## Background Images

A background can be a direct path:

```json
"backgrounds": {
  "home": "assets/home-background.webp"
}
```

Use an object to control presentation:

```json
"backgrounds": {
  "home": {
    "asset": "assets/home-background.webp",
    "fit": "cover",
    "position": "center",
    "overlay": 0.58
  }
}
```

- `asset` is a path below `assets/`.
- `fit` is `cover`, `contain`, `auto`, or `stretch`.
- `position` is `center`, `top`, `right`, `bottom`, `left`, or one of the four corners: `top left`, `top right`, `bottom left`, `bottom right`.
- `overlay` ranges from `0` to `0.95`. A larger value makes the foreground surface more opaque and the background less prominent, usually improving readability.

All five background slots:

```json
"backgrounds": {
  "startup": { "asset": "assets/startup-background.webp", "fit": "cover", "position": "center", "overlay": 0.58 },
  "home": { "asset": "assets/home-background.webp", "fit": "cover", "position": "center", "overlay": 0.42 },
  "projectSidebar": { "asset": "assets/project-sidebar.webp", "fit": "cover", "position": "center", "overlay": 0.70 },
  "agentPanel": { "asset": "assets/agent-panel.webp", "fit": "cover", "position": "top", "overlay": 0.72 },
  "workspace": { "asset": "assets/workspace.webp", "fit": "cover", "position": "center", "overlay": 0.78 }
}
```

## Title-Bar Decorations

The title bar exposes left, center, and right decoration slots:

```json
"decorations": {
  "titlebarCenter": "assets/titlebar-center.png"
}
```

Decoration images do not receive pointer events and cannot cover window controls. Transparent PNG or WebP is recommended. Check cropping at several window widths.

## Custom Icons

`icons` uses internal Fluent icon names as keys:

```json
"icons": {
  "appLogo": "assets/app-logo.png",
  "save": "assets/save.png",
  "folderOpen": "assets/folder-open.png"
}
```

Common keys include `appLogo`, `save`, `folderOpen`, `settings`, `bot`, `send`, `add`, `dismiss`, and `arrowUndo`. Missing entries continue using built-in icons. An icon key starts with a lowercase letter, then accepts ASCII letters or digits, with a maximum length of 48 characters.

Use transparent PNG or WebP with enough internal padding. `appLogo` replaces the startup icon the next time the startup screen is shown.

## Home Slideshow

The home page can play up to eight images in manifest order:

```json
"homeSlideshow": {
  "intervalMs": 5000,
  "slides": [
    {
      "image": "assets/home-slide-01.webp",
      "name": "Character name",
      "tip": "One short description"
    }
  ]
}
```

`intervalMs` is clamped to 2000–30000 milliseconds. A slide `name` accepts 80 characters and `tip` accepts 180.

## Complete Manifest Example

```json
{
  "schema": "xia-agent.theme-pack.v1",
  "theme": {
    "id": "example-red",
    "label": "Example Red",
    "note": "A dark-red example theme",
    "colorScheme": "dark",
    "palette": ["#18090c", "#c52b36", "#f2d8b0"],
    "tokens": {
      "appBg": "linear-gradient(135deg, #18090c, #2b1015)",
      "titlebarBg": "rgba(53, 9, 15, 0.88)",
      "shellBg": "#1c0c0f",
      "panel": "#241014",
      "panelStrong": "#30161b",
      "controlBg": "#35191f",
      "controlBgSoft": "#2a1418",
      "text": "#f2d8b0",
      "muted": "#bd9f91",
      "line": "#6f343b",
      "lineStrong": "#98505a",
      "accent": "#c52b36",
      "accentSoft": "rgba(197, 43, 54, 0.20)",
      "shadow": "0 18px 48px rgba(0, 0, 0, 0.45)",
      "danger": "#ff6b72",
      "success": "#5ec98b",
      "warning": "#e8b65b"
    },
    "decorations": {
      "titlebarCenter": "assets/titlebar-center.png"
    },
    "backgrounds": {
      "startup": { "asset": "assets/startup-background.webp", "fit": "cover", "position": "center", "overlay": 0.58 },
      "home": { "asset": "assets/home-background.webp", "fit": "cover", "position": "center", "overlay": 0.42 },
      "projectSidebar": { "asset": "assets/project-sidebar.webp", "fit": "cover", "position": "center", "overlay": 0.70 },
      "agentPanel": { "asset": "assets/agent-panel.webp", "fit": "cover", "position": "top", "overlay": 0.72 },
      "workspace": { "asset": "assets/workspace.webp", "fit": "cover", "position": "center", "overlay": 0.78 }
    },
    "icons": {
      "appLogo": "assets/app-logo.png",
      "save": "assets/save.png"
    },
    "homeSlideshow": {
      "intervalMs": 5000,
      "slides": [
        { "image": "assets/home-slide-01.webp", "name": "Character name", "tip": "Character description" }
      ]
    }
  }
}
```

## Package, Import, and Remove

Select `manifest.json` and `assets/`, create a ZIP, and rename it:

```text
example-red.zip → example-red.xiadev-theme
```

Import it through Settings → Appearance → External Themes. Colors and most slots follow the current theme switching flow. The startup background and `appLogo` are used the next time the startup screen appears. External themes can be removed from the same settings area.

The package is never executed as code. The importer validates the manifest and referenced images, and the application stores the normalized theme data in local UI settings.

## Limits and Common Errors

| Limit | Current value |
| --- | --- |
| Complete package | 8 MiB maximum |
| ZIP entries | 96 maximum |
| `manifest.json` | 64 KiB maximum |
| Title-bar decoration | 512 KiB each |
| Background or slideshow image | 1.5 MB each |
| Icon | 128 KiB each |
| Total referenced image bytes | 3 MiB maximum |
| Backgrounds | 5 maximum |
| Icons | 64 maximum |
| Home slides | 8 maximum |

Images support PNG, JPEG, and WebP only. SVG is not accepted. The importer checks both the file extension and the actual file signature.

Common errors:

- an extra ZIP wrapper directory hides `manifest.json` from the archive root;
- `schema` is not `xia-agent.theme-pack.v1`;
- `id` contains uppercase letters, underscores, or spaces;
- one of the five required color tokens is missing;
- an image is outside `assets/`, uses backslashes, or contains `../`;
- a gradient is assigned to a token that accepts solid colors only;
- a `.webp` path points to data that is not actually WebP;
- a bright background uses an overlay too low for readable text.

Start with the minimum theme, confirm one successful import, and then add backgrounds, decorations, and icons one group at a time. This keeps configuration failures easy to isolate.
